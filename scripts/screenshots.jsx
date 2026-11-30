// Sets After Effects up for each of the pictures in docs/screenshots, for
// scripts/screenshots.mjs, which runs it once a step with $.global.MM_SHOT
// naming the step (and $.global.MM_ROOT the repo's folder): 'setup', then 'panel', 'narrow', 'trigger', 'import' and 'about'
// (each leaves a window for it to capture; the last two open a dialog and
// wait till it's closed), then 'cleanup'.
//
// Everything in the pictures is made up here, so nothing of this computer's
// shows: a comp of a song's markers, and a stand-in for Reaper's answer.
// The panel's settings are kept at setup and put back at cleanup, and the
// comps it makes are removed.
(function () {
    var G = $.global;
    var out = 'PASS';
    var A = 'Marker Manager';
    // The settings the pictures change, and the panel's own defaults for
    // any not set before.
    var DEFAULTS = {
        target: 'auto', range: 'workarea', tab: '0', showList: 'false', split: 'false', 'protected': 'true',
        importFrom: 'reaper', place: 'timecode', existing: 'imported', importQuantise: 'true',
        importColours: 'true', matchStart: 'false', extendComp: 'true', reaperMarkers: 'true',
        reaperRegions: 'true', reaperFps: '', trigSource: 'layer', trigFilter: '', trigDelay: '0',
        trigDuration: '0', trigFit: 'false', trigReverse: 'false'
    };

    // A song's sections: [time, name, label, duration].
    var SECTIONS = [
        [0, 'Intro', 14, 0], [12, 'Verse 1', 9, 0], [28, 'Pre-chorus', 2, 0], [36, 'Chorus 1', 13, 16],
        [52, 'Verse 2', 9, 0], [68, 'Pre-chorus', 2, 0], [76, 'Chorus 2', 13, 16], [92, 'Bridge', 8, 0],
        [108, 'Breakdown', 11, 0], [116, 'Drop', 1, 0], [132, 'Chorus 3', 13, 16], [148, 'Outro', 14, 0],
        [164, 'End', 0, 0]
    ];
    var LAYERS = {
        Lights: [[0, 'Blackout', 0], [12, 'Wash up', 8], [36, 'Chase', 13], [92, 'Haze', 3], [116, 'Strobe', 1]],
        Video: [[0, 'Titles', 0], [36, 'Clip A', 11], [76, 'Clip B', 11]]
    };
    // Reaper's answer for the import: [name, start, end (0 for a marker),
    // colour], a project starting at 01:00:00:00.
    var REAPER = [
        ['Count in', 0, 0, null], ['Intro', 4, 0, [0x4f, 0xb8, 0xc4]], ['Verse 1', 12, 28, [0x6c, 0xc0, 0x5a]],
        ['Chorus 1', 36, 52, [0xf2, 0x6d, 0xd6]], ['Verse 2', 52, 68, [0x6c, 0xc0, 0x5a]],
        ['Chorus 2', 76, 92, [0xf2, 0x6d, 0xd6]], ['Bridge', 92, 0, [0x6b, 0x7f, 0xf0]],
        ['Breakdown', 108, 0, [0xf0, 0x9a, 0x20]], ['Drop', 116, 0, [0xe0, 0x40, 0x40]],
        ['Chorus 3', 132, 148, [0xf2, 0x6d, 0xd6]], ['Outro', 148, 0, [0x4f, 0xb8, 0xc4]], ['End', 164, 0, null]
    ];

    function setting(key, value) {
        app.settings.saveSetting(A, key, String(value));
    }

    // The comps made at setup, by their ids, so only they're removed.
    function made(which) {
        var kept = G.__mmShotKept;
        return kept && kept.made[which] ? app.project.itemByID(kept.made[which]) : null;
    }

    function marker(prop, time, name, label, duration) {
        var mv = new MarkerValue(name);
        mv.label = label;
        mv.duration = duration || 0;
        prop.setValueAtTime(time, mv);
    }

    function closeWindow() {
        if (G.__mmShotWin) {
            try {
                G.__mmShotWin.close();
            } catch (e) {}
            G.__mmShotWin = null;
        }
    }

    function panel(width, height, narrow) {
        closeWindow();
        G.MARKER_MANAGER_NO_UI = true;
        $.evalFile(new File(G.MM_ROOT + '/dist/Marker Manager.jsx'));
        G.MARKER_MANAGER_NO_UI = false;
        var w = G.MarkerManager.ui.build(undefined);
        if (narrow) {
            w.fitWidth(narrow);
        }
        w.size = [width, height];
        w.layout.layout(true);
        w.layout.resize();
        G.__mmShotWin = w;
        return w;
    }

    function control(w, test) {
        var found = null;
        function walk(c) {
            if (!found && test(c)) {
                found = c;
            }
            for (var i = 0; c.children && i < c.children.length; i++) {
                walk(c.children[i]);
            }
        }
        walk(w);
        return found;
    }

    function show(comp, time, selected) {
        comp.openInViewer();
        for (var i = 1; i <= comp.numLayers; i++) {
            comp.layer(i).selected = comp.layer(i).name === selected;
        }
        comp.time = time;
    }

    function reaperBody() {
        var lines = ['MARKER_LIST'];
        var regions = ['REGION_LIST'];
        for (var i = 0; i < REAPER.length; i++) {
            var r = REAPER[i];
            var colour = r[3] ? 0x1000000 + r[3][0] * 65536 + r[3][1] * 256 + r[3][2] : 0;
            if (r[2] > 0) {
                regions.push(['REGION', r[0], i + 1, r[1], r[2], colour].join('\t'));
            } else {
                lines.push(['MARKER', r[0], i + 1, r[1], colour].join('\t'));
            }
        }
        lines.push('MARKER_LIST_END');
        regions.push('REGION_LIST_END');
        return lines.concat(regions, ['TRANSPORT\t0\t10.000000\t0\t01:00:10:00\t6.1.00', '']).join('\n');
    }

    var steps = {
        setup: function () {
            // A run that stopped before cleaning up: take its things away,
            // and keep the settings it kept, not the pictures' it left.
            if (G.__mmShotKept) {
                closeWindow();
                steps.removeComps();
                G.__mmShotKept.made = {};
                var before = G.__mmShotKept;
                steps.fresh();
                G.__mmShotKept.settings = before.settings;
                G.__mmShotKept.item = before.item;
                G.__mmShotKept.time = before.time;
                return 'set up (after a run that stopped part way)';
            }
            steps.fresh();
            return 'set up';
        },
        fresh: function () {
            var kept = {};
            for (var k in DEFAULTS) {
                if (DEFAULTS.hasOwnProperty(k)) {
                    kept[k] = app.settings.haveSetting(A, k) ? app.settings.getSetting(A, k) : DEFAULTS[k];
                }
            }
            var active = app.project.activeItem;
            G.__mmShotKept = { settings: kept, item: active instanceof CompItem ? active.id : null,
                time: active instanceof CompItem ? active.time : 0, made: {} };
            var song = app.project.items.addComp('Song', 1920, 1080, 1, 180, 25);
            G.__mmShotKept.made.song = song.id;
            song.displayStartTime = 3600;
            for (var i = 0; i < SECTIONS.length; i++) {
                var s = SECTIONS[i];
                marker(song.markerProperty, s[0], s[1], s[2], s[3]);
            }
            for (var name in LAYERS) {
                if (LAYERS.hasOwnProperty(name)) {
                    var layer = song.layers.addNull(180);
                    layer.name = name;
                    for (var j = 0; j < LAYERS[name].length; j++) {
                        var l = LAYERS[name][j];
                        marker(layer.property('Marker'), l[0], l[1], l[2], 0);
                    }
                }
            }
            // A flash to trigger: its opacity up and down again.
            var flash = song.layers.addSolid([1, 1, 1], 'Flash', 1920, 1080, 1, 180);
            G.__mmShotKept.made.solid = flash.source.id;
            var opacity = flash.property('ADBE Transform Group').property('ADBE Opacity');
            opacity.setValueAtTime(0, 0);
            opacity.setValueAtTime(0.2, 100);
            opacity.setValueAtTime(1, 0);
            G.__mmShotKept.made.edit = app.project.items.addComp('Edit', 1920, 1080, 1, 60, 25).id;
        },
        panel: function () {
            setting('target', 'auto');
            setting('range', 'after');
            setting('tab', '0');
            setting('showList', 'true');
            setting('split', 'false');
            show(made('song'), 70, null);
            var w = panel(440, 600);
            return 'panel ' + w.size.width + 'x' + w.size.height;
        },
        narrow: function () {
            setting('range', 'comp');
            show(made('song'), 20, 'Lights');
            var w = panel(230, 500, 214);
            return 'narrow ' + w.size.width + 'x' + w.size.height;
        },
        trigger: function () {
            setting('target', 'comp');
            setting('range', 'comp');
            setting('tab', '2');
            setting('trigSource', 'comp');
            setting('trigFilter', 'Chorus');
            setting('trigDelay', '0');
            setting('trigDuration', '0');
            setting('trigFit', 'false');
            setting('trigReverse', 'false');
            var song = made('song');
            show(song, 36, 'Flash');
            var opacity = song.layer('Flash').property('ADBE Transform Group').property('ADBE Opacity');
            opacity.selected = true;
            var w = panel(440, 560);
            return 'trigger ' + w.size.width + 'x' + w.size.height;
        },
        'import': function () {
            setting('tab', '3');
            setting('importFrom', 'reaper');
            setting('place', 'timecode');
            setting('existing', 'imported');
            setting('matchStart', 'true');
            setting('extendComp', 'true');
            setting('importColours', 'true');
            setting('reaperMarkers', 'true');
            setting('reaperRegions', 'true');
            setting('reaperFps', '');
            show(made('edit'), 0, null);
            var w = panel(440, 560);
            var body = reaperBody();
            G.MarkerManager.io.fetchReaper = function () {
                return body;
            };
            G.__mmShotClick = control(w, function (c) {
                return c.type === 'button' && c.text === 'Import from Reaper…';
            });
            // Opens the preview, and waits here till it's closed.
            G.__mmShotClick.onClick();
            return 'import';
        },
        about: function () {
            var w = panel(440, 560);
            G.__mmShotClick = control(w, function (c) {
                return c.type === 'iconbutton' && !!c.onClick;
            });
            G.__mmShotClick.onClick();
            return 'about';
        },
        removeComps: function () {
            var names = ['song', 'edit', 'solid'];
            for (var i = 0; i < names.length; i++) {
                var item = made(names[i]);
                if (item) {
                    item.remove();
                }
            }
        },
        cleanup: function () {
            closeWindow();
            steps.removeComps();
            var kept = G.__mmShotKept;
            if (kept) {
                for (var k in kept.settings) {
                    if (kept.settings.hasOwnProperty(k)) {
                        setting(k, kept.settings[k]);
                    }
                }
                if (kept.item !== null) {
                    var comp = app.project.itemByID(kept.item);
                    if (comp) {
                        comp.openInViewer();
                        comp.time = kept.time;
                    }
                }
            }
            G.__mmShotKept = null;
            return 'cleaned up';
        }
    };

    try {
        out += ' ' + steps[G.MM_SHOT]();
    } catch (e) {
        out = 'FAIL ' + G.MM_SHOT + ': ' + e.message + ' (line ' + e.line + ')';
    }
    G.MARKER_MANAGER_LAST = out;
    if (G.MARKER_MANAGER_RESULT) {
        var f = new File(G.MARKER_MANAGER_RESULT);
        if (f.open('w')) {
            f.write(out);
            f.close();
        }
    }
})();
