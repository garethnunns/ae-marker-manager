// Builds the comps in tests/ae/Marker Manager test.aep (ignored by git),
// the project to try the panel on by hand: run this in an open project
// (node scripts/run-in-ae.mjs tests/ae/make-project.jsx) to add them and
// save it there. Comps it made before are replaced.
//
// - Markers 25: comp markers of every kind (each label colour, with a
//   duration, a protected region, one between frames) and three layers
//   with their own.
// - Markers 29.97 DF: starts at 01:00:00;00, for timecode and Reaper's
//   project start.
// - Empty: no markers at all.

(function () {
    var NAMES = ['Markers 25', 'Markers 29.97 DF', 'Empty'];
    var out = [];

    function marker(prop, t, comment, opts) {
        opts = opts || {};
        var v = new MarkerValue(comment);
        if (opts.duration) {
            v.duration = opts.duration;
        }
        if (opts.label) {
            v.label = opts.label;
        }
        if (opts.protectedRegion) {
            v.protectedRegion = true;
        }
        if (opts.chapter) {
            v.chapter = opts.chapter;
        }
        prop.setValueAtTime(t, v);
    }

    app.beginUndoGroup('Marker Manager test comps');
    try {
        for (var i = app.project.numItems; i >= 1; i--) {
            var item = app.project.item(i);
            for (var n = 0; n < NAMES.length; n++) {
                if (item instanceof CompItem && item.name === NAMES[n]) {
                    item.remove();
                }
            }
        }

        var c = app.project.items.addComp(NAMES[0], 1920, 1080, 1, 120, 25);
        var cm = c.markerProperty;
        var labels = ['Red', 'Yellow', 'Aqua', 'Pink', 'Lavender', 'Peach', 'Sea Foam', 'Blue', 'Green',
            'Purple', 'Orange', 'Brown', 'Fuchsia', 'Cyan', 'Sandstone', 'Dark Green'];
        marker(cm, 1, 'Start');
        for (var l = 0; l < labels.length; l++) {
            marker(cm, 4 + l * 2, labels[l], { label: l + 1 });
        }
        marker(cm, 40, 'Verse (8 s)', { duration: 8, label: 8 });
        marker(cm, 50, 'Chorus (6 s)', { duration: 6, label: 1, chapter: 'Chorus' });
        marker(cm, 60, 'Protected (10 s)', { duration: 10, protectedRegion: true, label: 9 });
        marker(cm, 75.02, 'Between frames');
        marker(cm, 90, 'Long name: a marker whose name goes on and on, to see where it cuts off');
        c.workAreaStart = 0;
        c.workAreaDuration = 30;

        var a = c.layers.addSolid([0.2, 0.3, 0.5], 'Layer A', 1920, 1080, 1, 120);
        var am = a.property('ADBE Marker');
        marker(am, 2, 'A one');
        marker(am, 6, 'A two', { label: 11 });
        marker(am, 12, 'A region', { duration: 5, label: 14 });
        var b = c.layers.addSolid([0.5, 0.3, 0.2], 'Layer B', 1920, 1080, 1, 120);
        var bm = b.property('ADBE Marker');
        marker(bm, 2, 'B same time as A');
        marker(bm, 20, 'B later', { label: 2 });
        c.layers.addNull(120).name = 'No markers';

        var d = app.project.items.addComp(NAMES[1], 1920, 1080, 1, 60, 29.97);
        d.displayStartTime = 3600;
        d.dropFrame = true;
        marker(d.markerProperty, 0, 'Hour');
        marker(d.markerProperty, 10, 'Ten seconds', { label: 9 });
        marker(d.markerProperty, 30, 'Half minute', { duration: 5, label: 13 });

        app.project.items.addComp(NAMES[2], 1920, 1080, 1, 30, 25);
        c.openInViewer();
    } finally {
        app.endUndoGroup();
    }

    var here = File($.fileName).parent;
    var file = new File(here.fsName + '/Marker Manager test.aep');
    app.project.save(file);
    out.push('PASS made the test comps and saved ' + file.fsName);
    if ($.global.MARKER_MANAGER_RESULT) {
        var f = new File($.global.MARKER_MANAGER_RESULT);
        f.open('w');
        f.write(out.join('\n'));
        f.close();
    }
    $.global.MARKER_MANAGER_LAST = out.join('\n');
})();
