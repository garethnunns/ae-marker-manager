// Generative Noise's logo (GN Logo 2026.1, the small version), drawn as
// shapes rather than an image so it's sharp at any size and on any screen.
// Each row is a row of its grid: a character a cell, '0' for no dot and 1
// to z (base 36) for the dot's size, from scripts/logo.mjs.

MM.logo = (function () {
    var ROWS = [
        '02222222222200222222002220',
        '6kkkkkkkkkkkcakkkkkkh6gkk8',
        '9mmmmmmmmmmmeemmmmmmk8imm9',
        '9mmmlllllllleemmmmmmk8imm9',
        '9mmk988888874dmmjfmmk8imm9',
        '9mmi6dfffffe6cmmg9lmk8imm9',
        '9mmi8kmmmmmmeemmg9lmk8imm9',
        '9mmi8kmmmmmmeemmg9lmk8imm9',
        '9mmi6deeflmmeemmg9lml8imm9',
        '9mmk9888akmmeemmg9lmlfkmm9',
        '9mmmlllllmmmeemmg9lmmmmmm9',
        '9mmmmmmmmmmmeemmg9lmmmmmm9',
        '6jkkkkkkkkkkackkf6ikkkkkj6',
        '02222222222200221002222220'
    ];
    var COLS = ROWS[0].length;
    var ASPECT = COLS / ROWS.length;

    // Draws it in the box (x, y, width, height), centred, in colour
    // [r, g, b, a] (0 to 1).
    function draw(g, x, y, width, height, colour) {
        var cell = Math.min(width / COLS, height / ROWS.length);
        var left = x + (width - cell * COLS) / 2;
        var top = y + (height - cell * ROWS.length) / 2;
        // Small, the dots are filled out towards solid, as in the logo's
        // favicon, so the letters still read rather than shimmer: up to
        // twice their size at a point a cell, their own size from 4.
        var grow = 1 + Math.max(0, Math.min(1, (4 - cell) / 3));
        var brush = g.newBrush(g.BrushType.SOLID_COLOR, colour);
        g.newPath();
        for (var r = 0; r < ROWS.length; r++) {
            for (var c = 0; c < COLS; c++) {
                var level = parseInt(ROWS[r].charAt(c), 36);
                if (level > 0) {
                    var size = Math.max(0.5, cell * Math.min(1, grow * level / 35));
                    var cx = left + (c + 0.5) * cell;
                    var cy = top + (r + 0.5) * cell;
                    g.rectPath(cx - size / 2, cy - size / 2, size, size);
                }
            }
        }
        g.fillPath(brush);
    }

    // Adds the logo, width wide, to parent; onClick (optional) when it's
    // clicked. colour as for draw.
    function add(parent, width, colour, onClick) {
        var height = Math.round(width / ASPECT);
        var el = parent.add(onClick ? 'iconbutton' : 'group', undefined, undefined, onClick ? { style: 'toolbutton' } : undefined);
        el.preferredSize = [width, height];
        el.onDraw = function () {
            draw(this.graphics, 0, 0, this.size.width, this.size.height, colour);
        };
        if (onClick) {
            el.onClick = onClick;
        }
        return el;
    }

    return {
        draw: draw,
        add: add,
        ASPECT: ASPECT
    };
})();
