# Installing Marker Manager

Marker Manager is a panel for After Effects. It's one file, Marker Manager.jsx, the same on Mac and Windows. Tested with After Effects 2027, on macOS.

## On a Mac

1. Quit After Effects.
2. In the Finder, go to Applications, then the Adobe After Effects folder for your version (for example Adobe After Effects 2027), then Scripts, then ScriptUI Panels:

   /Applications/Adobe After Effects <version>/Scripts/ScriptUI Panels/

3. Copy Marker Manager.jsx into it. The Mac asks for your password, as the folder belongs to the system.
4. Open After Effects, and choose Window > Marker Manager.jsx. Dock it wherever suits.

## On Windows

1. Quit After Effects.
2. In File Explorer, go to the ScriptUI Panels folder for your version of After Effects:

   C:\Program Files\Adobe\Adobe After Effects <version>\Support Files\Scripts\ScriptUI Panels\

3. Copy Marker Manager.jsx into it. Windows asks to continue as an administrator, as the folder belongs to the system.
4. Open After Effects, and choose Window > Marker Manager.jsx. Dock it wherever suits.

## Importing from Reaper and exporting

These need After Effects to let scripts use files and the network. Turn on Allow Scripts to Write Files and Access Network, in:

- After Effects > Settings > Scripting & Expressions, on a Mac
- Edit > Preferences > Scripting & Expressions, on Windows

The panel says so while it's off.

## Updating

Copy the new Marker Manager.jsx over the old one, then restart After Effects. Your settings and memory banks are kept.

## Trying it without installing

In After Effects, choose File > Scripts > Run Script File... and pick Marker Manager.jsx. It opens as a floating window, until After Effects is closed.

## Help

How it works: https://github.com/garethnunns/ae-marker-manager#readme
Problems and ideas: https://github.com/garethnunns/ae-marker-manager/issues
