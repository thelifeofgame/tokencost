# TokenCosts AI for ChatGPT and Codex

This draft packages the existing read-only pricing MCP for the public plugin directory. It does not deploy it. The current service supports two direct OpenAI text routes and only accepts route IDs and token counts for pricing; no tools mutate data or connect a user account.

1. Deploy an owner-approved public HTTPS endpoint using the [pricing MCP deployment notes](../pricing/README.md). From outside the host, verify initialization and both tools over Streamable HTTP. A local port, tunnel used only for private testing, or static website is not a public submission endpoint.
2. Confirm the public, product-specific privacy policy, terms, and support links plus a square brand PNG. Verify that the disclosure describes transport/request logging and any retention actually configured; do not assume that the hosting layer keeps no logs.
3. Create the package with Node 22.12+ from this directory:
   ```bash
   node package.mjs <new-dir> <public-mcp-url> <privacy-url> <terms-url> <support-url> <local-icon.png>
   (cd <new-dir> && zip -r ../tokencosts-ai-pricing.zip plugin.json mcp.json assets)
   ```
   The builder validates input shape but does not contact the endpoint or certify a listing. Use the existing OpenAI Platform organization with verified developer identity and permission to submit. Complete domain verification and the remote scan in the [official submission flow](https://developers.openai.com/plugins/deploy/submission).
4. For review: look up GPT-4o mini and check source link and USD per million tokens; estimate 2,000 input including 1,000 cached and 100 output, expecting USD 0.000285 for the initial snapshot; confirm unsupported routes and invalid counts are rejected. If rates change, regenerate the example from the reviewed snapshot.
