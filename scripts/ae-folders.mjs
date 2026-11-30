// Where npm run install:ae and install:dev put the panel: After Effects' own
// ScriptUI Panels folder for this user, as File > Scripts > Install ScriptUI
// Panel does, beside its preferences. It's yours, so it needs no password,
// and After Effects copies it across to a new version when it migrates the
// settings. Each version has its own, named by its number (27.0), not its
// year (2027).
//
//   macOS:   ~/Library/Preferences/Adobe/After Effects/<version>/Scripts/ScriptUI Panels
//   Windows: %APPDATA%\Adobe\After Effects\<version>\Scripts\ScriptUI Panels
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PANELS = ['Scripts', 'ScriptUI Panels'];

export const preferences = process.platform === 'win32'
  ? join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'Adobe', 'After Effects')
  : join(homedir(), 'Library', 'Preferences', 'Adobe', 'After Effects');

const number = (version) => version.split('.').map((part) => parseInt(part, 10) || 0);
const newer = (a, b) => {
  const [x, y] = [number(a), number(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  }
  return 0;
};

// The newest After Effects' folder, or the one asked for: its number
// ("27.0"), or its name or year ("Adobe After Effects 2027", "2027"), for
// which the newest 27.x. Made if it isn't there yet. { version, panels }.
export function userPanels(wanted) {
  if (!existsSync(preferences)) {
    throw new Error(`No After Effects preferences in ${preferences}: open After Effects once first.`);
  }
  let versions = readdirSync(preferences).filter((name) => /^\d+(\.\d+)*$/.test(name)).sort(newer);
  if (wanted) {
    const year = /(?:^|\D)(20\d\d)(?:\D|$)/.exec(wanted);
    versions = year
      ? versions.filter((v) => number(v)[0] === Number(year[1]) - 2000)
      : versions.filter((v) => v === wanted.trim());
  }
  const version = versions.pop();
  if (!version) {
    throw new Error(wanted ? `No preferences for After Effects ${wanted} in ${preferences}: open it once first.`
      : `No After Effects versions in ${preferences}: open After Effects once first.`);
  }
  const panels = join(preferences, version, ...PANELS);
  mkdirSync(panels, { recursive: true });
  return { version, panels };
}

// Copies of the panel left in the application's own ScriptUI Panels folder
// for this version, where older installs put it: the Window menu would show
// both.
export function appCopies(version, names) {
  const year = 2000 + number(version)[0];
  const apps = process.platform === 'win32' ? 'C:\\Program Files\\Adobe' : '/Applications';
  const app = join(apps, `Adobe After Effects ${year}`);
  const panels = process.platform === 'win32'
    ? join(app, 'Support Files', ...PANELS)
    : join(app, ...PANELS);
  return names.map((name) => join(panels, name)).filter((path) => existsSync(path));
}
