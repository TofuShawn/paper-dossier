---
title: 'Halftone, from scratch'
titleCn: '网点'
description: 'A halftone screen is just dots of varying radius on a fixed grid. Building one on canvas takes about forty lines of JavaScript.'
date: 2025-12-09
tags: ['design', 'canvas', 'print']
code: 'HT-0031'
---

A halftone screen turns a continuous gradient into binary ink marks. Each cell
holds a single dot whose radius matches the local darkness; from normal reading
distance, the eye blends those dots back into smooth grey tones.

## The formula

Given a cell size `c` and a sampled density `d` between 0 and 1, the dot radius
follows a simple curve:

```
r = min(c × 0.63, √d × c × 0.63)
```

Taking the square root is essential because dot *area* grows with `r²`. If you map
density directly to radius, a 50% grey only covers 25% of the cell with ink, and
the midtones wash out.

```js
for (let ry = 0; ry < rows; ry++) {
  for (let cx = 0; cx < cols; cx++) {
    const d = sample(cx * cell, ry * cell);
    if (d <= 0.03) continue;          // pure paper: draw nothing
    const r = Math.min(cell * 0.63, Math.sqrt(d) * cell * 0.63);
    ctx.beginPath();
    ctx.arc(cx * cell + cell / 2, ry * cell + cell / 2, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
```

## Moiré, and the jitter that kills it

Laying a rigid dot grid over a smooth procedural pattern produces distracting
interference bands. Shifting each dot by a small deterministic offset breaks up
those moiré rings:

```js
const jx = (hash(cx * 1.7 + ry * 2.3) - 0.5) * 0.32 * cell;
const jy = (hash(cx * 2.9 + ry * 4.1) - 0.5) * 0.32 * cell;
```

An offset of ±0.16 of a cell hits the sweet spot. Smaller jitter leaves the
banding visible; larger jitter dissolves the grid into random grain.

### The accent dots

Roughly six cells in every thousand swap black ink for the accent colour:

```js
const isAccent = hash(cx * 3.1 + ry * 5.7) > 0.994;
```

At that low frequency they resemble a tiny registration drift on a two-plate
press, where a spot colour peeks out by a fraction of a millimetre. That slight
imperfection keeps the canvas from looking sterile.

## Developing

Revealing the plate row by row over ~780ms with an ease-out curve gives it the
feel of a print emerging in a tray, whereas dumping all rows in a single frame
just pops an image onto the page.

```js
const frame = (now) => {
  const p = clamp01((now - start) / 780);
  drawRows(Math.ceil(outCubic(p) * totalRows));
  if (p < 1) requestAnimationFrame(frame);
};
```

Two practical limits came up while tuning it:

- **Cap `devicePixelRatio` at 2.** On a large plate, a 4× backing store turns into
  millions of `arc()` calls and drops frames.
- **Render once, then stop.** Re-rasterising on every resize event makes the
  screen shimmer and burns CPU. Mark the element as drawn and leave it alone.

> A halftone screen relies on a trick the eye falls for every time: coarse dots
> spaced tightly enough to read as tone.
