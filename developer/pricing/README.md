# TokenCostsAI pricing MCP

With Node 22.12+ and the repository checked out, run:

```sh
cd developer/pricing
npm ci
npm test
node server.mjs
```

The last command waits for a client on stdio. Configure your client with:

```json
{"mcpServers":{"tokencost":{"command":"node","args":["/absolute/path/to/tokencost/developer/pricing/server.mjs"]}}}
```

Call `get_model_price` with `{"route":"openai/gpt-4o-mini"}` or `estimate_call_cost` with `{"route":"openai/gpt-4o-mini","inputTokens":2000,"cachedInputTokens":1000,"outputTokens":100}`. This example estimates USD 0.000285 for 1,000 uncached input, 1,000 cache-read input and 100 output tokens. Supply observed or assumed cache hits explicitly. Input includes cache hits. All amounts are estimates for direct standard text traffic. No account, API key, prompt or billing data is needed. A price listing does not guarantee model availability.

## Reuse the snapshot

Read snapshots/v1/prices.json or prices.csv without installing the server. schema.json describes the JSON. Each route has a provider/model key, per-million USD rates, the vendor source and site details. Null (CSV blank) means unsupported. Use the Git commit plus schemaVersion to pin a release. catalogAsOf is the source catalog revision timestamp, not a vendor effective date. The initial two OpenAI routes were checked against their linked model pages. The export contains selected numeric pricing facts and links only. Keep the source and revision with downstream quotes.

For a weekly refresh, review each direct-provider source and catalog change, run `npm run snapshot` and `npm test`, then inspect the JSON and CSV diff. Export uses the checked-in catalog timestamp and effective-price resolver. Add routes only after verifying provider identity, rate tiers, cache behavior and context limits. Existing feeds and site builds run independently.

## Optional standalone Streamable HTTP

Run `node http.mjs` and point a native MCP client to http://127.0.0.1:3100/mcp. Both transports read the checked-in snapshot offline. For a future public deployment run this process under a service manager behind a dedicated HTTPS reverse proxy with request limits. Forward only /mcp to loopback, set the upstream Host to 127.0.0.1, and preserve Origin. Browser-origin requests are rejected. The main Next.js export is served as static files by Caddy.

server.example.json illustrates remote registry metadata. Replace the example domain after provisioning DNS, TLS and a reachable tested service. Verify publisher namespace ownership, registry schema and directory requirements before any submission. A GitHub-based directory entry also needs public access to its install instructions and source. No hosted endpoint or registry entry is provisioned here.
