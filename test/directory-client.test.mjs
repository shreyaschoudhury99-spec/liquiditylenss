import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createOverpassClient, directoryJson, nearbyShopQuery } from '../integrations/directory-client.mjs';

test('parallel identical searches share a request and successful results are cached', async () => {
  let calls = 0;
  const request = async () => { calls++; await new Promise(resolve => setTimeout(resolve, 5)); return { elements: [{ id: 1 }] }; };
  const search = createOverpassClient({ request, endpoints: ['https://directory.example'], userAgent: 'test' });
  const results = await Promise.all([search('query'), search('query')]);
  assert.deepEqual(results[0], results[1]);
  await search('query');
  assert.equal(calls, 1);
});

test('an overloaded provider cools down instead of being hammered by larger queries', async () => {
  let time = 0;
  const calls = [];
  const search = createOverpassClient({ endpoints: ['primary', 'secondary'], now: () => time,
    request: async endpoint => { calls.push(endpoint); if (endpoint === 'primary') throw Object.assign(new Error('busy'), {status: 429, retryAfter: 60}); return {elements: []}; },
  });
  await search('first');
  await search('second');
  assert.deepEqual(calls, ['primary', 'secondary', 'secondary']);
  time = 61000;
  await search('third');
  assert.equal(calls.filter(endpoint => endpoint === 'primary').length, 2);
});

test('partial timeout responses are not cached or presented as a successful empty search', async () => {
  const search = createOverpassClient({ endpoints: ['primary'], request: async () => ({ elements: [], remark: 'timeout' }) });
  await assert.rejects(search('query'));
});

test('business name is filtered before the upstream result limit and metacharacters stay literal', () => {
  const query = nearbyShopQuery({lat:33,lon:-97,radiusMiles:10,shopFilter:'["shop"]',business:'A+B (Store)'});
  assert.ok(query.indexOf('["name"~') < query.indexOf('out center tags 80'));
  assert.ok(query.includes('A\\\\+B \\\\(Store\\\\)'));
  assert.ok(query.includes('[timeout:9]'));
});

test('IPv4 transport reads JSON and rejects HTML errors without caching false results', async () => {
  const server = http.createServer((req,res) => { res.end(req.url === '/valid' ? '{"elements":[]}' : '<html>busy</html>'); });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.deepEqual(await directoryJson(origin+'/valid'), {elements:[]});
    await assert.rejects(directoryJson(origin+'/invalid'), /invalid JSON/);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
