import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './load.mjs';

const { list, markers } = loadCore();
const mk = (time, extra = {}) => markers.create({ time, comment: `m${time}`, ...extra });

test('lists every marker in time order, marking those in range', () => {
  const l = list.build([
    { name: 'A', markers: [mk(1), mk(5)] },
    { name: 'B', markers: [mk(3, { label: 2 })] },
  ], markers.range(2, 6), {});
  assert.deepEqual(l.rows.map((r) => [r.layer, r.time, r.moves, r.label]),
    [['A', 1, '', 0], ['B', 3, 'both', 2], ['A', 5, 'both', 0]]);
  assert.equal(l.total, 3);
  assert.equal(l.inRange, 2);
  assert.equal(list.summary(l), '3 markers, 2 in range');
});

test('with split markers, says which end moves', () => {
  const l = list.build([{ name: 'comp', markers: [mk(1, { duration: 2 }), mk(4, { duration: 4 }), mk(4.5, { duration: 1 })] }],
    markers.range(2, 6), { split: true });
  assert.deepEqual(l.rows.map((r) => r.moves), ['end', 'start', 'both']);
});

test('protected regions only count when included', () => {
  const src = [{ name: 'comp', markers: [mk(3, { protectedRegion: true })] }];
  assert.equal(list.build(src, markers.range(0, 10), {}).rows[0].moves, '');
  assert.equal(list.build(src, markers.range(0, 10), { includeProtected: true }).rows[0].moves, 'both');
});

test('summary', () => {
  assert.equal(list.summary({ total: 0, inRange: 0 }), 'No markers');
  assert.equal(list.summary({ total: 1, inRange: 1 }), '1 marker, all in range');
  assert.equal(list.summary({ total: 3, inRange: 1 }, 'on 2 layers'), '3 markers on 2 layers, 1 in range');
});

test('says what an import does to the markers already there', () => {
  const c = { where: 'the comp', total: 12, imported: 4 };
  assert.equal(list.importNote('imported', c), 'Replaces the 4 markers imported before on the comp.');
  assert.equal(list.importNote('all', c), 'Replaces all 12 markers on the comp.');
  assert.equal(list.importNote('keep', c), 'Imported as comp markers, alongside the 12 markers already there.');
  assert.equal(list.importNote('imported', { where: '2 layers', total: 1, imported: 0 }), 'Imported as markers on 2 layers, alongside the 1 marker already there.');
  assert.equal(list.importNote('all', { where: 'the comp', total: 0, imported: 0 }), 'Imported as comp markers.');
});

test('notes markers that fall after the comp ends', () => {
  const tail = ' after the end of the comp, not visible until the comp is extended.';
  assert.equal(list.lateNote([mk(1), mk(5)], 10), '');
  assert.equal(list.lateNote([mk(1), mk(10), mk(12)], 10), '2 fall' + tail);
  assert.equal(list.lateNote([mk(1), mk(12)], 10), '1 falls' + tail);
  assert.equal(list.lateNote([mk(30), mk(40), mk(50)], 10), 'All 3 fall' + tail);
  assert.equal(list.lateNote([mk(30), mk(40)], 10), 'Both fall' + tail);
  assert.equal(list.lateNote([mk(30)], 10), 'It falls' + tail);
});

test("brightens the markers a trigger plays from, whatever the range", () => {
  const r = markers.range(0, 1);
  const l = list.build([{ name: 'comp', markers: [mk(1, { comment: 'Chorus 1' }), mk(5, { comment: 'Verse' }), mk(9, { comment: 'Chorus 2' })] }],
    r, { trigger: { filter: 'Chorus' } });
  assert.deepEqual(l.rows.map((row) => row.moves), ['both', '', 'both']);
  assert.equal(list.summary(l), '3 markers, 2 named Chorus');
  // As the expression matches: case and all.
  const lower = list.build([{ name: 'comp', markers: [mk(1, { comment: 'Chorus' })] }], r, { trigger: { filter: 'chorus' } });
  assert.equal(lower.rows[0].moves, '');
  const all = list.build([{ name: 'comp', markers: [mk(1), mk(5)] }], r, { trigger: { filter: '' } });
  assert.equal(list.summary(all), '2 markers, all used by the trigger');
});
