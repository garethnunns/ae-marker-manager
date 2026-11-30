// The panel: dockable when installed in ScriptUI Panels, a floating window
// when run from File > Scripts. Tabs: Move, Copy, Trigger, Import, Export,
// with the marker list under them. Kept compact: a docked panel can't
// scroll, so anything taller than its frame is cut off. Rows that don't fit
// a narrow panel go one above another instead (see flow), and the tabs
// become a menu.
//
// Moving with a modifier held: Shift moves ten times as far, Alt (Option)
// moves the other way.

MM.ui = (function () {
    var S = MM.settings;
    var CLIP_KEY = '__markerManagerClipboard';
    var BANKS = 5;
    // How often the marker list looks for changes, in milliseconds.
    var LIST_EVERY = 400;
    // Narrower than this, the list leaves out its End and Layer columns.
    var LIST_WIDE = 330;
    var LOGO_COLOUR = [0.78, 0.78, 0.78, 1];

    var TARGETS = [['auto', 'Auto'], ['comp', 'Comp'], ['layers', 'Selected layers']];
    var RANGES = [['workarea', 'Work area'], ['comp', 'Whole comp'], ['before', 'Before playhead'], ['after', 'After playhead']];
    var UNITS = [['frames', 'frames'], ['seconds', 'seconds']];
    var SOURCES = [['layer', 'Its layer\'s markers'], ['comp', 'Comp markers'], ['other', 'Another layer']];
    var FORMATS = [['auto', 'Times: auto'], ['timecode', 'Timecode'], ['clock', 'Minutes:seconds'],
        ['seconds', 'Seconds'], ['frames', 'Frames'], ['samples', 'Samples']];
    var PLACES = [['timecode', 'At their timecode'], ['start', 'From the comp\'s start'],
        ['playhead', 'From the playhead'], ['first', 'First one at the playhead']];
    var IMPORT_FROM = [['reaper', 'Reaper'], ['csv', 'CSV file']];
    var EXISTING = [['imported', 'Replace imported'], ['keep', 'Keep all'], ['all', 'Replace all']];
    var EXPORT_FORMATS = [['timecode', 'Timecode'], ['clock', 'Minutes:seconds'], ['seconds', 'Seconds']];

    // ---- Small builders -----------------------------------------------------

    function group(parent, orientation) {
        var g = parent.add('group');
        g.orientation = orientation || 'row';
        g.alignChildren = ['left', 'center'];
        g.spacing = 6;
        g.margins = 0;
        return g;
    }

    // A row that goes one above another when the panel's too narrow for it.
    // Its chunks (groups made with chunk) stay together.
    function flow(parent, flows) {
        var g = group(parent);
        flows.push(g);
        return g;
    }

    function chunk(parent) {
        return group(parent);
    }

    // A bold line of text above a few rows: lighter than a framed panel,
    // which matters as a docked panel can't scroll.
    function heading(parent, text) {
        var t = parent.add('statictext', undefined, text);
        try {
            t.graphics.font = ScriptUI.newFont(t.graphics.font.name, 'BOLD', t.graphics.font.size);
        } catch (e) {}
        return t;
    }

    // A note, shown while After Effects doesn't let scripts use files and
    // the network, that Reaper and Export need it (see syncAccess).
    function accessNote(parent) {
        var t = parent.add('statictext', undefined, 'Needs Settings > Scripting & Expressions > ' +
            'Allow Scripts to Write Files and Access Network turned on.', { multiline: true });
        t.preferredSize = [200, 50];
        try {
            t.graphics.foregroundColor = t.graphics.newPen(t.graphics.PenType.SOLID_COLOR, [0.95, 0.7, 0.3, 1], 1);
        } catch (e) {}
        return t;
    }

    function label(parent, text, width) {
        var t = parent.add('statictext', undefined, text);
        if (width) {
            t.preferredSize.width = width;
        }
        return t;
    }

    function button(parent, text, tip, onClick, width) {
        var b = parent.add('button', undefined, text);
        b.helpTip = tip;
        b.onClick = onClick;
        if (width) {
            b.preferredSize.width = width;
        }
        return b;
    }

    function check(parent, text, tip, key, fallback) {
        var c = parent.add('checkbox', undefined, text);
        c.helpTip = tip;
        c.value = S.getBool(key, fallback);
        c.onClick = function () { S.set(key, c.value); };
        return c;
    }

    // A drop-down of [value, label] pairs, remembered under key.
    function choice(parent, items, tip, key, fallback) {
        var labels = [];
        for (var i = 0; i < items.length; i++) {
            labels.push(items[i][1]);
        }
        var d = parent.add('dropdownlist', undefined, labels);
        d.helpTip = tip;
        var saved = S.get(key, fallback);
        d.selection = 0;
        for (var j = 0; j < items.length; j++) {
            if (items[j][0] === saved) {
                d.selection = j;
            }
        }
        d.pick = function () {
            return d.selection ? items[d.selection.index][0] : items[0][0];
        };
        d.onChange = function () { S.set(key, d.pick()); };
        return d;
    }

    function field(parent, text, tip, key, width) {
        var e = parent.add('edittext', undefined, S.get(key, text));
        e.helpTip = tip;
        e.preferredSize.width = width || 60;
        e.onChange = function () { S.set(key, e.text); };
        return e;
    }

    function keyState() {
        try {
            var k = ScriptUI.environment.keyboardState;
            return { shift: k.shiftKey, alt: k.altKey };
        } catch (e) {
            return { shift: false, alt: false };
        }
    }

    // The height a column of controls needs: its children's preferred
    // heights, the spacing between them and its margins.
    function contentHeight(container) {
        var m = container.margins;
        var h = (m.length ? m[1] + m[3] : 2 * m) + container.spacing * Math.max(0, container.children.length - 1);
        for (var i = 0; i < container.children.length; i++) {
            if (container.children[i].visible) {
                h += container.children[i].preferredSize.height;
            }
        }
        return Math.ceil(h);
    }

    // Hides a control and takes it out of the layout, or brings it back.
    function showControl(control, on) {
        control.visible = on;
        control.maximumSize = on ? [10000, 10000] : [0, 0];
    }

    // ---- About ----------------------------------------------------------------

    function about() {
        var w = new Window('dialog', 'About Marker Manager');
        w.orientation = 'column';
        w.alignChildren = ['center', 'top'];
        w.spacing = 6;
        w.margins = 18;
        MM.logo.add(w, 150, [1, 1, 1, 0.92]);
        var gap = w.add('group');
        gap.preferredSize.height = 4;
        heading(w, 'Marker Manager ' + MM.VERSION);
        w.add('statictext', undefined, 'Move, copy and paste After Effects markers in bulk.');
        w.add('statictext', undefined, '\u00A9 ' + MM.YEAR + ' Generative Noise');
        w.add('statictext', undefined, 'Free and open source, under the MIT licence.');
        var g = group(w);
        g.margins = [0, 8, 0, 0];
        button(g, 'generativenoise.com', 'Opens Generative Noise\'s website.', function () {
            MM.io.openUrl('https://generativenoise.com');
        });
        button(g, 'GitHub', 'Opens Marker Manager on GitHub: the source, releases and help.', function () {
            MM.io.openUrl(MM.HOMEPAGE);
        });
        var close = button(g, 'Close', '', function () { w.close(); });
        w.cancelElement = close;
        w.defaultElement = close;
        w.show();
    }

    // ---- The panel ------------------------------------------------------------

    function build(thisObj) {
        var win = (thisObj instanceof Panel)
            ? thisObj
            : new Window('palette', 'Marker Manager', undefined, { resizeable: true });
        win.orientation = 'column';
        win.alignChildren = ['fill', 'top'];
        win.spacing = 4;
        win.margins = 6;
        var flows = [];

        var status;
        function say(text) {
            status.text = text;
        }
        // Runs an action, showing what it said or the error it hit.
        function run(fn) {
            return function () {
                try {
                    var message = fn();
                    if (message) {
                        say(message);
                    }
                } catch (e) {
                    say(e.message);
                    alert(e.message, 'Marker Manager');
                }
                refreshList(true);
            };
        }

        // Which markers: shared by every tab.
        var gWhere = flow(win, flows);
        var cSource = chunk(gWhere);
        label(cSource, 'Source', 44);
        var target = choice(cSource, TARGETS,
            'Whose markers to use. Auto uses the selected layers, or the comp\'s with none selected.',
            'target', 'auto');
        var cRange = chunk(gWhere);
        label(cRange, 'Region', 44);
        var rangeList = choice(cRange, RANGES, 'Which of their markers: those starting in this time.', 'range', 'workarea');
        var gFlags = flow(win, flows);
        var split = check(chunk(gFlags), 'Split markers',
            'Markers with a duration move each end separately: only the ends in range move.', 'split', false);
        var prot = check(chunk(gFlags), 'Protected regions',
            'Include protected region markers. Off leaves them where they are.', 'protected', true);

        function opts(extra) {
            var o = {
                target: target.pick(),
                range: rangeList.pick(),
                split: split.value,
                includeProtected: prot.value
            };
            // ExtendScript throws on for-in over undefined.
            extra = extra || {};
            for (var k in extra) {
                if (extra.hasOwnProperty(k)) {
                    o[k] = extra[k];
                }
            }
            return o;
        }

        // Tabs, made from radio buttons over a stack rather than a
        // tabbedpanel: a docked panel is given the height it asks for, and a
        // tabbedpanel on macOS asks for no more than its row of tabs, so
        // everything under them was cut off. A stack asks for its tallest
        // page. In a narrow panel the radio buttons give way to a menu.
        var gNav = group(win);
        var gTabs = group(gNav);
        gTabs.spacing = 10;
        var tabMenu = gNav.add('dropdownlist');
        var TAB_MENU_WIDTH = 110;
        tabMenu.helpTip = 'What to do with the markers.';
        var showListBox = gNav.add('checkbox', undefined, 'List');
        showListBox.helpTip = 'Shows every marker on the layers (or comp) in use, highlighting those the next action affects.';
        showListBox.value = S.getBool('showList', false);

        // What the last action did (how many markers moved, or why none
        // did), under the tabs so it's always in view. The version until
        // then, beside Generative Noise's logo, which opens About.
        var gStatus = group(win);
        gStatus.alignment = ['fill', 'top'];
        status = gStatus.add('statictext', undefined, 'Marker Manager ' + MM.VERSION, { truncate: 'end' });
        status.alignment = ['fill', 'center'];
        status.helpTip = 'What the last action did.';
        var logo = MM.logo.add(gStatus, 30, LOGO_COLOUR, about);
        logo.alignment = ['right', 'center'];
        logo.helpTip = 'About Marker Manager ' + MM.VERSION + ', by Generative Noise.';
        // A faint line under it, between what's chosen and what to do.
        var rule = win.add('group');
        rule.alignment = ['fill', 'top'];
        rule.preferredSize.height = 1;
        rule.onDraw = function () {
            var g = this.graphics;
            g.newPath();
            g.rectPath(0, 0, this.size.width, 1);
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [1, 1, 1, 0.12]));
        };

        var stack = win.add('group');
        stack.orientation = 'stack';
        stack.alignment = ['fill', 'top'];
        stack.alignChildren = ['fill', 'top'];
        var pages = [];
        var showing = 0;
        var built = false;
        // The pages not showing are taken out of the layout too, so the
        // stack is only as tall as the one that is and the list gets the rest.
        function show(index) {
            showing = index;
            for (var i = 0; i < pages.length; i++) {
                showControl(pages[i].page, i === index);
                pages[i].radio.value = i === index;
            }
            if (tabMenu.items.length > index) {
                tabMenu.selection = index;
            }
            S.set('tab', index);
            syncAccess();
            if (built) {
                refreshList(true);
                win.layout.layout(true);
                minimumHeight();
                relayout();
            }
        }
        tabMenu.onChange = function () {
            if (tabMenu.selection && tabMenu.selection.index !== showing) {
                show(tabMenu.selection.index);
            }
        };
        function tab(name) {
            var index = pages.length;
            var radio = gTabs.add('radiobutton', undefined, name);
            radio.onClick = function () { show(index); };
            tabMenu.add('item', name);
            var page = stack.add('group');
            page.orientation = 'column';
            page.alignChildren = ['left', 'top'];
            page.spacing = 4;
            page.margins = [0, 4, 0, 0];
            pages.push({ radio: radio, page: page });
            return page;
        }

        // -- Move --
        var tMove = tab('Move');
        function moveBy(direction) {
            return run(function () {
                var n = parseFloat(amount.text);
                if (isNaN(n) || n <= 0) {
                    throw new Error('Enter how far to move them, more than 0.');
                }
                var comp = MM.ae.activeComp();
                if (!comp) {
                    throw new Error('Open a composition first.');
                }
                var keys = keyState();
                var frames = unit.pick() === 'seconds' ? n * comp.frameRate : n;
                frames = frames * direction * (keys.shift ? 10 : 1) * (keys.alt ? -1 : 1);
                return MM.ae.move(opts(), frames);
            });
        }
        var gArrows = flow(tMove, flows);
        var cArrows = chunk(gArrows);
        button(cArrows, '\u25C0\u25C0', 'Earlier, ten times as far.', moveBy(-10), 38);
        button(cArrows, '\u25C0', 'Earlier (Shift: ten times as far, Alt: later).', moveBy(-1), 30);
        var amount = field(cArrows, '1', 'How far each click moves them.', 'amount', 36);
        button(cArrows, '\u25B6', 'Later (Shift: ten times as far, Alt: earlier).', moveBy(1), 30);
        button(cArrows, '\u25B6\u25B6', 'Later, ten times as far.', moveBy(10), 38);
        var unit = choice(chunk(gArrows), UNITS, 'Frames or seconds.', 'unit', 'frames');

        var gMoveMore = flow(tMove, flows);
        var cMore1 = chunk(gMoveMore);
        button(cMore1, 'To playhead', 'Moves them together so the first starts at the playhead.',
            run(function () { return MM.ae.moveToPlayhead(opts()); }));
        button(cMore1, 'Snap', 'Moves any that are between frames onto the nearest one.',
            run(function () { return MM.ae.quantise(opts()); }));
        var cMore2 = chunk(gMoveMore);
        button(cMore2, 'Delete', 'Deletes them.',
            run(function () { return MM.ae.remove(opts()); }));
        button(cMore2, 'Count', 'Says how many markers are in range.',
            run(function () { return MM.ae.count(opts()); }));

        var gWork = flow(tMove, flows);
        var cWork = chunk(gWork);
        label(cWork, 'Work area');
        button(cWork, 'Save', 'Remembers this comp\'s work area, to put back here or on another comp.',
            run(function () {
                var w = MM.ae.saveWorkArea();
                S.setObject('workArea', w);
                return 'Work area saved from ' + w.comp + '.';
            }), 56);
        button(cWork, 'Apply', 'Sets this comp\'s work area to the saved one.',
            run(function () { return MM.ae.applyWorkArea(S.getObject('workArea')); }), 56);
        button(chunk(gWork), 'Comp markers layer', 'Makes (or brings up to date) a guide layer with a copy of the comp ' +
            'markers, so J and K jump between them.', run(function () { return MM.ae.guideLayer(); }));

        // -- Copy --
        var tCopy = tab('Copy');
        function getClip() {
            return $.global[CLIP_KEY] || null;
        }
        function setClip(clip) {
            $.global[CLIP_KEY] = clip;
        }
        function copyAction(cut) {
            return run(function () {
                var r = MM.ae.copy(opts(), cut);
                if (r.clip) {
                    setClip(r.clip);
                }
                return r.message;
            });
        }
        var atPlayhead, clearRange;
        function pasteOpts() {
            return opts({ atPlayhead: atPlayhead.value, clearRange: clearRange.value });
        }
        var gCopy = group(tCopy);
        button(gCopy, 'Copy', 'Copies them, from every layer they\'re on.', copyAction(false), 60);
        button(gCopy, 'Cut', 'Copies them and deletes them.', copyAction(true), 60);
        button(gCopy, 'Paste', 'Pastes what was copied onto the selected layers, or the comp.',
            run(function () { return MM.ae.paste(pasteOpts(), getClip()); }), 60);
        var gPasteOpts = flow(tCopy, flows);
        atPlayhead = check(chunk(gPasteOpts), 'At playhead',
            'The first goes at the playhead and the rest follow as spaced. Off pastes them at their own times.',
            'atPlayhead', false);
        clearRange = check(chunk(gPasteOpts), 'Clear range first',
            'Deletes the markers in range on each layer (or the comp) before pasting.', 'clearRange', false);

        heading(tCopy, 'Memory banks (kept between sessions)');
        function bankKey(n) {
            return 'bank' + n;
        }
        var recallButtons = [];
        function showBanks() {
            for (var i = 0; i < recallButtons.length; i++) {
                var bk = S.getObject(bankKey(i + 1));
                recallButtons[i].helpTip = bk
                    ? 'Pastes bank ' + (i + 1) + ': ' + bk.markers.length + ' marker' + (bk.markers.length === 1 ? '' : 's') + '.'
                    : 'Bank ' + (i + 1) + ' is empty.';
            }
        }
        function storeBank(n) {
            return run(function () {
                var clip = getClip();
                if (!clip) {
                    throw new Error('Copy some markers first, then store them.');
                }
                S.setObject(bankKey(n), clip);
                showBanks();
                return 'Stored ' + clip.markers.length + ' in bank ' + n + '.';
            });
        }
        function recallBank(n) {
            return run(function () {
                var clip = S.getObject(bankKey(n));
                if (!clip) {
                    throw new Error('Bank ' + n + ' is empty.');
                }
                return MM.ae.paste(pasteOpts(), clip);
            });
        }
        var gStore = group(tCopy);
        label(gStore, 'Store', 34);
        var gRecall = group(tCopy);
        label(gRecall, 'Paste', 34);
        gStore.spacing = gRecall.spacing = 4;
        for (var b = 1; b <= BANKS; b++) {
            button(gStore, String(b), 'Stores what was copied in bank ' + b + '.', storeBank(b), 30);
            recallButtons.push(button(gRecall, String(b), '', recallBank(b), 30));
        }
        showBanks();

        // -- Trigger --
        var tAnim = tab('Trigger');
        var gSource = flow(tAnim, flows);
        var cFrom = chunk(gSource);
        label(cFrom, 'From', 44);
        var source = choice(cFrom, SOURCES, 'Which markers start the selected properties\' keyframes.',
            'trigSource', 'layer');
        var layerName = field(chunk(gSource), '', 'The layer whose markers to use, for "Another layer".', 'trigLayer', 90);
        var gFilter = flow(tAnim, flows);
        var cNamed = chunk(gFilter);
        label(cNamed, 'Named', 44);
        var filter = field(cNamed, '', 'Only markers whose name contains this. Empty for all of them.',
            'trigFilter', 90);
        var cTiming = chunk(gFilter);
        label(cTiming, 'Delay');
        var delay = field(cTiming, '0', 'Frames after each marker to start.', 'trigDelay', 30);
        label(cTiming, 'Length');
        var duration = field(cTiming, '0', 'Frames the animation takes. 0 keeps it as keyframed.', 'trigDuration', 30);
        var gTrigFlags = flow(tAnim, flows);
        var fit = check(chunk(gTrigFlags), 'Fit to marker duration',
            'Markers with a duration stretch the animation to fit it.', 'trigFit', false);
        var reverse = check(chunk(gTrigFlags), 'Reverse', 'Plays the keyframes backwards.', 'trigReverse', false);
        function syncLayerField() {
            layerName.enabled = source.pick() === 'other';
        }
        var sourceChanged = source.onChange;
        source.onChange = function () {
            sourceChanged();
            syncLayerField();
            refreshList(true);
        };
        syncLayerField();
        // The list shows the markers the trigger would use, so it follows
        // the layer and name as they're typed.
        function followField(f) {
            var saved = f.onChange;
            f.onChange = function () {
                saved();
                refreshList(true);
            };
            f.onChanging = function () {
                refreshList(true);
            };
        }
        followField(layerName);
        followField(filter);
        var gTrig = flow(tAnim, flows);
        button(chunk(gTrig), 'Add trigger', 'Plays the selected properties\' keyframes from each marker.',
            run(function () {
                return MM.ae.applyTrigger({
                    source: source.pick(),
                    layerName: layerName.text,
                    filter: filter.text,
                    delay: parseFloat(delay.text) || 0,
                    duration: parseFloat(duration.text) || 0,
                    fit: fit.value,
                    reverse: reverse.value
                });
            }));
        button(chunk(gTrig), 'Remove trigger', 'Takes the trigger expression off the selected properties.',
            run(function () { return MM.ae.removeTrigger(); }));

        // -- Import --
        var tImport = tab('Import');
        function rate(text, comp) {
            var n = parseFloat(text);
            return isNaN(n) || n <= 0 ? comp.fps : n;
        }
        // Where from, and that source's settings, then where they go.
        var gFrom = group(tImport);
        label(gFrom, 'From', 44);
        var importFrom = choice(gFrom, IMPORT_FROM, 'Where the markers come from.', 'importFrom', 'reaper');

        var gReaperAll = group(tImport, 'column');
        gReaperAll.alignChildren = ['left', 'top'];
        gReaperAll.spacing = 4;
        var accessNotes = [accessNote(gReaperAll)];
        var gHost = flow(gReaperAll, flows);
        var cHost = chunk(gHost);
        var host = field(cHost, '127.0.0.1', 'Where Reaper is running (127.0.0.1 for this computer).', 'reaperHost', 90);
        label(cHost, ':');
        var port = field(cHost, '8080', 'The port of Reaper\'s web interface.', 'reaperPort', 48);
        var cReaperFps = chunk(gHost);
        label(cReaperFps, 'fps');
        var reaperFps = field(cReaperFps, '', 'Reaper\'s project frame rate, to read its project start time. ' +
            'Empty uses the comp\'s.', 'reaperFps', 36);
        var gWhich = group(gReaperAll);
        var rMarkers = check(gWhich, 'Markers', 'Import Reaper\'s markers.', 'reaperMarkers', true);
        var rRegions = check(gWhich, 'Regions', 'Import Reaper\'s regions, as markers with a duration.',
            'reaperRegions', true);

        var gCsvAll = group(tImport, 'column');
        gCsvAll.alignChildren = ['left', 'top'];
        gCsvAll.spacing = 4;
        var gCsv = flow(gCsvAll, flows);
        var format = choice(chunk(gCsv), FORMATS, 'How the times in the file are written.', 'csvFormat', 'auto');
        var cRates = chunk(gCsv);
        label(cRates, 'fps');
        var csvFps = field(cRates, '', 'The file\'s frame rate, for timecode and frames. Empty uses the comp\'s.',
            'csvFps', 36);
        label(cRates, 'Hz');
        var sampleRate = field(cRates, '48000', 'Sample rate, for times in samples.', 'sampleRate', 46);

        var gPlace = flow(tImport, flows);
        var cPlace = chunk(gPlace);
        label(cPlace, 'Place', 44);
        var place = choice(cPlace, PLACES, 'Where the markers go.', 'place', 'timecode');
        var cPlaceFlags = chunk(gPlace);
        var importQuantise = check(cPlaceFlags, 'Snap', 'Puts each marker on the frame it falls in, as Reaper shows it.',
            'importQuantise', true);
        var importColours = check(cPlaceFlags, 'Colours',
            'Gives each marker the label colour nearest its colour in Reaper (or the file\'s Color column).',
            'importColours', true);
        var gExisting = group(tImport);
        label(gExisting, 'Existing', 44);
        var existing = choice(gExisting, EXISTING, 'What happens to markers already there.', 'existing', 'imported');

        // Shows what an import would bring in, where each marker lands and
        // what happens to those already there, with the choice to start the
        // comp at Reaper's start timecode (job.start, when known) and to make
        // it longer to fit them. job.place(displayStart) places the markers
        // for a comp starting then: { markers, skipped, notes }. Returns null
        // when cancelled, or { placed, compStart, compDuration }.
        function previewImport(job) {
            var comp = MM.ae.activeComp();
            var fps = comp.frameRate;
            var labels = MM.io.labelColours();
            var tc = app.project.timeDisplayType === TimeDisplayType.FRAMES ? 60 : 90;
            var w = new Window('dialog', 'Import from ' + job.from);
            w.orientation = 'column';
            w.alignChildren = ['fill', 'top'];
            w.spacing = 6;
            w.margins = 14;
            var title = heading(w, ' ');
            var list = MM.listView.add(w, null);
            list.box.preferredSize = [460, 300];

            var gOptions = group(w, 'column');
            gOptions.alignChildren = ['left', 'top'];
            gOptions.spacing = 4;
            var start = null;
            var matchStart = null;
            if (job.start !== null && job.start !== undefined) {
                start = MM.time.quantise(job.start, fps);
                if (Math.abs(start - comp.displayStartTime) > 0.5 / fps) {
                    matchStart = gOptions.add('checkbox', undefined, 'Update the comp start TC to ' +
                        timeText(0, { displayStartTime: start, frameRate: fps }) + ' to match Reaper');
                    matchStart.value = S.getBool('matchStart', false);
                }
            }
            var extend = gOptions.add('checkbox', undefined, 'Fit the comp length to the markers');
            extend.value = S.getBool('extendComp', true);

            w.add('statictext', undefined, MM.list.importNote(existing.pick(), MM.ae.existingCounts(opts())));
            var notesText = w.add('statictext', undefined, ' ', { multiline: true });
            notesText.preferredSize = [460, 20];
            var g = group(w);
            g.alignment = ['right', 'top'];
            var ok = false;
            var cancel = button(g, 'Cancel', '', function () { w.close(); });
            var go = button(g, 'Import', 'Imports them, as one undo step.', function () {
                ok = true;
                w.close();
            });
            w.cancelElement = cancel;
            w.defaultElement = go;

            var shown = false;
            var current;
            var columns;
            var rows;
            var lengthen = false;
            var longer = 0;
            function update() {
                var displayStart = matchStart && matchStart.value ? start : comp.displayStartTime;
                var at = { displayStartTime: displayStart, frameRate: fps };
                current = job.place(displayStart);
                var markers = current.markers;
                var regions = 0;
                var late = 0;
                var last = 0;
                for (var i = 0; i < markers.length; i++) {
                    var m = markers[i];
                    if (m.duration > 0) {
                        regions++;
                    }
                    if (m.time >= comp.duration) {
                        late++;
                    }
                    last = Math.max(last, m.time + m.duration);
                }
                // A frame past the last, so it's on the timeline; no more
                // than After Effects' 3 hours.
                longer = MM.time.frameOf(last, fps) + 1 / fps;
                var fits = longer <= 10800;
                showControl(extend, late > 0);
                extend.enabled = fits;
                extend.text = fits ? 'Fit the comp length to the markers, extending it to ' +
                    MM.time.secondsToTimecode(longer, fps, MM.time.isDropFrameRate(fps))
                    : 'Fit the comp length to the markers (it would be over 3 hours)';
                lengthen = late > 0 && fits && extend.value;
                rows = [];
                for (var j = 0; j < markers.length; j++) {
                    var mk = markers[j];
                    // Dim if it falls after the comp ends, out of sight.
                    var seen = lengthen || mk.time < comp.duration;
                    var cells = [timeText(mk.time, at)];
                    var bright = [seen];
                    if (regions > 0) {
                        cells.push(mk.duration > 0 ? timeText(mk.time + mk.duration, at) : '');
                        bright.push(seen);
                    }
                    cells.push(mk.comment);
                    bright.push(seen);
                    rows.push({ cells: cells, bright: bright, swatch: mk.label > 0 ? labels[mk.label] : null, band: false });
                }
                columns = [{ title: 'Time', width: tc }];
                if (regions > 0) {
                    columns.push({ title: 'End', width: tc });
                }
                columns.push({ title: 'Name', width: 0 });
                var n = markers.length;
                title.text = n + (n === 1 ? ' marker' : ' markers') + (regions > 0 ? ', ' + regions + ' with a duration,' : '') +
                    ' from ' + job.from + ' into ' + comp.name;
                var notes = current.notes.slice(0);
                if (late > 0 && !lengthen) {
                    notes.push(MM.list.lateNote(markers, comp.duration));
                }
                notesText.text = notes.length ? notes.join('\n') : ' ';
                var lines = 0;
                for (var k = 0; k < notes.length; k++) {
                    lines += Math.ceil(notes[k].length / 75);
                }
                notesText.preferredSize.height = Math.max(1, lines) * 18;
                go.enabled = n > 0;
                if (shown) {
                    w.layout.layout(true);
                    list.set(columns, rows, -1);
                }
            }
            if (matchStart) {
                matchStart.onClick = update;
            }
            extend.onClick = update;
            update();
            w.onShow = function () {
                shown = true;
                list.set(columns, rows, -1);
            };
            w.show();
            if (!ok) {
                return null;
            }
            if (matchStart) {
                S.set('matchStart', matchStart.value);
            }
            if (extend.visible && extend.enabled) {
                S.set('extendComp', extend.value);
            }
            return {
                placed: current,
                compStart: matchStart && matchStart.value ? start : undefined,
                compDuration: lengthen ? longer : undefined
            };
        }

        // Places the markers as Place says, shows them, and imports them if
        // that's what's wanted. start: Reaper's start timecode, if known.
        function importThese(from, markers, offset, warnings, start) {
            var info = MM.ae.compInfo();
            var mode = place.pick();
            var picked = previewImport({
                from: from,
                start: start,
                place: function (displayStart) {
                    var placed = MM.place.apply(markers, mode, {
                        displayStart: displayStart,
                        playhead: info.playhead,
                        offset: offset,
                        fps: info.fps,
                        quantise: importQuantise.value
                    });
                    var notes = [];
                    if (placed.markers.length === 0) {
                        notes.push('Every marker would land before the comp\'s start. Try another Place.');
                    } else if (placed.skipped > 0) {
                        notes.push(placed.skipped + ' would land before the comp\'s start, so are left out.');
                    }
                    if (warnings && warnings.length > 0) {
                        notes.push(warnings.length + (warnings.length === 1 ? ' row' : ' rows') +
                            ' of the file couldn\'t be read, so are left out.');
                    }
                    placed.notes = notes;
                    return placed;
                }
            });
            if (!picked) {
                return 'Nothing imported.';
            }
            var message = MM.ae.importMarkers(picked.placed.markers, opts({
                existing: existing.pick(),
                compStart: picked.compStart,
                compDuration: picked.compDuration
            }));
            var left = [];
            if (picked.placed.skipped > 0) {
                left.push(picked.placed.skipped + ' before the comp\'s start left out');
            }
            if (warnings && warnings.length > 0) {
                left.push(warnings.length + ' rows skipped');
            }
            return message + (left.length ? ' (' + left.join('; ') + ')' : '');
        }

        function importCsv() {
            var info = MM.ae.compInfo();
            var file = MM.io.chooseCsv();
            if (!file) {
                return null;
            }
            var rows = MM.csv.parse(MM.io.readText(file));
            var result = MM.table.toMarkers(rows, {
                format: format.pick(),
                fps: rate(csvFps.text, info),
                sampleRate: parseFloat(sampleRate.text),
                colours: importColours.value,
                labels: MM.io.labelColours()
            });
            if (result.error) {
                throw new Error(result.error);
            }
            if (result.warnings.length > 0) {
                $.writeln('Marker Manager: ' + result.warnings.join('\n'));
            }
            return importThese(file.displayName, result.markers, 0, result.warnings, null);
        }

        function importReaper() {
            var info = MM.ae.compInfo();
            var parsed = MM.reaper.parseBody(MM.io.fetchReaper(MM.util.trim(host.text), MM.util.trim(port.text)));
            var markers = MM.reaper.toMarkers(parsed, {
                markers: rMarkers.value,
                regions: rRegions.value,
                colours: importColours.value,
                labels: MM.io.labelColours()
            });
            if (markers.length === 0) {
                throw new Error('Reaper has no markers or regions to import.');
            }
            var start = MM.reaper.startOffset(parsed.transport, rate(reaperFps.text, info));
            var offset = 0;
            if (place.pick() === 'timecode') {
                if (start === null) {
                    say('Couldn\'t read Reaper\'s project start time (set its ruler to timecode); using 0.');
                } else {
                    offset = start;
                }
            }
            return importThese('Reaper', markers, offset, null, start);
        }

        var importButton = button(tImport, 'Import from Reaper\u2026', '', run(function () {
            if (!MM.ae.compInfo()) {
                throw new Error('Open a composition first.');
            }
            return importFrom.pick() === 'csv' ? importCsv() : importReaper();
        }), 160);

        // Shows the settings for where it's importing from.
        function syncFrom() {
            var csv = importFrom.pick() === 'csv';
            showControl(gCsvAll, csv);
            showControl(gReaperAll, !csv);
            importButton.text = csv ? 'Import CSV\u2026' : 'Import from Reaper\u2026';
            importButton.helpTip = csv ? 'Chooses a CSV file and shows its markers, to import.'
                : 'Reads the markers in the project open in Reaper and shows them, to import.';
            if (built) {
                win.layout.layout(true);
                minimumHeight();
                relayout();
            }
        }
        importFrom.onChange = function () {
            S.set('importFrom', importFrom.pick());
            syncFrom();
        };
        syncFrom();

        // -- Export --
        var tExport = tab('Export');
        var exportNote = tExport.add('statictext', undefined,
            'Saves the markers in range as a CSV file, laid out as Reaper\'s.', { multiline: true });
        exportNote.preferredSize.width = 200;
        accessNotes.push(accessNote(tExport));
        var gExport = flow(tExport, flows);
        var cExportFormat = chunk(gExport);
        label(cExportFormat, 'Times');
        var exportFormat = choice(cExportFormat, EXPORT_FORMATS, 'How times are written.', 'exportFormat', 'timecode');
        button(chunk(gExport), 'Export CSV\u2026', 'Saves the markers in range as a CSV file.',
            run(function () {
                var info = MM.ae.compInfo();
                if (!info) {
                    throw new Error('Open a composition first.');
                }
                var markers = MM.ae.exportMarkers(opts());
                if (markers.length === 0) {
                    throw new Error('No markers in range to export.');
                }
                var fmt = exportFormat.pick();
                var rows = MM.table.fromMarkers(markers, function (t, isLength) {
                    var shown = isLength ? t : t + info.displayStart;
                    if (fmt === 'seconds') {
                        return String(Math.round(shown * 1000) / 1000);
                    }
                    if (fmt === 'clock') {
                        return MM.time.secondsToClock(shown);
                    }
                    return MM.time.secondsToTimecode(shown, info.fps, MM.time.isDropFrameRate(info.fps));
                });
                var file = MM.io.saveCsv(info.name + ' markers.csv', MM.csv.stringify(rows));
                return file ? 'Exported ' + markers.length + ' markers to ' + file.displayName + '.' : null;
            }));

        // -- The marker list --
        // Every marker on the layers (or comp) in use, in time order: its
        // label colour, its time and name, bright if the next action moves
        // it and dim if not. Looks for changes a few times a second while
        // it's showing, so it follows the selection, the work area and the
        // playhead. Clicking a marker moves the playhead to it.
        var gList = group(win, 'column');
        gList.alignment = ['fill', 'fill'];
        gList.alignChildren = ['fill', 'fill'];
        gList.spacing = 2;
        var listWide = false;
        var listRows = [];
        var listKey = '';
        var listContext = '';
        var view = MM.listView.add(gList, function (index) {
            var row = listRows[index];
            if (row) {
                try {
                    MM.ae.goTo(row.time);
                } catch (e) {}
                refreshList(false);
            }
        });
        view.box.helpTip = 'The markers on the layers (or comp) in use: highlighted ones are affected by the next action. ' +
            'Click one to move the playhead to it.';
        var listSummary = gList.add('statictext', undefined, ' ', { truncate: 'end' });
        listSummary.alignment = ['fill', 'bottom'];

        function timeText(t, comp) {
            var shown = t + comp.displayStartTime;
            try {
                if (app.project.timeDisplayType === TimeDisplayType.FRAMES) {
                    return String(Math.round(shown * comp.frameRate));
                }
            } catch (e) {}
            return MM.time.secondsToTimecode(shown, comp.frameRate, MM.time.isDropFrameRate(comp.frameRate));
        }

        // What the list shows: the markers in use, or on the Trigger tab the
        // markers the trigger would play from.
        function listOpts() {
            if (pages[showing].page !== tAnim) {
                return opts();
            }
            return opts({ trigger: { source: source.pick(), layer: layerName.text, filter: filter.text } });
        }

        // Which columns the list has: in a wide panel, End when a marker
        // has a duration and Layer when the markers are on more than one.
        function listShape(rows, wide) {
            var shape = { end: false, layer: wide && countLayers(rows) > 1 };
            for (var i = 0; wide && i < rows.length && !shape.end; i++) {
                shape.end = rows[i].duration > 0;
            }
            return shape;
        }

        function listColumns(shape, comp) {
            var tc = 90;
            if (comp && app.project.timeDisplayType === TimeDisplayType.FRAMES) {
                tc = 60;
            }
            var columns = [{ title: 'Time', width: tc }];
            if (shape.end) {
                columns.push({ title: 'End', width: tc });
            }
            columns.push({ title: 'Name', width: 0 });
            if (shape.layer) {
                columns.push({ title: 'Layer', width: 100 });
            }
            return columns;
        }

        // The rows for the view: the time bright when the start moves, the
        // end when the end does, the rest when either does.
        function viewRows(found, shape) {
            var out = [];
            var labels = MM.io.labelColours();
            var rows = found.list.rows;
            for (var i = 0; i < rows.length; i++) {
                var r = rows[i];
                var name = r.comment + (r.protectedRegion ? ' (protected)' : '');
                var start = r.moves === 'both' || r.moves === 'start';
                var end = r.moves === 'both' || r.moves === 'end';
                var any = r.moves !== '';
                var cells = [timeText(r.time, found.comp)];
                var bright = [start];
                if (shape.end) {
                    cells.push(r.duration > 0 ? timeText(r.time + r.duration, found.comp) : '');
                    bright.push(end && r.duration > 0);
                } else if (r.moves === 'end') {
                    name = name + ' (its end)';
                }
                cells.push(name);
                bright.push(any);
                if (shape.layer) {
                    cells.push(r.layer);
                    bright.push(any);
                }
                out.push({ cells: cells, bright: bright, swatch: r.label > 0 ? labels[r.label] : null, band: any });
            }
            return out;
        }

        // Brings the list up to date if anything in it changed (or always,
        // with force). Between full reads it only checks the times (see
        // listFingerprint), which is quick, and reads everything again when
        // they change, or now and then for names and labels: less often the
        // longer a read takes, so a comp with hundreds of markers doesn't
        // slow After Effects down.
        var lastPrint = '';
        var lastRead = 0;
        var readTook = 0;
        function refreshList(force) {
            if (!showListBox.value) {
                return;
            }
            var o = listOpts();
            var print = MM.ae.listFingerprint(o) + '|' + o.target + o.range + o.split + o.includeProtected + listWide +
                (o.trigger ? '|' + o.trigger.source + '|' + o.trigger.layer + '|' + o.trigger.filter : '');
            var now = new Date().getTime();
            if (!force && print === lastPrint && now - lastRead < Math.max(2000, readTook * 20)) {
                followPlayhead();
                return;
            }
            lastPrint = print;
            lastRead = now;
            var found = MM.ae.listMarkers(o);
            readTook = new Date().getTime() - now;
            var rows = [];
            var shape = { end: false, layer: false };
            var summary;
            var playhead = -1;
            var context = '';
            if (found.error) {
                listRows = [];
                summary = found.error;
            } else {
                listRows = found.list.rows;
                shape = listShape(listRows, listWide);
                rows = viewRows(found, shape);
                var layers = countLayers(listRows);
                summary = found.list.total === 0
                    ? 'No markers on ' + (o.trigger && o.trigger.source === 'other' ? MM.util.trim(o.trigger.layer)
                        : (o.trigger ? o.trigger.source === 'comp' : target.pick() === 'comp') || layers === 0 ? 'the comp'
                        : 'the selected layers') + '.'
                    : MM.list.summary(found.list, listRows[0].layer === 'Comp' ? '' : 'on ' + layers + ' layer' + (layers === 1 ? '' : 's')) + '.';
                playhead = playheadRow(listRows, found.comp.time);
                context = found.comp.id + '|' + summary;
            }
            var key = summary + '|' + playhead + '|' + shape.end + shape.layer + '\n';
            for (var j = 0; j < rows.length; j++) {
                key += rows[j].cells.join('\t') + '\t' + rows[j].bright.join(',') + '\t' +
                    (rows[j].swatch ? rows[j].swatch.join(',') : '') + '\n';
            }
            if (!force && key === listKey) {
                return;
            }
            listKey = key;
            listSummary.text = summary;
            view.set(listColumns(shape, found.comp), rows, playhead);
            // When what's listed changes, bring the first marker that moves
            // into view.
            if (context !== listContext) {
                listContext = context;
                for (var k = 0; k < rows.length; k++) {
                    if (rows[k].band) {
                        view.reveal(k);
                        break;
                    }
                }
            }
        }

        // Where the playhead line goes: before the first marker after it.
        function playheadRow(rows, time) {
            for (var i = 0; i < rows.length; i++) {
                if (rows[i].time > time + 1e-6) {
                    return i;
                }
            }
            return rows.length;
        }

        // Moves the playhead line without reading the markers again.
        function followPlayhead() {
            var comp = MM.ae.activeComp();
            if (comp && listRows.length > 0) {
                var row = playheadRow(listRows, comp.time);
                if (row !== view.playhead) {
                    view.playhead = row;
                    view.redraw();
                }
            }
        }

        // How many different layers the rows are on.
        function countLayers(rows) {
            var seen = {};
            var n = 0;
            for (var i = 0; i < rows.length; i++) {
                if (rows[i].layer !== 'Comp' && !seen.hasOwnProperty('_' + rows[i].layer)) {
                    seen['_' + rows[i].layer] = true;
                    n++;
                }
            }
            return n;
        }

        // Looks for changes on a timer, as After Effects says nothing when
        // the selection or the markers change. Stops itself once the panel
        // has gone.
        var tickName = '__markerManagerList' + new Date().getTime() + Math.floor(Math.random() * 100000);
        var task = null;
        function startWatching() {
            if (task !== null) {
                return;
            }
            $.global[tickName] = function () {
                try {
                    if (!win.visible) {
                        return;
                    }
                } catch (gone) {
                    stopWatching();
                    return;
                }
                try {
                    refreshList(false);
                } catch (e) {}
            };
            task = app.scheduleTask('if ($.global["' + tickName + '"]) { $.global["' + tickName + '"](); }',
                LIST_EVERY, true);
        }
        function stopWatching() {
            if (task !== null) {
                try {
                    app.cancelTask(task);
                } catch (e) {}
                task = null;
            }
            $.global[tickName] = null;
        }

        // ---- Fitting the panel's width ------------------------------------

        // Each flow's width side by side, and the tabs', measured once as
        // first laid out.
        function measure() {
            for (var i = 0; i < flows.length; i++) {
                var f = flows[i];
                var w = f.spacing * Math.max(0, f.children.length - 1);
                for (var j = 0; j < f.children.length; j++) {
                    var c = f.children[j];
                    w += Math.max(c.preferredSize.width, c.size ? c.size.width : 0);
                }
                f.rowWidth = w;
            }
            gTabs.rowWidth = gTabs.size.width;
        }

        // Puts each flow in a row or a column, the tabs as buttons or a
        // menu, and the list's columns, to suit the width. True if anything
        // changed.
        function fitWidth(width) {
            var changed = false;
            for (var i = 0; i < flows.length; i++) {
                var want = flows[i].rowWidth > width ? 'column' : 'row';
                if (flows[i].orientation !== want) {
                    flows[i].orientation = want;
                    flows[i].alignChildren = want === 'row' ? ['left', 'center'] : ['left', 'top'];
                    changed = true;
                }
            }
            var narrowTabs = gTabs.rowWidth + 6 + showListBox.size.width > width;
            if (gTabs.visible === narrowTabs || tabMenu.visible !== narrowTabs) {
                showControl(gTabs, !narrowTabs);
                showControl(tabMenu, narrowTabs);
                // It's laid out first while hidden, and would keep that
                // width, too narrow to show the tab's name, without this.
                tabMenu.minimumSize.width = narrowTabs ? TAB_MENU_WIDTH : 0;
                changed = true;
            }
            var wide = width >= LIST_WIDE;
            if (listWide !== wide) {
                listWide = wide;
                refreshList(true);
            }
            return changed;
        }

        function syncList() {
            gList.visible = showListBox.value;
            gList.maximumSize = showListBox.value ? [10000, 10000] : [10000, 0];
            if (showListBox.value) {
                refreshList(true);
                startWatching();
            } else {
                stopWatching();
            }
        }

        function minimumHeight() {
            if (!(win instanceof Window)) {
                // Docked in a stacked group, After Effects shares the
                // column's height between the open panels and cuts off what
                // doesn't fit, unless the panel says how tall it has to be.
                win.minimumSize = [222, contentHeight(win)];
            }
        }

        var fitting = false;
        var testWidth = null;
        function relayout() {
            if (fitting) {
                return;
            }
            fitting = true;
            try {
                var width = testWidth || win.size.width - 2 * win.margins[0];
                if (fitWidth(width)) {
                    win.layout.layout(true);
                    minimumHeight();
                }
                win.layout.resize();
            } finally {
                fitting = false;
            }
        }

        showListBox.onClick = function () {
            S.set('showList', showListBox.value);
            syncList();
            win.layout.layout(true);
            minimumHeight();
            relayout();
        };

        var lastTab = parseInt(S.get('tab', '0'), 10);
        show(lastTab >= 0 && lastTab < pages.length ? lastTab : 0);
        showControl(tabMenu, false);
        syncList();
        built = true;

        // Brings the notes on files and the network up to date, as the
        // setting may have changed since. True if any came or went.
        function syncAccess() {
            if (!accessNotes) {
                return false;
            }
            var need = !MM.io.hasAccess();
            var changed = false;
            for (var i = 0; i < accessNotes.length; i++) {
                if (accessNotes[i].visible !== need) {
                    showControl(accessNotes[i], need);
                    changed = true;
                }
            }
            return changed;
        }
        syncAccess();
        // Coming back to the panel, perhaps from Settings.
        win.onActivate = function () {
            if (syncAccess()) {
                win.layout.layout(true);
                minimumHeight();
                relayout();
            }
        };

        win.onResizing = win.onResize = function () {
            relayout();
        };
        // For the tests: lays the panel out as if it were this wide (null
        // for its own width again).
        win.fitWidth = function (width) {
            testWidth = width;
            relayout();
            win.layout.layout(true);
        };
        if (win instanceof Window) {
            win.onClose = function () {
                stopWatching();
            };
        }
        win.layout.layout(true);
        measure();
        minimumHeight();
        win.layout.layout(true);
        relayout();
        if (win instanceof Window) {
            win.center();
            win.show();
        }
        return win;
    }

    return { build: build };
})();
