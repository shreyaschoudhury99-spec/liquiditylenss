import https from 'node:https';
import http from 'node:http';

// Use IPv4 for these directory hosts: some hosting networks cannot reach their
// IPv6 addresses. TLS certificate verification retains Node's secure defaults.
export function directoryJson(url, options = {}, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const endpoint = new URL(url);
    const body = options.body == null ? null : String(options.body);
    const transport = endpoint.protocol === 'https:' ? https : http;
    const request = transport.request(endpoint, {
      method: options.method || 'GET', family: 4,
      headers: { ...options.headers, ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}) },
    }, response => {
      const chunks = [];
      let size = 0;
      response.on('data', chunk => {
        size += chunk.length;
        if (size > 8 * 1024 * 1024) request.destroy(new Error('Directory response exceeded the size limit.'));
        else chunks.push(chunk);
      });
      response.on('error', reject);
      response.on('end', () => {
        clearTimeout(timer);
        const status = response.statusCode || 502;
        let data;
        try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* Some overloaded endpoints return HTML/XML. */ }
        if (status < 200 || status >= 300 || data == null || data.remark) {
          const error = new Error(`Directory response ${status}${data?.remark ? ': query could not finish' : data == null ? ': invalid JSON' : ''}.`);
          error.status = status;
          error.retryAfter = Number(response.headers['retry-after']) || 30;
          reject(error);
        } else resolve(data);
      });
    });
    const timer = setTimeout(() => request.destroy(new Error('Directory request timed out.')), timeoutMs);
    request.on('error', error => { clearTimeout(timer); reject(error); });
    if (body) request.write(body);
    request.end();
  });
}

export function createOverpassClient({ request = directoryJson, endpoints, userAgent, now = Date.now, onFailure = () => {} }) {
  const cache = new Map(), pending = new Map(), cooldown = new Map();
  return async query => {
    const cached = cache.get(query);
    if (cached && cached.expires > now()) return cached.data;
    if (pending.has(query)) return pending.get(query);
    const lookup = (async () => {
      let lastError;
      for (const endpoint of endpoints) {
        if ((cooldown.get(endpoint) || 0) > now()) continue;
        try {
          // Compact read-only GET requests can be cached by provider edges and
          // avoid shared-host egress POST filtering on the main public endpoint.
          const useGet = endpoint.includes('overpass-api.de');
          const target = useGet ? `${endpoint}?${new URLSearchParams({ data: query })}` : endpoint;
          const data = await request(target, {
            method: useGet ? 'GET' : 'POST', headers: { 'User-Agent': userAgent, Accept: 'application/json', ...(!useGet ? {'Content-Type': 'application/x-www-form-urlencoded'} : {}) },
            ...(!useGet ? {body: new URLSearchParams({ data: query }).toString()} : {}),
          }, 12000);
          if (!Array.isArray(data?.elements) || data.remark) throw new Error('The directory query did not finish.');
          if (cache.size >= 200) cache.delete(cache.keys().next().value);
          cache.set(query, { data, expires: now() + 10 * 60 * 1000 });
          return data;
        } catch (error) {
          onFailure(endpoint, error);
          lastError = error;
          cooldown.set(endpoint, now() + Math.max(30, Math.min(300, error.retryAfter || 30)) * 1000);
        }
      }
      throw lastError || new Error('The public directory is cooling down. Try again in 30 seconds.');
    })();
    pending.set(query, lookup);
    try { return await lookup; } finally { pending.delete(query); }
  };
}

export function nearbyShopQuery({ lat, lon, radiusMiles, shopFilter, business = '' }) {
  const escaped = String(business).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nameFilter = escaped ? `["name"~${JSON.stringify(escaped)},i]` : '["name"]';
  return `[out:json][timeout:9];nwr${shopFilter}${nameFilter}(around:${Math.round(radiusMiles * 1609.344)},${lat},${lon});out center tags 80;`;
}
