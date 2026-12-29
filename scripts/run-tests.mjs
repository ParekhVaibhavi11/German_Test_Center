import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const roots = process.env.npm_package_name === 'german-cbt-backend'
  ? ['src/features', 'tests']
  : ['src', 'scripts'];
const files = roots.flatMap(root => readdirSync(root, { recursive: true })
  .filter(file => /\.test\.m?js$/.test(file))
  .map(file => join(root, file))).sort();

if (!files.length) throw new Error('No test files discovered');
const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
