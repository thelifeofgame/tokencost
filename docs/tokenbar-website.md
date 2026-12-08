# TokenBar website
`/tokenbar/` and `/zh-CN/tokenbar/` are the product pages. Their matching `dashboard/` routes contain the usage console. The old `#tokenbar-dashboard` entry forwards to the same-language dashboard. No DNS changes or subdomain are required. Existing desktop builds that open the product URL still have a clear Dashboard link.

## Local verification
1. Run `npm ci`, then `npm run dev`. Visit [the landing page](http://localhost:3000/tokenbar/) and [the dashboard](http://localhost:3000/zh-CN/tokenbar/dashboard/).
2. The product page uses labelled demo data. The dashboard starts empty. Import an exported `tokenbar-schema/v1` snapshot, or supported Claude Code / Codex JSONL files. Filter by provider and time range. Imported history is not a live quota connection. Use Clear data to return to the empty view.
3. For desktop verification only, enable the local bridge in a running TokenBar app from the same computer. Use a supported development origin (`http://localhost:3000` or `http://127.0.0.1:3000`) and click Connect Desktop. Check refresh and fallback to import with the bridge switched off. The dashboard intentionally never probes loopback before the button is clicked.
4. Run `node --test tests/*.test.mjs`, `npx tsc --noEmit`, `npm run build`, then `node scripts/verify-tokenbar-export.mjs`.

## Scope
- The website only reads the documented versioned health and snapshot endpoints on the app’s loopback port range. It does not request logs from the desktop app, send credentials, follow redirects, upload any files, or persist user input outside the active page. Dashboard analytics are disabled.
- Snapshot and JSONL are separate data sources. When both are selected, the most recent valid snapshot wins to avoid double counting the same requests. Native snapshot estimates are used when present. For raw logs, unknown model rates or cache-write tiers are left unpriced, not treated as free. Log imports do not create simulated live-quota records.
- The production deployment inspected separately contains an older TokenBar page that was not present in this repository's default branch. This work implements the core console against the desktop app’s versioned contract; it is not a byte-for-byte migration of that unmirrored page. If production is built from a different checkout, integrate these changes there and smoke-test its other pages before publishing. Do not sync a stale whole-site export over production.
- The download buttons open the latest public GitHub Release. Its Assets section contains the Apple Silicon and Intel Mac DMGs and the Windows x64 EXE. The website lists filename suffixes that apply across releases. [TokenBar Releases](https://github.com/thelifeofgame/tokencostbar/releases/latest)
