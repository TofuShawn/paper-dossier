---
title: 'A grid is a promise'
titleCn: '网格是一种承诺'
description: 'Twelve columns, a 70.67px module, and an 8px baseline: what a layout grid gives you and where it pushes back.'
date: 2026-01-28
tags: ['design', 'typography', 'grids']
featured: true
code: 'GD-0092'
---

A grid works by cutting down the number of layout decisions on every page. Without
one, you end up eyeballing widths, margins, and offsets on every block. With one,
most pages reduce to two questions: which columns a block starts on, and how many
it spans.

## The module

The sheet is 1180px wide, with 56px outer margins, twelve columns, and 20px
gutters. The column width comes out awkward:

```
(1180 − 2×56 − 11×20) / 12 = 848 / 12 = 70.666…
```

An uneven module like 70.67px turns out to be handy in practice. Because you
cannot approximate it in your head, any element nudged off the tracks by even a
couple of pixels stands out immediately against the neighbouring columns.

### Baseline

Vertical spacing steps in multiples of 8px across gaps, padding, and margins:

<dl class="meta-rows">
  <div><dt>8</dt><dd>caption to rule</dd></div>
  <div><dt>16</dt><dd>paragraph to paragraph</dd></div>
  <div><dt>24</dt><dd>heading to body</dd></div>
  <div><dt>32</dt><dd>block to block</dd></div>
  <div><dt>56</dt><dd>section to section</dd></div>
</dl>

Body text sits at 13px with a 1.98 line-height, which works out to 25.74px and
misses the 8px step. The spec sheet says 24px, while the stylesheet uses 1.98
because the extra breathing room reads better on screen. Neighbouring blocks still
align on the 8px rhythm, which matters far more than forcing every line box to
divide cleanly by eight.

## What the grid refuses

A strict column system rules out a lot of ad-hoc tweaks. You cannot centre an
image while left-aligning its caption, stretch a figure to an arbitrary 60% width,
or slip an intermediate font size between 17px and 27px without breaking the visual
pattern.

> Every rule the grid enforces is a layout decision you stop having to re-litigate
> on the next page.

The downside shows up whenever a piece of content genuinely needs an exception.
A pull quote that wants three columns inside a five-column measure has to be
forced with custom overrides, and each override leaves a small patch in the CSS.
There are four such overrides in this stylesheet, and all four are easy to spot.

## The collapse

Below 900px the grid drops to a single column and overrides every span class with
`!important`. It looks blunt in source, yet at narrow widths multi-column tracks
just squeeze the line measure until reading becomes a chore.

```css
@media (max-width: 900px) {
  .g { grid-template-columns: 1fr; }
  .g > * { grid-column: 1 / -1 !important; }
}
```

One CSS detail that is easy to miss: grid children need `min-width: 0`. Without
it, an unbroken string such as a long URL, serial code, or base64 block refuses
to wrap, stretches its `1fr` track, and pushes the whole page into horizontal
scroll. Everything looks fine until the first post with a long token.

## On the promise

Consistent structure lets a reader recognize what a block is before reading a
word of it. Index rows always share the same alignment, the folio stays in the
bottom-right corner, and the running head keeps its number, title, and English
gloss in the same slots.

Sticking to those rules takes discipline when a new page tempts you to improvise.
The payoff is quiet: returning readers never have to re-learn how the page is
put together.
