1. Unzip the download and put `Marker Manager.jsx` in After Effects' `Scripts/ScriptUI Panels` folder (in its own folder in Applications on a Mac, or `Support Files` in Program Files on Windows).
2. Restart After Effects and open **Window > Marker Manager.jsx**. Dock it wherever suits: narrow, its rows go one above another.
3. Choose the markers at the top: **Source** (the selected layers' or the comp's) and **Region** (the work area, the whole comp, or before or after the playhead). Tick **List** to see them, highlighted if the next action affects them.
4. **Move**, **Copy**, **Trigger**, **Import** and **Export** do the rest. Each change is one undo step.

Tested with After Effects 2027, on macOS.

To import from Reaper, turn on its web interface (**Preferences > Control/OSC/Web > Add > Web browser interface**), and in After Effects turn on **Settings > Scripting & Expressions > Allow Scripts to Write Files and Access Network**.

More on [which markers it uses](https://github.com/garethnunns/ae-marker-manager#which-markers), [the marker list](https://github.com/garethnunns/ae-marker-manager#the-marker-list), [importing from Reaper or a CSV file](https://github.com/garethnunns/ae-marker-manager#import) and [triggering animation](https://github.com/garethnunns/ae-marker-manager#trigger).
