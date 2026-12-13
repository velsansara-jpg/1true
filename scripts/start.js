// `npm start` — one command: installs packages (first time only), builds the website, starts the server.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`\n  1True needs Node.js 22.13 or newer (you have ${process.versions.node}).\n  Download the LTS version from https://nodejs.org and try again.\n`);
  process.exit(1);
}
// shell is needed only for `npm` on Windows (npm.cmd). Node itself is started without a shell,
// so paths with spaces like "C:\Program Files\nodejs\node.exe" work.
const run = (cmd, args, shell = false) => {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
if (!fs.existsSync(path.join(root, 'node_modules', 'vite'))) {
  console.log('\n  First start: installing packages (1–2 minutes)…\n');
  run('npm', ['install', '--no-audit', '--no-fund'], process.platform === 'win32');
}
console.log('\n  Building the website…\n');
run(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'warn']);
process.env.NODE_NO_WARNINGS = '1';
await import('../server/index.js');
