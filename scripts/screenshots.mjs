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
// presses Escape (or Return) in After Effects to close the dialogs, which needs this
// terminal to be allowed to control the computer (Privacy & Security >
// Accessibility).
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = resolve(process.argv[2] || join(root, 'docs/screenshots'));
mkdirSync(out, { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), 'marker-manager-shots-'));

const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function stepFile(name) {
  const file = join(scratch, `${name}.jsx`);
  writeFileSync(file, `$.global.MM_SHOT = ${JSON.stringify(name)}; $.global.MM_ROOT = ${JSON.stringify(root)}; ` +
    `$.evalFile(new File(${JSON.stringify(join(root, 'scripts/screenshots.jsx'))}));`);
  return file;
}

function step(name) {
  execFileSync('node', [join(root, 'scripts/run-in-ae.mjs'), stepFile(name)], { stdio: 'inherit' });
}

// After Effects' windows with this title, newest first. Closed ones can
// linger in the list, so a picture's window is one that wasn't there before.
function windows(title) {
  const lines = execFileSync('swift', [join(root, 'scripts/windows.swift'), title], { encoding: 'utf8' }).trim();
  return lines ? lines.split('\n').map((line) => line.split(' ')[0]) : [];
}

// The new window with this title, once it's there.
function fresh(before, title, name) {
  for (let tries = 0; tries < 40; tries += 1) {
    const id = windows(title).find((each) => !before.has(each));
    if (id) return id;
    wait(250);
  }
  throw new Error(`No new "${title}" window in After Effects after ${name}.`);
}

// Runs a step, and waits for the new window with this title it opens.
function open(name, title) {
  const before = new Set(windows(title));
  step(name);
  return fresh(before, title, name);
}

// Runs a step that opens a dialog and waits for it to close: in the
// background, so the dialog can be captured, then closed with Escape (or
// Return, its default button, if that didn't do it).
async function dialog(name, title, file) {
  const before = new Set(windows(title));
  const child = spawn('node', [join(root, 'scripts/run-in-ae.mjs'), stepFile(name)], { stdio: 'inherit' });
  const done = new Promise((ok, fail) => child.on('exit', (code) => (code === 0 ? ok() : fail(new Error(`${name} failed`)))));
  const shot = capture(fresh(before, title, name), file);
  for (const key of [53, 36, 53]) {
    press(key);
    const closed = await Promise.race([done.then(() => true), new Promise((ok) => setTimeout(() => ok(false), 3000))]);
    if (closed) return shot;
  }
  throw new Error(`Couldn't close "${title}" in After Effects: close it and run this again.`);
}

function front() {
  execFileSync('osascript', ['-e', 'tell application "System Events" to tell (first process whose name contains "After Effects") to set frontmost to true']);
}

function capture(id, name) {
  front();
  wait(800);
  const file = join(out, name);
  execFileSync('screencapture', ['-x', '-o', '-l', id, file]);
  console.log(`  ${file}`);
  return file;
}

function press(key) {
  front();
  execFileSync('osascript', ['-e', 'delay 0.3', '-e', `tell application "System Events" to key code ${key}`]);
}

execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
step('setup');
try {
  const panel = capture(open('panel', 'Marker Manager'), 'after-effects-marker-list.png');
  capture(open('narrow', 'Marker Manager'), 'docked-marker-panel.png');
  capture(open('trigger', 'Marker Manager'), 'trigger-animation-from-markers.png');
  const preview = await dialog('import', 'Import from Reaper', 'import-reaper-markers.png');
  await dialog('about', 'About Marker Manager', 'marker-manager-about.png');
  execFileSync('swift', [join(root, 'scripts/share.swift'), join(out, 'share.png'), panel, preview]);
  console.log(`  ${join(out, 'share.png')}`);
} finally {
  step('cleanup');
  rmSync(scratch, { recursive: true, force: true });
}
