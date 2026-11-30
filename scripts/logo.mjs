// Turns Generative Noise's small logo (an SVG of squircle dots on a grid,
// from gn-logo-2026's exports/<version>/small/) into the rows of text that
// src/ae/logo.jsx draws it from: a character a cell, '0' for none and
// 1 to z (base 36) for the dot's size. Run it when the logo changes:
//   node scripts/logo.mjs path/to/GN_Logo_<version>_small_white_transparent.svg
import { readFileSync } from 'node:fs';

const svg = readFileSync(process.argv[2], 'utf8');
const re = /<path d="M([\d.]+) ([\d.]+)L[\d.]+ [\d.]+C[\d.]+ [\d.]+ [\d.]+ [\d.]+ ([\d.]+) [\d.]+/g;
const dots = [];
for (let m; (m = re.exec(svg));) {
  dots.push({ x: +m[3], y: +m[2], r: +m[1] - +m[3] });
}
const xs = [...new Set(dots.map((d) => d.x))].sort((a, b) => a - b);
const ys = [...new Set(dots.map((d) => d.y))].sort((a, b) => a - b);
const cell = xs[1] - xs[0];
const cols = Math.round((xs[xs.length - 1] - xs[0]) / cell) + 1;
const rows = Math.round((ys[ys.length - 1] - ys[0]) / cell) + 1;
const grid = Array.from({ length: rows }, () => Array(cols).fill('0'));
for (const d of dots) {
  const level = Math.max(1, Math.min(35, Math.round((2 * d.r / cell) * 35)));
  grid[Math.round((d.y - ys[0]) / cell)][Math.round((d.x - xs[0]) / cell)] = level.toString(36);
}
console.log(grid.map((r) => `        '${r.join('')}'`).join(',\n'));
