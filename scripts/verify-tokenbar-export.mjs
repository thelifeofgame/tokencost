import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const out = resolve(process.argv[2] ?? 'out');
const read = path => readFileSync(join(out, path, 'index.html'), 'utf8');

for (const [base, title, dashboardTitle] of [
  ['tokenbar', 'AI Quota &amp; Token Usage', 'TokenBar Usage Dashboard'],
  ['zh-CN/tokenbar', '菜单栏 AI 额度与用量工具', 'TokenBar 用量看板'],
]) {
  const landing = read(base);
  const dashboard = read(base + '/dashboard');
  assert.ok(landing.includes(title), `missing landing metadata for ${base}`);
  assert.ok(landing.includes(`href="/${base}/dashboard/"`), `missing same-origin dashboard link for ${base}`);
  assert.ok(dashboard.includes(dashboardTitle), `missing dashboard metadata for ${base}`);
  assert.match(dashboard, /<meta name="robots" content="noindex,\s*follow"/);
  assert.ok(!dashboard.includes('1.26M tokens'), 'demo values may not appear on the data dashboard');
}
const sitemap = readFileSync(join(out, 'sitemap.xml'), 'utf8');
assert.ok(sitemap.includes('<loc>https://tokencostsai.com/tokenbar/</loc>'));
assert.ok(sitemap.includes('<loc>https://tokencostsai.com/zh-CN/tokenbar/</loc>'));
assert.ok(!sitemap.includes('/tokenbar/dashboard/'), 'dashboard should not appear in sitemap');
console.log('TokenBar: English and Chinese landing + dashboard, links, noindex and sitemap verified.');
