import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './load.mjs';

const { colour } = loadCore();

test('reads hex colours', () => {
  assert.deepEqual(colour.fromHex('#FF8000'), [255, 128, 0]);
  assert.deepEqual(colour.fromHex('ff8000'), [255, 128, 0]);
  assert.deepEqual(colour.fromHex('#f80'), [255, 136, 0]);
  assert.equal(colour.fromHex('red'), null);
  assert.equal(colour.toHex([255, 128, 0]), '#FF8000');
});

test("reads Reaper's colours, 0xaarrggbb, 0 for none", () => {
  assert.deepEqual(colour.fromReaper('16576606'), [0xFC, 0xF0, 0x5E]);
  assert.deepEqual(colour.fromReaper(0x1FF0000), [255, 0, 0]);
  assert.equal(colour.fromReaper('0'), null);
  assert.equal(colour.fromReaper(''), null);
});

test('a CSV colour is hex or a Reaper number', () => {
  assert.deepEqual(colour.parse('#00FF00'), [0, 255, 0]);
  assert.deepEqual(colour.parse('33488896'), [0xFF, 0, 0]);
  assert.equal(colour.parse(''), null);
  assert.equal(colour.parse('0'), null);
});

test('finds the nearest label colour', () => {
  assert.equal(colour.nearestLabel([255, 0, 0]), 1); // Red
  assert.equal(colour.nearestLabel([255, 255, 0]), 2); // Yellow
  assert.equal(colour.nearestLabel([0, 0, 255]), 8); // Blue
  assert.equal(colour.nearestLabel([0, 200, 0]), 9); // Green
  assert.equal(colour.nearestLabel([255, 150, 0]), 11); // Orange
  assert.equal(colour.nearestLabel([0, 200, 200]), 14); // Cyan
  assert.equal(colour.nearestLabel([128, 0, 128]), 10); // Purple
  assert.equal(colour.nearestLabel([255, 0, 255]), 13); // Fuchsia
  assert.equal(colour.nearestLabel([255, 192, 203]), 4); // Pink
  assert.equal(colour.nearestLabel([139, 69, 19]), 12); // Brown
  assert.equal(colour.nearestLabel([0, 128, 255]), 8); // Blue
  // Colours from a Reaper project.
  assert.equal(colour.nearestLabel(colour.fromHex('#FFCF65')), 2); // Yellow
  assert.equal(colour.nearestLabel(colour.fromHex('#FFB394')), 6); // Peach
  assert.equal(colour.nearestLabel(colour.fromHex('#B696B3')), 5); // Lavender
  assert.equal(colour.nearestLabel(colour.fromHex('#7C88FF')), 8); // Blue
  assert.equal(colour.nearestLabel(colour.fromHex('#FF66FF')), 13); // Fuchsia
  // Its own label colours, as set in Preferences.
  const labels = [null, [0, 0, 255], [255, 0, 0]];
  assert.equal(colour.nearestLabel([250, 10, 10], labels), 2);
});

test("reads the label colours from After Effects' preferences file", () => {
  // As After Effects writes it: CR line ends, tabs, printable bytes quoted.
  const text = '["Item Window Settings"]\r\t"x" = 01\r["Label Preference Color Section 5"]\r' +
    '\t"Label Color ID 2 # 1" = FFB5"88"\r\t"Label Color ID 2 # 10" = FF8E","9A\r' +
    '\t"Label Color ID 2 # 14" = FF"="A2A5\r\t"Label Color ID 2 # 15" = FF"[[["\r\t"Label Color ID 2 # 2" = FF00FF00\r' +
    '["Label Preference Indices Section 5"]\r\t"Null Label Index" = "1"\r';
  const labels = colour.fromPrefs(text);
  assert.deepEqual(labels[1], [181, 56, 56]);
  assert.deepEqual(labels[10], [142, 44, 154]);
  assert.deepEqual(labels[14], [61, 162, 165]);
  assert.deepEqual(labels[2], [0, 255, 0]);
  assert.deepEqual(labels[15], [91, 91, 91]);
  assert.deepEqual(labels[3], colour.LABELS[3]);
  assert.equal(colour.fromPrefs('["Other"]\r'), null);
});
