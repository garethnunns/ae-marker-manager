# AE Marker Manager

<img src="docs/icon.svg" alt="Marker Manager logo" width="80" align="left">

### Move, copy and paste After Effects markers in bulk
[![Check](https://github.com/garethnunns/ae-marker-manager/actions/workflows/check.yml/badge.svg)](https://github.com/garethnunns/ae-marker-manager/actions/workflows/check.yml) [![Release](https://img.shields.io/github/v/release/garethnunns/ae-marker-manager)](https://github.com/garethnunns/ae-marker-manager/releases/latest) [![Downloads](https://img.shields.io/github/downloads/garethnunns/ae-marker-manager/total)](https://github.com/garethnunns/ae-marker-manager/releases) [![After Effects](https://img.shields.io/badge/After%20Effects-ScriptUI%20panel-9999ff)](#install) [![License: MIT](https://img.shields.io/github/license/garethnunns/ae-marker-manager)](LICENSE)

<br clear="left">

An After Effects panel for working with lots of markers at once: move, copy, cut, paste and delete comp and layer markers in bulk, keep sets of them in memory banks, trigger animation from them, and import them from a CSV file or straight from Reaper.

<img src="docs/screenshots/after-effects-marker-list.png" alt="The Marker Manager panel in After Effects, on the Move tab, with the marker list highlighting the markers after the playhead" width="439">

Free and open source, under the [MIT licence](LICENSE).

## Install

Tested with After Effects 2027, on macOS.

1. Download it from the [Generative Noise store](https://store.generativenoise.com/tools/marker-manager) (or the [latest release](https://github.com/garethnunns/ae-marker-manager/releases/latest)) and unzip it.
2. In After Effects, choose **File > Scripts > Install ScriptUI Panel…** and pick `Marker Manager.jsx`.
3. Restart After Effects and open it from **Window > Marker Manager.jsx**. Dock it wherever suits.

It goes in your own ScriptUI Panels folder, so it needs no password, and comes with your settings to a new version of After Effects. Updating, and installing it for everyone on a computer: [docs/install.md](docs/install.md), which is also `INSTALL.txt` in the zip.

For importing from Reaper or exporting a CSV file, turn on **Settings > Scripting & Expressions > Allow Scripts to Write Files and Access Network**; the panel says so while it's off.

It can also be run once, without installing, from **File > Scripts > Run Script File…**, as a floating window.

## Which markers

Everything in the panel works on the markers chosen at the top:

| Setting | What it does |
| --- | --- |
| Source | **Auto** (the default): the selected layers' markers, or the comp's when no layer is selected. Or always the **Comp**, or always **Selected layers**. |
| Region | Markers starting in the **Work area**, the **Whole comp**, **Before playhead** or **After playhead**. |
| Split markers | Markers with a duration move each end separately: only the ends in range move, so the work area can stretch or shorten them. |
| Protected regions | Include protected region markers. Off leaves them where they are. |

In a narrow panel, rows that don't fit go one above another and the tabs become a menu.

## The marker list

<img src="docs/screenshots/docked-marker-panel.png" alt="The panel docked narrow in After Effects, with the tabs as a menu and the list showing the selected layer's markers" width="230" align="right">

Tick **List** to show every marker on the layers (or comp) in use, in time order, with its label colour: the ones the next action affects are highlighted. With **Split markers**, only the end that moves is highlighted. A blue line shows where the playhead is, and clicking a marker moves the playhead to it.

It keeps up as you work: select a layer in Auto and its markers show; move the work area or the playhead and what's in range changes with it. On the Trigger tab it shows the markers the trigger plays from instead, highlighted if their name matches.

<br clear="right">

## Move

- **◀** and **▶** move the markers earlier or later by the amount between them, in frames or seconds. Hold **Shift** to move ten times as far, or **Alt** (Option) to move the other way. **◀◀** and **▶▶** move ten times as far too.
- **To playhead** moves them together so the first starts at the playhead.
- **Snap** moves any between frames onto the nearest one.
- **Delete** deletes them, and **Count** says how many there are.
- **Work area: Save / Apply** remembers a comp's work area, to put it back or set the same one on another comp.
- **Comp markers layer** makes a guide layer with a copy of the comp markers, so J and K (which only jump between layer markers) jump between them too. Press it again after changing the comp markers to bring it up to date.

Nothing is moved before the start of the comp: a move that would is refused whole.

## Copy

- **Copy** and **Cut** take the markers from every selected layer (or the comp). Markers at the same time on more than one layer are taken once.
- **Paste** puts them on every selected layer (or the comp), at their own times or, with **At playhead**, from the playhead. **Clear range first** deletes the markers in range before pasting.
- **Memory banks**: **Store** keeps what was copied in one of five banks, kept between sessions and projects; **Paste** pastes it back, as Paste does.

Pasting onto a marker at the same time replaces it.

## Trigger

Select keyframed properties in the timeline and press **Add trigger**: each property's animation (first keyframe to last) then plays from every marker instead of when it was keyframed, holding its first keyframe before the first marker and its last after. One set of keyframes can then be repeated across a whole comp.

For example, import a song's sections from Reaper, keyframe a flash once, and trigger it from the markers named Chorus: it plays at every chorus, and when the edit changes, importing again moves the markers and the flashes go with them. With **List** ticked, the markers it will play from are highlighted as you set it up.

<img src="docs/screenshots/trigger-animation-from-markers.png" alt="The Trigger tab, set to play the selected After Effects keyframes from each comp marker named Chorus" width="440">

| Setting | What it does |
| --- | --- |
| From | The property's own layer's markers, the comp's, or **Another layer**'s (named in the box beside it). |
| Named | Only markers whose name contains this, so different animations can follow different markers. |
| Delay | Frames after each marker to start. |
| Length | Frames the animation takes; 0 keeps it as keyframed. |
| Fit to marker duration | Markers with a duration stretch the animation to fit them. |
| Reverse | Plays the keyframes backwards. |

The settings are at the top of the expression, to change by hand later. **Remove trigger** takes it off again (and leaves other expressions alone).

## Import

**From** picks where the markers come from, **Reaper** or a **CSV file**, and shows that one's settings; the import button reads them and shows a preview.

### From a CSV file

Reads Reaper's region/marker export (**View > Region/Marker Manager**, then right-click > **Export**) and simpler files: a header row naming the columns (Start, Time or In; Name or Comment; End; Length or Duration; Chapter; URL, and so on) or, without one, the time then the name.

| Setting | What it does |
| --- | --- |
| Times | How the times are written: **auto** (worked out from them), or timecode, minutes:seconds, seconds, frames or samples. |
| fps | The file's frame rate, for timecode and frames. Empty uses the comp's. |
| Hz | The sample rate, for times in samples. |

Reaper writes times as its ruler shows them: set it to timecode or minutes:seconds before exporting, as measures and beats can't be read without the tempo.

A **Color** column (`#FF8000`, or Reaper's own number) gives each marker the nearest label colour, and a **Label** column (0 to 16) sets it outright.

### Straight from Reaper

Turn on Reaper's web interface once (**Preferences > Control/OSC/Web > Add > Web browser interface**, and note its port), then **Import from Reaper…** reads the markers and regions (as markers with a duration) of the project open in Reaper. Nothing needs installing in Reaper.

| Setting | What it does |
| --- | --- |
| Address and port | Where Reaper is running (`127.0.0.1` for this computer) and its web interface's port. |
| Markers, Regions | Which to import. |
| fps | Reaper's project frame rate, to read its project start time. Empty uses the comp's. |

### Into the comp

| Setting | What it does |
| --- | --- |
| Place | **At their timecode** (a marker at 01:00:10:00 lands at 01:00:10:00 in the comp, allowing for the comp's start timecode and Reaper's project start time), **From the comp's start**, **From the playhead**, or **First one at the playhead**. |
| Existing | **Replace imported** (the default): replaces what was imported before, so importing again updates them. Or **Keep all**, or **Replace all** markers. |
| Snap | Puts each marker on the frame it falls in, as Reaper shows it. |
| Colours | Gives each marker the label colour nearest its colour in Reaper (or the file's Color column), going by the label colours set in Preferences. |

Before anything changes, a preview shows the markers where they'll land, with their colours, and what happens to the markers already there. From Reaper, it can also update the comp's start timecode to match the Reaper project's, and when markers fall after the end of the comp, it can fit the comp's length to them. **Import** does it all as one undo step.

<img src="docs/screenshots/import-reaper-markers.png" alt="The preview of importing Reaper markers into After Effects, listing each marker's time, colour and name" width="488">

Imported markers remember where they came from (a `sourceId` cue point parameter, such as Reaper's `M3` or `R2`), which is how importing again knows which to replace.

## Export

**Export CSV…** saves the markers in range as a CSV file laid out as Reaper's export, in timecode, minutes:seconds or seconds.

## Development

The panel is built from plain ES3 sources, with unit tests under Node and a smoke test that runs in After Effects. [CONTRIBUTING.md](CONTRIBUTING.md) has how it's built, tested and released.

## About

Created by [Generative Noise](https://generativenoise.com). Click the logo beside the status line for the version and links.
