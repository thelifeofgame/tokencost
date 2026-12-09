import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const local = file => fileURLToPath(new URL(file, import.meta.url));
for (const transport of ['stdio', 'http']) {
  test(transport + ' price and estimate RPC', {timeout:15000}, async t => {
    let connection;
    if (transport === 'stdio') {
      connection = new StdioClientTransport({command:process.execPath,args:[local('server.mjs')]});
    } else {
      const processHandle = spawn(process.execPath,[local('http.mjs')],{env:{...process.env,PORT:'0'}});
      t.after(() => processHandle.kill());
      const [line] = await once(processHandle.stderr,'data');
      const url = new URL(line.toString().match(/http:\/\/\S+/)[0]);
      connection = new StreamableHTTPClientTransport(url);
      assert.equal((await fetch(url,{method:'POST',headers:{origin:'https://example.org'}})).status,403);
    }
    const client = new Client({name:'test',version:'1'});
    t.after(() => client.close());
    await client.connect(connection);
    const list = await client.listTools();
    assert.deepEqual(list.tools.map(tool => tool.name).sort(), ['estimate_call_cost','get_model_price']);
    const route = 'openai/gpt-4o-mini';
    const call = args => client.callTool({name:'estimate_call_cost',arguments:{route,inputTokens:2000,outputTokens:100,...args}});
    const lookup = await client.callTool({name:'get_model_price',arguments:{route}});
    assert.equal(lookup.structuredContent.cachedInput,0.075);
    assert.equal(lookup.structuredContent.cacheWrite,null);
    const mixed = (await call({cachedInputTokens:1000})).structuredContent;
    assert.ok(Math.abs(mixed.estimatedUSD - 0.000285) < 1e-14);
    assert.equal(mixed.breakdown.uncachedInput.tokens,1000);
    assert.equal((await call({inputTokens:0,outputTokens:0})).structuredContent.estimatedUSD,0);
    for (const invalid of [{cachedInputTokens:2001},{inputTokens:-1},{outputTokens:0.1},{outputTokens:16385},
      {inputTokens:128000},{route:'reseller/gpt-4o-mini'},{mode:'batch'},{cacheWriteTokens:2},{prompt:'unexpected'}]) {
      assert.equal((await call(invalid)).isError,true,JSON.stringify(invalid));
    }
  });
}
