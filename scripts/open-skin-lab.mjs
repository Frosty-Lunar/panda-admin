/**
 * Open DEV Skin Lab in the default browser.
 *
 * Default port 6173 — Chrome blocks 6000 (ERR_UNSAFE_PORT / X11).
 * Override: SKIN_LAB_PORT=5999 node scripts/open-skin-lab.mjs
 */
import { exec } from 'node:child_process';
import { platform } from 'node:os';
import process from 'node:process';

const port = process.env.SKIN_LAB_PORT || process.env.VITE_PORT || '6173';
const url = `http://localhost:${port}/_dev/skin-lab`;

function openUrl(target) {
  const p = platform();
  let cmd;
  if (p === 'win32') {
    cmd = `start "" "${target}"`;
  } else if (p === 'darwin') {
    cmd = `open "${target}"`;
  } else {
    cmd = `xdg-open "${target}"`;
  }
  exec(cmd, (error) => {
    if (error) {
      console.error(`[open:skin-lab] failed to open browser: ${error.message}`);
      process.stdout.write(`[open:skin-lab] open manually: ${target}\n`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`[open:skin-lab] ${target}\n`);
  });
}

openUrl(url);
