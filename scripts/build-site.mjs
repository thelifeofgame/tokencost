import { spawnSync } from 'node:child_process';

// The data feeds and the server/client bundles share the same pricing cutoff.
const env = { ...process.env, NEXT_PUBLIC_RATE_AS_OF: process.env.NEXT_PUBLIC_RATE_AS_OF ?? new Date().toISOString() };
for (const [command, args] of [
  ['npm', ['run', 'build:data']],
  [process.execPath, ['node_modules/next/dist/bin/next', 'build', ...process.argv.slice(2)]],
]) {
  const result = spawnSync(command, args, { env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
