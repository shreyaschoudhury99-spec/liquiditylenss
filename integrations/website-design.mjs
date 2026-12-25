// Only these bounded presentation values may be published by the website owner.
const ranges = {
  textScale: [50, 200], lineHeight: [1, 2.5], letterSpacing: [-0.05, 0.2],
  width: [25, 100], spaceBefore: [0, 160], spaceAfter: [0, 160],
  paddingTop: [0, 160], paddingBottom: [0, 160], paddingInline: [0, 80],
  imageHeight: [80, 800], radius: [0, 32], positionOrder: [0, 10000],
};
const choices = {
  weight: ['400', '500', '600'], align: ['start', 'center', 'end'],
  color: ['primary', 'secondary', 'accent'], fit: ['cover', 'contain'],
};
export function validWebsiteDesign(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([key, entry]) => {
    if (Object.hasOwn(ranges, key)) {
      const [min, max] = ranges[key];
      return typeof entry === 'number' && Number.isFinite(entry) && entry >= min && entry <= max;
    }
    if (key === 'hidden') return typeof entry === 'boolean';
    return Object.hasOwn(choices, key) && choices[key].includes(entry);
  });
}
export function websiteContentUpdates(body, routes) {
  const updates = body?.updates ?? [{ key: body?.key, value: body?.value }];
  if (!Array.isArray(updates) || !updates.length || updates.length > 2) return null;
  const seen = new Set();
  for (const update of updates) {
    const { key, value } = update || {};
    if (typeof key !== 'string' || key.length > 12000 || seen.has(key) || !routes.some(route => key.startsWith(`${route}::`))) return null;
    seen.add(key);
    if (value === null) continue;
    if (key.includes('::design::')) {
      const suffix = key.slice(key.indexOf('::design::') + 10);
      if (!/^(marketing-main|marketing-footer):\d+(\.\d+)*$/.test(suffix) || !validWebsiteDesign(value)) return null;
    } else if (typeof value !== 'string' || !value.trim() || value.length > 10000) return null;
  }
  return updates;
}
