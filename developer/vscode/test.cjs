const {test,mock} = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
test('bundled extension registers both commands and reports the shared quote', async () => {
  const commands = new Map();
  const lines = [];
  const inputs = ['2000','1000','100'];
  const vscode = {
    commands:{registerCommand:(id,handler) => commands.set(id,handler)},
    window:{
      createOutputChannel:() => ({clear(){},show(){},appendLine:line => lines.push(JSON.parse(line))}),
      showQuickPick:async () => 'openai/gpt-4o-mini',
      showInputBox:async () => inputs.shift(),
    },
  };
  const loader = Module._load;
  mock.method(Module,'_load', function(name,...args) {
    return name === 'vscode' ? vscode : loader.call(this,name,...args);
  });
  try {
    require('./dist/extension.cjs').activate({subscriptions:[]});
    await commands.get('tokencostsaiLocal.price')();
    await commands.get('tokencostsaiLocal.estimate')();
    assert.equal(lines[0].input,0.15);
    assert.ok(Math.abs(lines[1].estimatedUSD - 0.000285) < 1e-14);
  } finally { mock.restoreAll(); }
});
