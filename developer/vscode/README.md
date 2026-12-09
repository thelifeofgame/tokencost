# TokenCostsAI Local Pricing

From a current checkout of this repository, run `cd developer/vscode`, `npm ci`, `npm test` and `npm run package`. Install the resulting VSIX using **Extensions → Install from VSIX…** or:

```sh
code --install-extension tokencostsai-local-pricing-preview-0.1.0.vsix
```

Open the Command Palette and choose **TokenCostsAI: Look Up Model Price** or **TokenCostsAI: Estimate One Call**. Select a provider/model route. Estimates ask for total input, cached input and output counts, then display the breakdown, catalog revision and source links in the TokenCostsAI Pricing output channel. The bundle includes the same snapshot and quote function as the MCP and requires no network or workspace access.

The publisher ID is a local preview identifier. No marketplace registration is assumed. Packaging is a local operation.
