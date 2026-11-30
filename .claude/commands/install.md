---
description: Build the panel and install it in After Effects
argument-hint: [the After Effects to install in, e.g. "Adobe After Effects 2026"]
---
Build the panel and install it in After Effects, to try it there.

1. **Which After Effects.** The one given (`$ARGUMENTS`), which is then written to `.claude/ae-version` (ignored by git) for next time. With none, use the one kept there and say so; with none kept either, the newest installed (`scripts/install.mjs` picks it).
2. **Install it**: `npm run install:ae -- "<that After Effects>"`. It goes in the user's own ScriptUI Panels folder, so no password. If it says an older copy is in the application's folder, pass on its `sudo rm` command: that one needs their password, and both would show in the Window menu.
3. **Say what to do next**: restart After Effects (a panel already open there keeps running the old code until then) and open **Window > Marker Manager.jsx**. Say too what is in it that isn't committed, if anything.
