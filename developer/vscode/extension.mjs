import * as vscode from 'vscode';
import {routes,price,estimate} from '../pricing/quote.mjs';

export function activate(context) {
  const output = vscode.window.createOutputChannel('TokenCostsAI Pricing');
  context.subscriptions.push(output);
  async function run(isEstimate) {
    const route = await vscode.window.showQuickPick(routes,{title:'Choose a standard text route'});
    if (!route) return;
    let result = price(route);
    if (isEstimate) {
      const counts = {};
      for (const [key, prompt] of [
        ['inputTokens','Total input tokens, including cache reads'],
        ['cachedInputTokens','Confirmed or assumed cached input tokens'],
        ['outputTokens','Output tokens'],
      ]) {
        const answer = await vscode.window.showInputBox({prompt,value:'0',validateInput:text =>
          /^\d+$/.test(text) && Number.isSafeInteger(Number(text)) ? undefined : 'Enter a nonnegative whole token count'});
        if (answer === undefined) return;
        counts[key] = Number(answer);
      }
      try {
        result = estimate({route,...counts});
      } catch (error) {
        await vscode.window.showErrorMessage(error.message);
        return;
      }
    }
    output.clear();
    output.appendLine(JSON.stringify(result,null,2));
    output.show(true);
  }
  for (const [id, isEstimate] of [['price',false],['estimate',true]]) {
    context.subscriptions.push(vscode.commands.registerCommand('tokencostsaiLocal.' + id, () => run(isEstimate)));
  }
}
