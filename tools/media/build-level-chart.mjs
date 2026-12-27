// Rebuilds the Safe Routes level-time chart from the extracted series, without Plotly.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const series = JSON.parse(readFileSync(path.join(here, 'level-times.json'), 'utf8'));
const levels = [1, 2, 3, 4].map((level) => ({
    level,
    before: series.find((item) => item.name === `PreVideoTimeOnLevel_${level}`).y,
    after: series.find((item) => item.name === `AfterVideoTimeOnLevel_${level}`).y
}));

const destination = path.resolve(
    here, '..', '..', 'src', 'PersonalPortfolio.Blazor', 'wwwroot', 'graphs',
    'Graph_Time_On_Each_Level_Pre_and_After_Video.html');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Time Per Level</title>
<!-- Only meant to be embedded in a project page, not found on its own. -->
<meta name="robots" content="noindex"/>
<style>
  :root { color-scheme: light dark; --bg: #fafafa; --ink: #1c1c1c; --muted: #5f6368; --grid: #e0e0e0; --before: #2e7d32; --after: #1565c0; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #1e1e1e; --ink: #f3f3f3; --muted: #b0b0b0; --grid: #333; --before: #81c784; --after: #64b5f6; }
  }
  html, body { margin: 0; background: var(--bg); color: var(--ink); font: 14px/1.4 "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  main { padding: 16px 12px 20px; }
  h1 { font-size: 16px; font-weight: 650; margin: 0 0 4px; }
  p { margin: 0 0 12px; color: var(--muted); font-size: 13px; }
  .legend { display: flex; gap: 16px; margin: 0 0 8px; font-size: 13px; }
  .swatch { display: inline-block; width: 12px; height: 12px; border-radius: 2px; margin-right: 6px; vertical-align: -1px; }
  svg { width: 100%; height: auto; display: block; }
  .grid { stroke: var(--grid); stroke-width: 1; }
  .label { fill: var(--muted); font-size: 12px; }
  .hit { cursor: pointer; }
  #tip { position: fixed; z-index: 2; pointer-events: none; display: none; background: var(--bg); color: var(--ink); border: 1px solid var(--grid); border-radius: 8px; padding: 8px 10px; font-size: 12px; box-shadow: 0 4px 16px rgba(0,0,0,.12); }
</style>
</head>
<body>
<main>
  <h1>Time Per Level</h1>
  <p>Seconds spent by 26 students at Feaster Charter School, before and after the educational video. A wider shape means more students clustered at that time.</p>
  <div class="legend"><span><i class="swatch" style="background:var(--before)"></i>Before video</span><span><i class="swatch" style="background:var(--after)"></i>After video</span></div>
  <svg id="chart" viewBox="0 0 720 420" role="img" aria-label="Violin charts of time on four levels before and after the video"></svg>
</main>
<div id="tip"></div>
<script>
const levels = ${JSON.stringify(levels)};
const svg = document.getElementById('chart');
const tip = document.getElementById('tip');
const ns = 'http://www.w3.org/2000/svg';
const pad = { l: 44, r: 12, t: 12, b: 36 };
const width = 720, height = 420;
const plotW = width - pad.l - pad.r;
const plotH = height - pad.t - pad.b;
const maxY = Math.max(...levels.flatMap(l => [...l.before, ...l.after]));

function kde(values) {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / n) || 1;
  const bandwidth = 1.06 * sd * n ** -0.2;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const steps = 48;
  const ys = [];
  const ds = [];
  for (let i = 0; i < steps; i++) {
    const y = min + (max - min) * (i / (steps - 1));
    let density = 0;
    for (const value of values) {
      const z = (y - value) / bandwidth;
      density += Math.exp(-0.5 * z * z);
    }
    ys.push(y);
    ds.push(density / (n * bandwidth * Math.sqrt(2 * Math.PI)));
  }
  return { ys, ds, median: quantile(values, 0.5), q1: quantile(values, 0.25), q3: quantile(values, 0.75), min, max, mean };
}

function quantile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const lo = Math.floor(index);
  const hi = Math.ceil(index);
  if (lo === hi) return sorted[lo];
  return sorted[lo] * (hi - index) + sorted[hi] * (index - lo);
}

function el(name, attrs) {
  const node = document.createElementNS(ns, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  svg.appendChild(node);
  return node;
}

function yPos(value) { return pad.t + plotH - (value / maxY) * plotH; }

for (let tick = 0; tick <= 4; tick++) {
  const value = (maxY / 4) * tick;
  const y = yPos(value);
  el('line', { class: 'grid', x1: pad.l, x2: width - pad.r, y1: y, y2: y });
  const text = el('text', { class: 'label', x: pad.l - 8, y: y + 4, 'text-anchor': 'end' });
  text.textContent = Math.round(value) + 's';
}

const groupW = plotW / levels.length;
levels.forEach((level, index) => {
  const center = pad.l + groupW * index + groupW / 2;
  const before = kde(level.before);
  const after = kde(level.after);
  drawViolin(before, center - 28, 'var(--before)', 'Before video', level.level);
  drawViolin(after, center + 28, 'var(--after)', 'After video', level.level);
  const label = el('text', { class: 'label', x: center, y: height - 12, 'text-anchor': 'middle' });
  label.textContent = 'Level ' + level.level;
});

function drawViolin(stats, center, color, title, level) {
  const peak = Math.max(...stats.ds) || 1;
  const half = 22;
  const top = stats.ys.map((y, i) => [center + (stats.ds[i] / peak) * half, yPos(y)]);
  const bottom = [...top].reverse().map(([x, y]) => [center - (x - center), y]);
  const points = [...top, ...bottom].map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
  const shape = el('polygon', { points, fill: color, 'fill-opacity': '0.78', stroke: color, 'stroke-width': '1' });
  const medianY = yPos(stats.median);
  el('line', { x1: center - 10, x2: center + 10, y1: medianY, y2: medianY, stroke: 'var(--bg)', 'stroke-width': '2' });
  const hit = el('rect', { class: 'hit', x: center - half, y: pad.t, width: half * 2, height: plotH, fill: 'transparent' });
  const show = (event) => {
    tip.style.display = 'block';
    tip.innerHTML = '<b>' + title + ', level ' + level + '</b><br>' +
      'Median ' + stats.median.toFixed(1) + 's<br>' +
      'Mean ' + stats.mean.toFixed(1) + 's<br>' +
      'Middle half ' + stats.q1.toFixed(1) + '–' + stats.q3.toFixed(1) + 's<br>' +
      'Range ' + stats.min.toFixed(1) + '–' + stats.max.toFixed(1) + 's';
    tip.style.left = Math.min(event.clientX + 12, window.innerWidth - 180) + 'px';
    tip.style.top = Math.min(event.clientY + 12, window.innerHeight - 110) + 'px';
  };
  hit.addEventListener('pointermove', show);
  hit.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
  shape.addEventListener('pointermove', show);
}
</script>
</body>
</html>
`;

writeFileSync(destination, html);
console.log(`wrote ${destination} (${html.length} bytes)`);
