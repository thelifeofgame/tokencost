# Publication preflight

## MCP registry

1. Deploy the standalone HTTP transport only after deciding where it will run. Use the loopback and proxy instructions in the README. The static website alone is not an MCP endpoint.
2. From a separate network use a native MCP client to confirm initialization, `tools/list`, a known price, the documented estimate, and rejection of invalid counts. Confirm both hostname and TLS, and verify that server logs do not capture sensitive content.
3. Copy `server.example.json` to a release working directory as `server.json`. Substitute the verified public endpoint for the example URL. Keep the GitHub owner namespace only if authenticated as the authorized owner. Match the release version to the server version. Never submit the example unchanged.
4. Follow the [official Registry quickstart](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/quickstart.mdx), then query the registry for the exact server name/version. Check [Glama](https://glama.ai/mcp/faq) for its GitHub import or Registry sync after the public source or Registry entry is available.

No registry entry, npm package, or public endpoint is created by this repository change.

## Snapshot mirror

Use `node developer/pricing/archive-snapshot.mjs <new-directory>` from a checkout, or download the 'Pricing snapshot archive' Actions artifact. Verify the checksums against the manifest, then inspect the source links and license. The scheduled workflow starts only when this file is on the default branch. It does not push changes, publish a release, deploy the site, or upload to Hugging Face. Never backfill an archive as if the price had already been verified on that date.
