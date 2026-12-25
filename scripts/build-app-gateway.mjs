import fs from 'node:fs';

// Keep the directory free of index.html: Render must rewrite app requests to
// the existing backend, rather than serve a static copy of private app pages.
fs.mkdirSync('app-gateway', { recursive: true });
fs.writeFileSync('app-gateway/robots.txt', 'User-agent: *\nDisallow: /\n');
