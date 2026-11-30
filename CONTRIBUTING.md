# Contributing

Bug reports and ideas are welcome as [issues](https://github.com/garethnunns/ae-marker-manager/issues), and fixes as pull requests. For anything bigger than a fix, open an issue first to talk it through.

## How it's built

The panel is one ExtendScript file, `dist/Marker Manager.jsx`, built from `src/`:

- `src/core/` is plain ES3 with no After Effects in it: times and timecode, CSV, marker operations, Reaper's protocol, the trigger expression. It runs the same under Node, where the unit tests run it.
- `src/ae/` is what talks to After Effects: reading and writing markers, files and the network, and the panel. The marker list and Generative Noise's logo are drawn by hand (`listview.jsx`, `logo.jsx`), as After Effects' own list can't colour its rows.

```sh
npm install
npm run verify     # build dist/Marker Manager.jsx, check it's ES3, run the unit tests
npm run test:ae    # run tests/ae/smoke.jsx in the After Effects that's open (macOS)
npm run install:ae # copy the build into your ScriptUI Panels folder for the newest After Effects
```

`npm run test:ae` adds a comp to the open project, tests every action on it, and deletes it again. It needs After Effects open, and leaves the project marked as changed.

`tests/ae/make-project.jsx` builds a project to try the panel on by hand: comp markers in every label colour, with durations, a protected region and one between frames, layers with their own, and a drop-frame comp starting at 01:00:00;00. Run it in an open project (`node scripts/run-in-ae.mjs tests/ae/make-project.jsx`) and it saves it as `tests/ae/Marker Manager test.aep`, which git ignores, as what's tried in it is your own and its format depends on your After Effects.

`npm run screenshots` takes the pictures in `docs/screenshots` from After Effects (open, with a project it's fine to add two comps and a solid to for a moment): the panel, narrow, the Trigger tab, an import's preview, About, and `share.png` for when the store's page is shared. Everything in them is made up by `scripts/screenshots.jsx`, which puts the panel's settings back after. `npm run screenshots -- <folder>` takes them somewhere else, to look at a change.

`npm run install:dev` puts a small loader in the same folder that runs the build here, so after a change only `npm run build` and the panel closed and opened again are needed. Both go in your own folder beside After Effects' preferences, as **Install ScriptUI Panel…** does, so neither needs a password; name a version to pick it (`npm run install:ae -- 2026`).

## Releasing

Bump the version in `package.json`, add `docs/release-notes/<version>.md` (no title; `## New`, `## Improved` and `## Fixed`, each left out if empty, a line a change), take the pictures again with `npm run screenshots`, commit, and push a `v<version>` tag: the release workflow builds the panel, zips it with `docs/install.md` as `INSTALL.txt`, publishes it with its notes, and tells the [Generative Noise store](https://store.generativenoise.com/tools/marker-manager) to show it.

## Ground rules

- ExtendScript is ES3: everything in `src/` must parse as ES3, which `npm run verify` checks. No `let`/`const`, arrow functions, `forEach`/`map`/`indexOf`, `trim`, `JSON` or trailing commas; `MM.util` and `MM.serial` have what's needed instead.
- The built script is ASCII: write anything else as a `\u....` escape.
- Logic goes in `src/core/`, with unit tests in `tests/`; only reading and writing After Effects goes in `src/ae/`. A new core file is added to `scripts/files.mjs`, in order.
- Every action that changes the project is one undo step, and works out all its changes before making any, so an error leaves things as they were.
- What the panel says (labels, help tips, messages) and the README are plain and short, in everyday words, with UK spelling.
- Before a pull request: `npm run verify`, and `npm run test:ae` if anything in `src/ae/` changed.

By contributing, you agree your work is released under the [MIT licence](LICENSE).
