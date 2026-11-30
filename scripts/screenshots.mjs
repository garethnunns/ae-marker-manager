// Takes the pictures in docs/screenshots from After Effects (macOS): the
// panel, the panel narrow, the Trigger tab, an import's preview and About, then the picture
// for when the store's page is shared. The store shows them as they are at a
// release's tag, so they're taken again for each release.
//
//   npm run screenshots              into docs/screenshots
//   npm run screenshots -- <folder>  somewhere else, to look at a change
//
// After Effects has to be open with a project it's fine to add two comps to
// for a moment (they're removed after). scripts/screenshots.jsx sets each
// picture up with made-up markers, so nothing of this computer's shows. It
// presses Escape in After Effects to close the dialogs, which needs this
// terminal to be allowed to control the computer (Privacy & Security >
// Accessibility).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = resolve(process.argv[2] || join(root, 'docs/screenshots'));
mkdirSync(out, { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), 'marker-manager-shots-'));

const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function step(name) {
  const file = join(scratch, `${name}.jsx`);
  writeFileSync(file, `$.global.MM_SHOT = ${JSON.stringify(name)}; $.global.MM_ROOT = ${JSON.stringify(root)}; ` +
    `$.evalFile(new File(${JSON.stringify(join(root, 'scripts/screenshots.jsx'))}));`);
  execFileSync('node', [join(root, 'scripts/run-in-ae.mjs'), file], { stdio: 'inherit' });
}

// The newest of After Effects' windows with this title, waiting for it.
function windowId(title) {
  for (let tries = 0; tries < 20; tries += 1) {
    const lines = execFileSync('swift', [join(root, 'scripts/windows.swift'), title], { encoding: 'utf8' }).trim();
    if (lines) return lines.split('\n')[0].split(' ')[0];
    wait(250);
  }
  throw new Error(`No "${title}" window in After Effects.`);
}

function front() {
  execFileSync('osascript', ['-e', 'tell application "System Events" to tell (first process whose name contains "After Effects") to set frontmost to true']);
}

function capture(title, name) {
  front();
  wait(800);
  const file = join(out, name);
  execFileSync('screencapture', ['-x', '-o', '-l', windowId(title), file]);
  console.log(`  ${file}`);
  return file;
}

function escape() {
  front();
  execFileSync('osascript', ['-e', 'delay 0.3', '-e', 'tell application "System Events" to key code 53']);
  wait(500);
}

execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
step('setup');
try {
  step('panel');
  const panel = capture('Marker Manager', 'panel.png');
  step('narrow');
  capture('Marker Manager', 'narrow.png');
  step('trigger');
  capture('Marker Manager', 'trigger.png');
  step('import');
  const preview = capture('Import from Reaper', 'import.png');
  escape();
  step('about');
  capture('About Marker Manager', 'about.png');
  escape();
  execFileSync('swift', [join(root, 'scripts/share.swift'), join(out, 'share.png'), panel, preview]);
  console.log(`  ${join(out, 'share.png')}`);
} finally {
  step('cleanup');
  rmSync(scratch, { recursive: true, force: true });
}
