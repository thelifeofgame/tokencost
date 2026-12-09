import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const destination = process.argv[2];
if (!destination) throw new Error('Usage: node archive-snapshot.mjs <new output directory>');
const target = resolve(destination);
execFileSync(process.execPath, [join(root, 'export.mjs')], {stdio: 'inherit'});
execFileSync('git', ['diff', '--exit-code', 'HEAD', '--', 'developer/pricing/snapshots/v1'], {
  cwd: join(root, '../..'), stdio: 'inherit',
});
const revision = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
const source = join(root, 'snapshots/v1');
const snapshot = JSON.parse(await readFile(join(source, 'prices.json'), 'utf8'));
await mkdir(target);
const files = Object.fromEntries(await Promise.all(['prices.csv', 'prices.json', 'schema.json'].map(async name => {
  const content = await readFile(join(source, name));
  await writeFile(join(target, name), content, {flag: 'wx'});
  return [name, createHash('sha256').update(content).digest('hex')];
})));
await cp(join(root, 'dataset/README.md'), join(target, 'README.md'), {errorOnExist: true, force: false});
await writeFile(join(target, 'manifest.json'), JSON.stringify({
  project: 'https://tokencostsai.com/',
  sourceRevision: revision, catalogAsOf: snapshot.catalogAsOf,
  archivedAt: new Date().toISOString(), rowCount: snapshot.rows.length, sha256: files,
}, null, 2) + '\n', {flag: 'wx'});
