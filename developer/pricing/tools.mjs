import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {z} from 'zod';
import {routes, price, estimate} from './quote.mjs';

export function createServer() {
  const server = new McpServer({name:'tokencostsai-pricing', version:'0.1.0'});
  const route = z.enum(routes);
  const count = z.number().int().nonnegative().safe();
  function register(name, description, schema, run) {
    server.registerTool(name, {description, inputSchema: z.object(schema).strict(),
      annotations: {readOnlyHint:true, openWorldHint:false}}, args => {
      const data = run(args);
      return {content:[{type:'text', text:JSON.stringify(data)}], structuredContent:data};
    });
  }
  register('get_model_price', 'Look up standard direct-provider text token rates.', {route}, args => price(args.route));
  register('estimate_call_cost', 'Estimate one standard text call. Input includes confirmed cache reads; omitted cached input means zero hits.', {
    route, inputTokens:count, outputTokens:count, cachedInputTokens:count.optional(),
    mode:z.literal('standard-text').optional(),
  }, estimate);
  return server;
}
