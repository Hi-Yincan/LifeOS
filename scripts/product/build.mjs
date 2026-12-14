import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
if (process.versions.node.split('.')[0] !== '22') throw new Error('Use the Node 22 version in .node-version');
if (process.argv.length > 2) throw new Error('Use yarn build without arguments');
const run = (script, args = []) => execFileSync(process.execPath, [resolve(root, script), ...args], { cwd: root, stdio: 'inherit' });
for (const file of ['.next', '.swc', 'out', 'tsconfig.tsbuildinfo']) {
  rmSync(resolve(root, file), { recursive: true, force: true });
}
run('scripts/product/prepare-site.mjs');
run('node_modules/next/dist/bin/next', ['build', '--webpack']);
run('scripts/minifyHtml.js');
run('scripts/minifyJs.js');
run('scripts/product/inline-desktop.mjs');
run('scripts/product/audit-site.mjs');
run('scripts/product/package-pages.mjs');
for (const file of ['.next', '.swc', 'tsconfig.tsbuildinfo']) rmSync(resolve(root, file), { recursive: true, force: true });
