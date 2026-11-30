// A list drawn by hand, for the markers: After Effects' own listbox can't
// colour its rows or show images in them (on macOS), and the point of the
// list is to see at a glance which markers move. Each row has a swatch of
// its label colour and cells of text, bright when that part of the marker
// moves and dim when it stays. A line between rows shows the playhead.

MM.listView = (function () {
    var ROW = 18;
    var HEADER = 18;
    var SWATCH = 10;
    var PAD = 6;
    var COLOURS = {
        background: [0.11, 0.11, 0.11, 1],
        header: [0.55, 0.55, 0.55, 1],
        bright: [0.92, 0.92, 0.92, 1],
        dim: [0.46, 0.46, 0.46, 1],
        band: [1, 1, 1, 0.07],
        rule: [1, 1, 1, 0.08],
        playhead: [0.27, 0.56, 1, 1],
        none: [0.5, 0.5, 0.5, 1]
    };

    // Cuts text to fit width, ending it with an ellipsis.
    function fit(g, text, width) {
        if (width <= 0) {
            return '';
        }
        if (g.measureString(text)[0] <= width) {
            return text;
        }
        var lo = 0;
        var hi = text.length;
        while (lo < hi) {
            var mid = Math.ceil((lo + hi) / 2);
            if (g.measureString(text.substring(0, mid) + '\u2026')[0] <= width) {
                lo = mid;
            } else {
                hi = mid - 1;
            }
        }
        return lo > 0 ? text.substring(0, lo) + '\u2026' : '';
    }

    // Adds the list to parent. onPick(index) when a row is clicked.
    // The view: set(columns, rows, playhead) shows them; reveal(index)
    // scrolls a row into view.
    //   columns: [{ title, width }], width 0 for the one that takes the
    //            rest, after the swatch.
    //   rows: [{ cells: [text], bright: [bool], swatch: [r,g,b] (0 to 255)
    //          or null, band: bool }]
    //   playhead: the row the playhead is before (rows.length for after
    //             the last), or -1 for none.
    function add(parent, onPick) {
        var box = parent.add('group');
        box.orientation = 'row';
        box.alignment = ['fill', 'fill'];
        box.alignChildren = ['fill', 'fill'];
        box.spacing = 0;
        box.margins = 0;
        var canvas = box.add('group');
        canvas.alignment = ['fill', 'fill'];
        canvas.preferredSize = [100, 150];
        var bar = box.add('scrollbar');
        bar.alignment = ['right', 'fill'];
        bar.preferredSize = [14, 150];
        bar.minvalue = 0;
        bar.maxvalue = 0;
        bar.value = 0;
        bar.stepdelta = 1;
        bar.jumpdelta = 5;

        var view = { box: box, columns: [], rows: [], playhead: -1, first: 0 };

        function visibleRows() {
            var h = canvas.size ? canvas.size.height : 150;
            return Math.max(1, Math.floor((h - HEADER) / ROW));
        }

        function syncBar() {
            var most = Math.max(0, view.rows.length - visibleRows());
            view.first = Math.max(0, Math.min(view.first, most));
            bar.maxvalue = most;
            bar.jumpdelta = Math.max(1, visibleRows() - 1);
            bar.value = view.first;
            bar.enabled = most > 0;
        }

        function redraw() {
            syncBar();
            // Groups have no way to ask to be drawn again but this.
            canvas.hide();
            canvas.show();
        }

        bar.onChanging = bar.onChange = function () {
            var v = Math.round(bar.value);
            if (v !== view.first) {
                view.first = v;
                canvas.hide();
                canvas.show();
            }
        };

        canvas.onDraw = function () {
            var g = this.graphics;
            var w = this.size.width;
            var h = this.size.height;
            var solid = g.BrushType.SOLID_COLOR;
            function fill(x, y, fw, fh, colour) {
                g.newPath();
                g.rectPath(x, y, fw, fh);
                g.fillPath(g.newBrush(solid, colour));
            }
            var pens = {};
            function pen(name) {
                if (!pens[name]) {
                    pens[name] = g.newPen(g.PenType.SOLID_COLOR, COLOURS[name], 1);
                }
                return pens[name];
            }

            fill(0, 0, w, h, COLOURS.background);

            // Where each column starts and how wide it is.
            var fixed = PAD + SWATCH + PAD;
            var flex = -1;
            var i;
            for (i = 0; i < view.columns.length; i++) {
                if (view.columns[i].width) {
                    fixed += view.columns[i].width;
                } else {
                    flex = i;
                }
            }
            var xs = [];
            var widths = [];
            var x = PAD + SWATCH + PAD;
            for (i = 0; i < view.columns.length; i++) {
                var cw = i === flex ? Math.max(30, w - fixed - PAD) : view.columns[i].width;
                xs.push(x);
                widths.push(cw - PAD);
                x += cw;
            }

            var textTop = Math.floor((ROW - g.measureString('Xg')[1]) / 2);
            for (i = 0; i < view.columns.length; i++) {
                g.drawString(fit(g, view.columns[i].title, widths[i]), pen('header'), xs[i], textTop);
            }
            fill(0, HEADER - 1, w, 1, COLOURS.rule);

            var rows = view.rows;
            var y = HEADER;
            for (var r = view.first; r < rows.length && y < h; r++) {
                var row = rows[r];
                if (row.band) {
                    fill(0, y, w, ROW, COLOURS.band);
                }
                var sy = y + (ROW - SWATCH) / 2;
                if (row.swatch) {
                    fill(PAD, sy, SWATCH, SWATCH, [row.swatch[0] / 255, row.swatch[1] / 255, row.swatch[2] / 255, 1]);
                } else {
                    g.newPath();
                    g.rectPath(PAD + 0.5, sy + 0.5, SWATCH - 1, SWATCH - 1);
                    g.strokePath(pen('none'));
                }
                for (i = 0; i < view.columns.length && i < row.cells.length; i++) {
                    g.drawString(fit(g, String(row.cells[i]), widths[i]), pen(row.bright[i] ? 'bright' : 'dim'),
                        xs[i], y + textTop);
                }
                y += ROW;
            }

            if (view.playhead >= view.first && view.playhead <= rows.length) {
                var py = HEADER + (view.playhead - view.first) * ROW;
                if (py < h) {
                    fill(0, Math.max(HEADER, py - 1), w, 2, COLOURS.playhead);
                }
            }
        };

        canvas.addEventListener('mousedown', function (e) {
            var index = view.first + Math.floor((e.clientY - HEADER) / ROW);
            if (e.clientY >= HEADER && index >= 0 && index < view.rows.length && onPick) {
                onPick(index);
            }
        });

        view.set = function (columns, rows, playhead) {
            view.columns = columns;
            view.rows = rows;
            view.playhead = playhead;
            redraw();
        };

        // Scrolls so the row is in view, if it isn't.
        view.reveal = function (index) {
            var n = visibleRows();
            if (index < view.first) {
                view.first = index;
            } else if (index >= view.first + n) {
                view.first = index - n + 1;
            }
            redraw();
        };

        view.redraw = redraw;
        return view;
    }

    return { add: add };
})();
