import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const output = process.argv[2] ?? 'out';
const catalog = JSON.parse(readFileSync(new URL('../src/data/ai_subscriptions.json', import.meta.url), 'utf8'));
const source = JSON.parse(readFileSync(new URL('../src/data/official_deals.json', import.meta.url), 'utf8'));
const paidFields = ['monthlyUSD', 'monthlyUSDMax', 'yearlyUSD', 'monthlyCNY', 'yearlyCNY'];
const nonDealsProducts = new Set(['copilot', 'doubao', 'qianwen']);
const expectedCatalogDate = catalog.lastVerifiedDate ?? source.lastVerifiedDate;
assert.ok(catalog.comparisons.length <= 20);
const sitemap = readFileSync(join(output, 'sitemap.xml'), 'utf8');
for (const product of catalog.products) {
  assert.equal(new URL(product.source.url).protocol, 'https:', `${product.id}: source.url`);
  const isNonDeals = nonDealsProducts.has(product.id);
  for (const plan of product.plans) {
    assert.equal(new URL(plan.url).protocol, 'https:', `${product.id}: plan.url`);
    const presentPaidFields = paidFields.filter(key => plan[key] !== null);
    if (isNonDeals) {
      assert.equal(plan.verifiedAt, product.source.verifiedAt, `${product.id}: plan verifiedAt mismatch with product.source.verifiedAt`);
      assert.match(plan.verifiedAt ?? '', /^\d{4}-\d{2}-\d{2}$/, `${product.id}: valid ISO verifiedAt`);
      assert.ok((plan.verifiedAt ?? '') <= expectedCatalogDate, `${product.id}: verifiedAt exceeds catalog date`);
      for (const field of presentPaidFields) {
        assert.equal(typeof plan[field], 'number', `${product.id}: ${field} type`);
        assert.ok(Number.isFinite(plan[field]) && plan[field] > 0, `${product.id}: ${field} positive`);
      }
      if (plan.monthlyCNY !== null || plan.yearlyCNY !== null) {
        assert.equal(product.availableInChina, true, `${product.id}: availableInChina must be true for CNY plans`);
      }
    } else if (presentPaidFields.length > 0) {
      const origin = source.providers.find(provider => provider.verifiedDate === plan.verifiedAt
        && [provider.officialSourceUrl, provider.secondaryOfficialUrl].includes(plan.url));
      assert.ok(origin, product.id);
      for (const field of presentPaidFields) {
        const rates = Array.from(origin.regularPrice.matchAll(/\$([\d,.]+)/g), result => Number(result[1].replace(/,/g, '')));
        const matched = rates.includes(plan[field]) || (field === 'yearlyUSD' && rates.some(r => r * 12 === plan[field]));
        assert.ok(matched, `${product.id}: ${field} (${plan[field]}) not found in ${JSON.stringify(rates)}`);
      }
    }
  }
}
const paths = ['', ...catalog.products.map(product => `${product.id}/`),
  ...catalog.comparisons.map(comparison => `compare/${comparison.slug}/`)];
for (const suffix of paths) {
  for (const prefix of ['', 'zh-CN/']) {
    const path = `${prefix}ai-subscriptions/${suffix}`;
    const html = readFileSync(join(output, path, 'index.html'), 'utf8');
    assert.ok(sitemap.includes(`<loc>https://tokencostsai.com/${path}</loc>`), path);
    const languages = Array.from(html.matchAll(/hreflang="([^"]+)"|hrefLang="([^"]+)"/g), match => match[1] ?? match[2]);
    assert.deepEqual(languages.sort(), ['en', 'x-default', 'zh-CN']);
    assert.ok(html.includes('FAQPage'), path);
  }
  for (const locale of ['es','ja','ko','zh-TW']) {
    assert.equal(existsSync(join(output, locale, 'ai-subscriptions', suffix, 'index.html')), false);
  }
}

// Check ChatGPT Business plan renders in /ai-subscriptions/chatgpt/
for (const prefix of ['', 'zh-CN/']) {
  const gptHtml = readFileSync(join(output, `${prefix}ai-subscriptions/chatgpt/index.html`), 'utf8');
  assert.ok(gptHtml.includes('Business'), `${prefix}chatgpt missing Business plan`);
  assert.ok(gptHtml.includes('25') && gptHtml.includes('125') && gptHtml.includes('240'), `${prefix}chatgpt Business prices missing`);
}

console.log(`Verified ${paths.length * 2} en and zh-CN pages, limited hreflang, ChatGPT Business plan, and official-source records for all listed prices.`);
