// Colours: After Effects' label colours, and turning a colour from Reaper
// or a CSV file into the nearest of them. A colour is [r, g, b], 0 to 255.
//
// Reaper's web interface sends a colour as a number, 0xaarrggbb: 0 for
// none, otherwise its red, green and blue (and a flag above them).

MM.colour = (function () {
    // After Effects' own label colours, 1 to 16 (0 is None), as it ships.
    // The panel reads the ones set in Preferences when it can.
    var LABELS = [
        null,
        [181, 56, 56], [228, 216, 76], [169, 203, 199], [229, 188, 201],
        [169, 169, 202], [231, 193, 158], [179, 199, 179], [103, 125, 224],
        [74, 164, 76], [142, 44, 154], [232, 146, 13], [127, 69, 42],
        [244, 109, 214], [61, 162, 165], [168, 150, 119], [30, 64, 30]
    ];

    // '#RRGGBB', 'RRGGBB' or '#RGB', or null.
    function fromHex(text) {
        var s = MM.util.trim(text).replace(/^#/, '');
        if (/^[0-9a-f]{3}$/i.test(s)) {
            s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
        }
        if (!/^[0-9a-f]{6}$/i.test(s)) {
            return null;
        }
        return [parseInt(s.substring(0, 2), 16), parseInt(s.substring(2, 4), 16), parseInt(s.substring(4, 6), 16)];
    }

    function toHex(rgb) {
        var s = '#';
        for (var i = 0; i < 3; i++) {
            s += MM.util.pad(Math.round(rgb[i]).toString(16), 2);
        }
        return s.toUpperCase();
    }

    // Reaper's number (as a number or text), or null when it has none.
    function fromReaper(value) {
        var n = parseInt(value, 10);
        if (isNaN(n) || n <= 0) {
            return null;
        }
        n = n % 0x1000000;
        return [Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256];
    }

    // A colour from a CSV file's colour column: a hex colour or Reaper's
    // number. Null when it's empty or can't be read.
    function parse(text) {
        var s = MM.util.trim(text);
        if (s === '' || s === '0') {
            return null;
        }
        if (/^\d+$/.test(s) && s.length > 6) {
            return fromReaper(s);
        }
        return fromHex(s);
    }

    // OKLab: lightness and two axes of colour, spaced as the eye sees, and
    // unlike CIE Lab it keeps a pure blue blue rather than bending it purple.
    function oklab(rgb) {
        function linear(c) {
            c = c / 255;
            return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        }
        function cbrt(t) {
            return t < 0 ? -Math.pow(-t, 1 / 3) : Math.pow(t, 1 / 3);
        }
        var r = linear(rgb[0]);
        var g = linear(rgb[1]);
        var b = linear(rgb[2]);
        var l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
        var m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
        var s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
        return [
            100 * (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s),
            100 * (1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s),
            100 * (0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
        ];
    }

    // How far apart two colours look, mostly by hue: the label colours are
    // muted, so a bright colour should still find the label of its hue
    // rather than a paler or darker one nearer in lightness or strength.
    function distance(a, b) {
        var A = oklab(a);
        var B = oklab(b);
        var ca = Math.sqrt(A[1] * A[1] + A[2] * A[2]);
        var cb = Math.sqrt(B[1] * B[1] + B[2] * B[2]);
        var dl = (A[0] - B[0]) * 0.5;
        var dc = ca - cb;
        var dab = (A[1] - B[1]) * (A[1] - B[1]) + (A[2] - B[2]) * (A[2] - B[2]);
        var dh = Math.max(0, dab - dc * dc);
        dc = dc * 0.7;
        return dl * dl + dc * dc + dh;
    }

    // The label (1 to 16) whose colour is nearest. labels: [null, [r,g,b]
    // x 16], the label colours set in Preferences, or the defaults.
    function nearestLabel(rgb, labels) {
        labels = labels || LABELS;
        var best = 0;
        var bestDistance = Infinity;
        for (var i = 1; i < labels.length; i++) {
            if (labels[i]) {
                var d = distance(rgb, labels[i]);
                if (d < bestDistance) {
                    bestDistance = d;
                    best = i;
                }
            }
        }
        return best;
    }

    // A binary value in After Effects' preferences file: hex pairs, with
    // printable bytes written as themselves in quotes (FFB5"88" is FF B5 38
    // 38). Returns the bytes as numbers.
    function prefBytes(text) {
        var out = [];
        var quoted = false;
        var s = MM.util.trim(text);
        for (var i = 0; i < s.length; i++) {
            var ch = s.charAt(i);
            if (ch === '"') {
                quoted = !quoted;
            } else if (quoted) {
                out.push(s.charCodeAt(i));
            } else if (/[0-9a-f]/i.test(ch) && i + 1 < s.length) {
                out.push(parseInt(s.substring(i, i + 2), 16));
                i++;
            }
        }
        return out;
    }

    // The label colours from After Effects' preferences file (Prefs-indep-
    // general.txt), as for nearestLabel, or null if they aren't in it.
    function fromPrefs(text) {
        var section = /\["Label Preference Color Section \d+"\]([\s\S]*?)(?:[\r\n]\[|$)/.exec(String(text));
        if (!section) {
            return null;
        }
        var labels = [null];
        var found = 0;
        var re = /"Label Color ID 2 # (\d+)" = ([^\r\n\t]*)/g;
        var m;
        while ((m = re.exec(section[1])) !== null) {
            var n = parseInt(m[1], 10);
            var b = prefBytes(m[2]);
            if (n >= 1 && n <= 16 && b.length === 4) {
                labels[n] = [b[1], b[2], b[3]];
                found++;
            }
        }
        if (found === 0) {
            return null;
        }
        for (var i = 1; i <= 16; i++) {
            labels[i] = labels[i] || LABELS[i];
        }
        return labels;
    }

    return {
        LABELS: LABELS,
        fromPrefs: fromPrefs,
        fromHex: fromHex,
        toHex: toHex,
        fromReaper: fromReaper,
        parse: parse,
        nearestLabel: nearestLabel
    };
})();
