// The marker list: every marker on the layers (or comp) in use, in time
// order, each saying whether the next action would move it, and which end.

MM.list = (function () {
    // sources: [{ name, markers }] (name 'comp' for the comp's own).
    // r and opts as for MM.markers.hit, or with opts.trigger ({ filter }),
    // the markers a trigger plays from: those whose name contains filter
    // (all of them for ''), as MM.trigger's expression matches them,
    // whatever the range. Returns
    // { rows: [{ source, index, time, duration, comment, label, layer,
    //            protectedRegion, moves }], total, inRange },
    // moves being '' (it stays), 'both' (all of it), 'start' or 'end'
    // (only that end of it, with split markers).
    function build(sources, r, opts) {
        opts = opts || {};
        var rows = [];
        var inRange = 0;
        for (var s = 0; s < sources.length; s++) {
            var markers = sources[s].markers;
            for (var i = 0; i < markers.length; i++) {
                var m = markers[i];
                var moves = '';
                if (opts.trigger) {
                    var f = opts.trigger.filter || '';
                    if (f === '' || String(m.comment).indexOf(f) !== -1) {
                        inRange++;
                        moves = 'both';
                    }
                    rows.push(row(s, i, m, moves));
                    continue;
                }
                var h = MM.markers.hit(m, r, opts);
                if (h.any) {
                    inRange++;
                    if (opts.split && m.duration > 0 && h.start !== h.end) {
                        moves = h.start ? 'start' : 'end';
                    } else {
                        moves = 'both';
                    }
                }
                rows.push(row(s, i, m, moves));
            }
        }
        function row(s, i, m, moves) {
            return {
                source: s,
                index: i,
                time: m.time,
                duration: m.duration,
                comment: m.comment,
                label: m.label || 0,
                layer: sources[s].name,
                protectedRegion: !!m.protectedRegion,
                moves: moves
            };
        }
        rows = MM.util.sortBy(rows, function (each) { return each.time; });
        return { rows: rows, total: rows.length, inRange: inRange,
            filter: opts.trigger ? opts.trigger.filter || '' : null };
    }

    // A short line about what's listed: '12 markers, 5 in range', or with
    // where, '12 markers on 2 layers, 5 in range'. For a trigger's,
    // '12 markers, 3 named Chorus'.
    function summary(list, where) {
        if (list.total === 0) {
            return 'No markers';
        }
        var used;
        if (list.filter === null || list.filter === undefined) {
            used = list.inRange === list.total ? ', all in range' : ', ' + list.inRange + ' in range';
        } else if (list.filter === '') {
            used = ', all used by the trigger';
        } else {
            used = ', ' + (list.inRange === list.total ? 'all' : list.inRange) + ' named ' + list.filter;
        }
        return list.total + (list.total === 1 ? ' marker' : ' markers') + (where ? ' ' + where : '') + used;
    }

    // What an import does to the markers already there, for its preview.
    // existing: 'imported', 'keep' or 'all'; counts: { where, total,
    // imported } (where: 'the comp' or '2 layers').
    function importNote(existing, counts) {
        function n(k) {
            return k + (k === 1 ? ' marker' : ' markers');
        }
        if (existing === 'all' && counts.total > 0) {
            return 'Replaces all ' + n(counts.total) + ' on ' + counts.where + '.';
        }
        if (existing === 'imported' && counts.imported > 0) {
            return 'Replaces the ' + n(counts.imported) + ' imported before on ' + counts.where + '.';
        }
        var as = counts.where === 'the comp' ? 'Imported as comp markers' : 'Imported as markers on ' + counts.where;
        if (counts.total > 0) {
            return as + ', alongside the ' + n(counts.total) + ' already there.';
        }
        return as + '.';
    }

    // A note for an import's preview when markers fall after the comp ends,
    // where they're out of sight on its timeline: '' when none do.
    function lateNote(markers, duration) {
        var late = 0;
        for (var i = 0; i < markers.length; i++) {
            if (markers[i].time >= duration) {
                late++;
            }
        }
        if (late === 0) {
            return '';
        }
        var who = late < markers.length ? late + (late === 1 ? ' falls' : ' fall')
            : late === 1 ? 'It falls' : late === 2 ? 'Both fall' : 'All ' + late + ' fall';
        return who + ' after the end of the comp, not visible until the comp is extended.';
    }

    return {
        build: build,
        lateNote: lateNote,
        summary: summary,
        importNote: importNote
    };
})();
