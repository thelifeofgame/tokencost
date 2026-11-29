import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const output = process.argv[2] ?? 'out';
const read = path => readFileSync(join(output, path), 'utf8');

for (const locale of ['', 'zh-CN/', 'zh-TW/', 'ja/', 'ko/', 'es/']) {
  const html = read(`${locale}index.html`);
  assert.doesNotMatch(html, /Loading pricing data|正在加载模型定价数据/, `Loading placeholder in ${locale || 'en'}`);
  assert.match(html, /<fieldset disabled=""/, `Simulator is interactive before hydration in ${locale || 'en'}`);
  for (const module of ['calculator', 'smart_router', 'leaderboard']) {
    assert.ok(html.includes(`data-analytics-module="${module}"`), `Missing ${module} in ${locale || 'en'}`);
  }
  assert.doesNotMatch(html, /BF T-0|BF T-1|Promo Expired|5 Days Left|仅剩 5 天|BF 11\/27|\$1\.88/, `Stale copy in ${locale || 'en'} home`);
}

for (const locale of ['', 'zh-CN/']) {
  const html = read(`${locale}deals/index.html`);
  assert.match(html, /<time (?:dateTime|datetime)="\d{4}-\d{2}-\d{2}">\d{4}-\d{2}-\d{2}<\/time>/);
  assert.doesNotMatch(
    html,
    /BF T-0|BF T-1|Promo Expired|5 Days Left|仅剩 5 天|BF 11\/27|\$1\.88|\b\d+ days left\b|还剩 \d+ 天/,
    `Stale promo copy in ${locale || 'en'}deals`
  );
  // Ensure Cyber Monday cutoff badge does not regress to generic BF T-0
  if (html.includes('T-1')) {
    assert.ok(
      html.includes('CYBER MON · T-1 CUTOFF') || html.includes('11/30 涨价截止 · T-1'),
      `Unexpected T-1 badge in ${locale || 'en'}deals`
    );
  }
}

// Verify zero dead internal URLs in out/llms.txt
const llmsTxt = read('llms.txt');
const llmsUrls = Array.from(llmsTxt.matchAll(/https:\/\/tokencostsai\.com(\/[^\s)\]>,]*)/g), m => m[1]);
assert.ok(llmsUrls.length > 0, 'llms.txt should list internal URLs');
for (const urlPath of llmsUrls) {
  const rel = urlPath.replace(/^\//, '');
  const exactFile = join(output, rel);
  const indexFile = join(output, rel, 'index.html');
  const exists = (rel !== '' && existsSync(exactFile) && !rel.endsWith('/')) || existsSync(indexFile);
  assert.ok(exists, `Dead link in llms.txt: https://tokencostsai.com${urlPath}`);
}

console.log(`Verified simulator HTML (6 locales), Deals dates & promo copy, and ${llmsUrls.length} llms.txt links (0 dead links).`);
