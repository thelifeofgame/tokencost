import {mkdirSync,writeFileSync} from 'node:fs';
import snapshot from '../pricing/snapshots/v1/prices.json' with {type:'json'};

const root = new URL('../../public/embed/',import.meta.url);
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for (const row of snapshot.rows) {
  if (!/^[a-z0-9-]+\/[a-z0-9.-]+$/.test(row.route)) throw Error('Invalid route');
  const dir = new URL(row.route + '/',root);
  mkdirSync(dir,{recursive:true});
  writeFileSync(new URL('index.html',dir), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(row.route)} pricing</title><style>
*{box-sizing:border-box}body{margin:0;color:#172033;background:white;font:1rem/1.45 system-ui,sans-serif}
main{border:1px solid #a4b0be;border-radius:10px;padding:.85rem 1rem;max-width:40rem}
h1{font-size:1.1rem;margin:0;overflow-wrap:anywhere}p{margin:.3rem 0}dl{margin:.5rem 0;display:grid;grid-template-columns:1fr auto}
dd{text-align:right;font-variant-numeric:tabular-nums}a{color:#00449a}footer{font-size:.875rem}a:focus-visible{outline:3px solid #174c92}
</style><main><h1>${escape(row.route)}</h1><p>Standard text · USD per 1M tokens</p>
<dl><dt>Input</dt><dd>$${row.input}</dd><dt>Cached input</dt><dd>$${row.cachedInput}</dd><dt>Output</dt><dd>$${row.output}</dd></dl>
<footer>Catalog <time>${escape(snapshot.catalogAsOf.slice(0,10))}</time><p><a target="_blank" rel="noopener noreferrer" href="${escape(row.source)}">Provider pricing</a> · <a target="_blank" rel="noopener noreferrer" href="${escape(row.details)}">TokenCostsAI details</a></p></footer></main></html>\n`);
}
