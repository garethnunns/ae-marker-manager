// Installs a small loader in After Effects' ScriptUI Panels folder for this
// user (see ae-folders.mjs) that runs dist/Marker Manager.jsx from this
// repository. Once it's in, a change only needs npm run build and the panel
// closed and opened again (Window > Marker Manager (dev).jsx), with no
// copying. Goes in the newest After Effects, or the one named, as
// install.mjs.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { OUT } from './files.mjs';
import { userPanels, appCopies } from './ae-folders.mjs';

const { version, panels } = userPanels(process.argv[2]);
const loader = `// Marker Manager development loader: runs the build in the repository.
$.global.MARKER_MANAGER_HOST = this;
$.evalFile(new File(${JSON.stringify(resolve(OUT))}));
`;
const dest = join(panels, 'Marker Manager (dev).jsx');
writeFileSync(dest, loader);
console.log(`Installed ${dest}.`);
for (const old of appCopies(version, ['Marker Manager (dev).jsx'])) {
  console.log(`An older loader is in the application's folder, which would show twice in the Window menu. Delete it:\n  sudo rm "${old}"`);
}
console.log(`Restart After Effects (${version}) once, then open Window > Marker Manager (dev).jsx.`);
