# Installing Marker Manager

Marker Manager is a panel for After Effects. It's one file, Marker Manager.jsx, the same on Mac and Windows. Tested with After Effects 2027, on macOS.

Download the latest version from the Generative Noise store:
https://store.generativenoise.com/tools/marker-manager

## Installing

The same on a Mac and on Windows:

1. Unzip the download.
2. In After Effects, choose File > Scripts > Install ScriptUI Panel... and pick Marker Manager.jsx.
3. Restart After Effects, and choose Window > Marker Manager.jsx. Dock it wherever suits.

This puts it in your own ScriptUI Panels folder, so it needs no password, and After Effects brings it with your settings when you move to a new version.

## Importing from Reaper and exporting

These need After Effects to let scripts use files and the network. Turn on Allow Scripts to Write Files and Access Network, in:

- After Effects > Settings > Scripting & Expressions, on a Mac
- Edit > Preferences > Scripting & Expressions, on Windows

The panel says so while it's off.

## Updating

Install the new Marker Manager.jsx the same way, which replaces the old one, then restart After Effects. Your settings and memory banks are kept.

## Installing for everyone on the computer

To have it for every user, copy Marker Manager.jsx into the ScriptUI Panels folder in After Effects' own folder instead. That asks for an administrator's password, and needs doing again for each new version.

- Mac: /Applications/Adobe After Effects <version>/Scripts/ScriptUI Panels/
- Windows: C:\Program Files\Adobe\Adobe After Effects <version>\Support Files\Scripts\ScriptUI Panels\

Put it in one place or the other, not both, or it shows twice in the Window menu.

## Trying it without installing

In After Effects, choose File > Scripts > Run Script File... and pick Marker Manager.jsx. It opens as a floating window, until After Effects is closed.

## Help

How it works: https://github.com/garethnunns/ae-marker-manager#readme
Problems and ideas: https://github.com/garethnunns/ae-marker-manager/issues
