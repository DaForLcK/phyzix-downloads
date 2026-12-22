import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const root = resolve('dist/client');
const types = { '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.ico':'image/x-icon' };
const assets = {};
function visit(dir) {
  for (const file of readdirSync(dir, { withFileTypes: true })) {
    const path = resolve(dir, file.name);
    if (file.isDirectory()) { visit(path); continue; }
    const bytes = readFileSync(path);
    assets['/' + relative(root, path).replaceAll('\\', '/')] = { body: bytes.toString('base64'), type: types[extname(path)] || 'application/octet-stream', etag: '"' + createHash('sha256').update(bytes).digest('hex').slice(0,20) + '"' };
  }
}
visit(root);
const repoRoot = resolve('..');
for (const name of ['index.html', 'style.css', 'logo.png']) {
  const path = resolve(repoRoot, name);
  if (!existsSync(path)) {
    console.warn(`Landing file not found: ${path}`);
    continue;
  }
  const bytes = readFileSync(path);
  assets['/landing/' + name] = { body: bytes.toString('base64'), type: types[extname(path)] || 'application/octet-stream', etag: '"' + createHash('sha256').update(bytes).digest('hex').slice(0,20) + '"' };
}
const legacySwPath = resolve('scripts/legacy-root-sw.js');
if (existsSync(legacySwPath)) {
  const bytes = readFileSync(legacySwPath);
  assets['/legacy/sw.js'] = { body: bytes.toString('base64'), type: 'application/javascript; charset=utf-8', etag: '"' + createHash('sha256').update(bytes).digest('hex').slice(0,20) + '"' };
}
mkdirSync('dist/server', { recursive: true });
await build({ stdin: { contents: `import {createWorker} from './worker/index.ts'; export default createWorker(${JSON.stringify(assets)});`, resolveDir: process.cwd(), sourcefile: 'site-entry.ts' }, outfile: 'dist/server/index.js', bundle: true, format: 'esm', platform: 'browser', target: 'es2022', minify: true });
mkdirSync('dist/.openai', { recursive: true });
writeFileSync('dist/.openai/hosting.json', readFileSync('.openai/hosting.json'));
console.log(`Worker built with ${Object.keys(assets).length} embedded assets`);
