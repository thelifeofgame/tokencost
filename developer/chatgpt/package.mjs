import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';

const [output, endpoint, privacy, terms, support, icon] = process.argv.slice(2);
if (!output || !endpoint || !privacy || !terms || !support || !icon) {
  throw new Error('Usage: node package.mjs <new-directory> <mcp-url> <privacy-url> <terms-url> <support-url> <icon.png>');
}
function publicHttps(input) {
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      !url.hostname.includes('.') || url.hostname.endsWith('.local') ||
      /(^|\.)(localhost|example\.(com|org|net))$/.test(url.hostname) ||
      /^(\d+\.){3}\d+$/.test(url.hostname)) {
    throw new Error('Use a public HTTPS hostname without credentials, query, or fragment');
  }
  return url.href;
}
const mcpUrl = publicHttps(endpoint);
if (new URL(mcpUrl).pathname !== '/mcp') throw new Error('Expected the deployed /mcp endpoint');
const interface_ = {
  displayName: 'TokenCosts AI',
  shortDescription: 'Look up token prices and estimate API calls',
  longDescription: 'Check source-linked OpenAI direct text rates for GPT-4o mini and GPT-4.1 mini. Estimate a single call from input, cache-read, and output token counts. No API key or billing account is needed.',
  category: 'Productivity',
  websiteURL: 'https://tokencostsai.com/',
  privacyPolicyURL: publicHttps(privacy),
  termsOfServiceURL: publicHttps(terms),
  supportURL: publicHttps(support),
  composerIcon: './assets/icon.png',
  defaultPrompt: [
    'Use TokenCosts AI to check GPT-4o mini input and output rates.',
    'Estimate GPT-4o mini with 2,000 input tokens, 1,000 cached input tokens, and 100 output tokens.'
  ]
};
const plugin = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
  name: 'tokencosts-ai-pricing',
  version: '0.1.0',
  description: 'Source-linked rates and single-call estimates for two OpenAI direct text routes.',
  homepage: 'https://tokencostsai.com/',
  repository: 'https://github.com/thelifeofgame/tokencost',
  extensions: {'com.openai': {interface: interface_}}
};
const config = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
  mcpServers: {pricing: {type: 'streamable-http', url: mcpUrl, extensions: {'com.openai': {auth: {type: 'none'}}}}}
};
const bytes = await readFile(icon);
if (bytes.length < 33 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
    bytes.toString('ascii', 12, 16) !== 'IHDR' || bytes.readUInt32BE(16) !== bytes.readUInt32BE(20)) {
  throw new Error('Supply an approved square PNG icon');
}
const dir = resolve(output);
await mkdir(dir);
await mkdir(join(dir, 'assets'));
await writeFile(join(dir, 'assets/icon.png'), bytes, {flag: 'wx'});
for (const [name, data] of Object.entries({'plugin.json': plugin, 'mcp.json': config})) {
  await writeFile(join(dir, name), JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});
}
