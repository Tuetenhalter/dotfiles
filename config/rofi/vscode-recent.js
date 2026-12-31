#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const MAX_ITEMS = 20;
const ICON = '/usr/share/pixmaps/vscode.png';

const retv = process.env.ROFI_RETV;
const home = os.homedir();
const storageDir = path.join(home, '.config', 'Code', 'User', 'workspaceStorage');

if (retv === '0') {
  process.stdout.write('\0prompt\x1fvscode\n');

  let dirs = [];
  try {
    dirs = fs.readdirSync(storageDir);
  } catch {
    process.exit(0);
  }

  const entries = [];

  for (const dir of dirs) {
    const wsDir = path.join(storageDir, dir);
    const wsJson = path.join(wsDir, 'workspace.json');
    const stateDb = path.join(wsDir, 'state.vscdb');

    if (!fs.existsSync(wsJson)) continue;

    let mtime = 0;
    try {
      const mtimeFile = fs.existsSync(stateDb) ? stateDb : wsJson;
      mtime = fs.statSync(mtimeFile).mtimeMs;
    } catch {
      continue;
    }

    let folder = '';
    try {
      const data = JSON.parse(fs.readFileSync(wsJson, 'utf8'));
      folder = data.folder || '';
    } catch {
      continue;
    }

    if (!folder.startsWith('file://')) continue;

    const fullPath = decodeURIComponent(folder.slice(7));
    const display = fullPath.startsWith(home)
      ? '~' + fullPath.slice(home.length)
      : fullPath;

    entries.push({ mtime, display, fullPath });
  }

  entries.sort((a, b) => b.mtime - a.mtime);

  for (const { display, fullPath } of entries.slice(0, MAX_ITEMS)) {
    process.stdout.write(`code ${display}\0icon\x1f${ICON}\x1finfo\x1f${fullPath}\n`);
  }

  process.exit(0);
}

if (retv === '1') {
  const target = process.env.ROFI_INFO || process.argv[2];
  if (target) {
    const child = spawn('code', [target], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
  }
}