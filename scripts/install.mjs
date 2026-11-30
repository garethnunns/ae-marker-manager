// Copies the built panel into After Effects' ScriptUI Panels folder for this
// user (see ae-folders.mjs), so it shows in the Window menu after a restart.
// Goes in the newest After Effects, or the one named:
//   npm run install:ae -- "Adobe After Effects 2027"   (or 2027, or 27.0)
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { OUT } from './files.mjs';
import { userPanels, appCopies } from './ae-folders.mjs';

const { version, panels } = userPanels(process.argv[2]);
const dest = join(panels, 'Marker Manager.jsx');
copyFileSync(OUT, dest);
console.log(`Installed in ${dest}.`);
for (const old of appCopies(version, ['Marker Manager.jsx'])) {
  console.log(`An older copy is in the application's folder, which would show twice in the Window menu. Delete it:\n  sudo rm "${old}"`);
}
console.log(`Restart After Effects (${version}), then open it from Window > Marker Manager.jsx.`);
