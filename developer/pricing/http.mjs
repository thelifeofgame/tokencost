import {createMcpExpressApp} from '@modelcontextprotocol/sdk/server/express.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {createServer} from './tools.mjs';

const app = createMcpExpressApp();
app.post('/mcp', async (req, res) => {
  if (req.headers.origin) return res.sendStatus(403); // Native MCP clients only.
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({sessionIdGenerator:undefined, enableJsonResponse:true});
  res.on('close', () => { void server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});
app.all('/mcp', (_req, res) => res.set('Allow', 'POST').sendStatus(405));
const listener = app.listen(Number(process.env.PORT ?? 3100), '127.0.0.1', () => {
  console.error('Listening on http://127.0.0.1:' + listener.address().port + '/mcp');
});
