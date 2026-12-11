# TokenCosts AI (Tokencost) - Global LLM Pricing, Benchmarks & Smart Routing

[![TokenCosts AI](https://img.shields.io/badge/Status-Live%20in%20Production-emerald)](https://tokencostsai.com)
[![Next.js 14](https://img.shields.io/badge/Next.js-14.2%20App%20Router-black)](https://nextjs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> The Ultimate AI Bill Simulator & Smart Model Router for Developers, SaaS Builders, and AI FinOps.

**Official website:** [TokenCosts AI (tokencostsai.com)](https://tokencostsai.com/)  
**Official source repository:** [thelifeofgame/tokencost](https://github.com/thelifeofgame/tokencost)

TokenCosts AI is a web-based LLM API pricing catalog, cost simulator, and model comparison tool. This repository contains the source for that website.

## December 2026 API pricing spot check

Checked on **December 11, 2026**, against the providers' published pricing. Rates are **USD per 1 million tokens** for direct, standard, paid text API requests, without caching, batch discounts, or tool fees. The example is a reproducible calculation, not a live API call or invoice.

| Provider / API model ID | Input | Output | Example: 2,000 input + 100 output tokens | Official source |
| --- | ---: | ---: | ---: | --- |
| OpenAI / `gpt-4o-mini` | $0.15 | $0.60 | $0.000360 | [OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-4o-mini) |
| OpenAI / `gpt-4.1-mini` | $0.40 | $1.60 | $0.000960 | [OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-4.1-mini) |
| Google Gemini Developer API / `gemini-2.5-flash-lite` | $0.10 | $0.40 | $0.000240 | [Google standard paid-tier pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-2.5-flash-lite) |

Example formula: `(2,000 × input rate + 100 × output rate) ÷ 1,000,000`. For current rates and cache or batch scenarios, see the [TokenCosts AI model pricing catalog](https://tokencostsai.com/models/) and [cost calculator](https://tokencostsai.com/calculator/).

---

## 🚀 Key Features

- **True-Cost Simulator**: Accurate calculation of base input/output rates, Prompt Caching hit/write amortization (OpenAI, Anthropic 5m cache, DeepSeek, Google Context Cache), Batch API 50% discounts, and long-context tiered pricing (>128k/272k).
- **Context-Aware Smart Router**: Automatically recommends Pareto-optimal multi-model routing combinations (e.g. Planning: DeepSeek-R1 + Execution: Claude 3.5 Sonnet / GPT-6.2 Sol + Extraction: Flash models) saving up to 70%~93%.
- **370+ Global Foundational Models**: Standardized catalog tracking rates, context windows, throughput (t/s), latency (TTFT), and Artificial Analysis benchmark indices.
- **Frontier Comparisons**: Pre-rendered SSG comparison matrix covering 1,400+ head-to-head pairs with letter-ordered canonical slugs and dynamic OpenGraph assets.
- **Global Multi-Language (i18n)**: Native sub-path support for 6 key languages (`en`, `zh-CN`, `zh-TW`, `ja`, `ko`, `es`) with preserved state across URL queries.
- **One-Click Config Export**: Instant code generation for LiteLLM `config.yaml`, Vercel AI SDK (TypeScript), and OpenAI SDK (Python).

---

## 🛠️ Tech Stack

- **Framework**: Next.js 14+ (App Router, Static Site Generation `output: 'export'`)
- **Styling**: Tailwind CSS, Shadcn/UI
- **Icons**: Lucide React
- **Hosting / Edge**: High-speed Caddy reverse proxy & static file server behind Cloudflare CDN
- **Data Pipelines**: Automated Python data ingestion syncing live provider fees, Artificial Analysis intelligence scores, and OpenRouter rankings daily.

---

## 📦 Getting Started

### Prerequisites

- Node.js 18+ or 20+
- npm / yarn / pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/thelifeofgame/tokencost.git
cd tokencost

# Install dependencies
npm install

# Start local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the simulator locally.

### Production Build & Export

```bash
# Export static pages to out/ directory
npm run build
```

---

## Developer pricing tools

The local tools below use a reviewed snapshot of OpenAI direct standard-text rates for **GPT-4o mini** and **GPT-4.1 mini**. They run offline after setup and do not need an API key. These are estimates, not invoices. The website's broader catalog is separate.

### Install the VS Code extension (local preview)

From the repository root, with Node.js 22.12+ and VS Code 1.96+:

```bash
cd developer/vscode
npm ci
npm run package
code --install-extension tokencostsai-local-pricing-preview-0.1.0.vsix
```

If `code` is not on your PATH, select **Extensions → … → Install from VSIX…** and choose the generated file. Open the Command Palette and run **TokenCostsAI: Look Up Model Price** or **TokenCostsAI: Estimate One Call**. This preview is not published to VS Code Marketplace. [Extension guide](developer/vscode/README.md)

### Install the pricing MCP (local)

From the repository root:

```bash
cd developer/pricing
npm ci
npm test
```

For an MCP client with an `mcpServers` configuration (such as Claude Desktop), register the local server. Replace the path below with the absolute path to your checkout; if the client cannot find `node`, use its absolute executable path.

```json
{
  "mcpServers": {
    "tokencost": {
      "command": "node",
      "args": ["/absolute/path/to/tokencost/developer/pricing/server.mjs"]
    }
  }
}
```

Use `get_model_price` to look up rates or `estimate_call_cost` to estimate a request. [MCP guide and sample inputs](developer/pricing/README.md). No public MCP endpoint is required for local install.

### Data exports and embeddable cards

- Download the [CSV](developer/pricing/snapshots/v1/prices.csv) or [JSON](developer/pricing/snapshots/v1/prices.json), with [schema](developer/pricing/snapshots/v1/schema.json) and [dataset notes](developer/pricing/dataset/README.md).
- See the [iframe guide](developer/embed/README.md) for local preview and embedding after static hosting.

---

## 📄 License

This project is licensed under the MIT License.
