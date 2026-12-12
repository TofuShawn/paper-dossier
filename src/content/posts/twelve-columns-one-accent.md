---
title: 'Twelve columns, one accent'
titleCn: '十二栏，一个强调色'
description: 'A single saturated accent colour only stays legible as a signal when most of the page leaves it alone.'
date: 2025-11-20
tags: ['design', 'colour', 'typography', 'grids', 'print', 'archives']
code: 'CL-0018'
---

The entire palette rests on three values: warm grey paper, near-black ink, and
one vermilion accent. Every other shade on the page is derived from those three
through opacity instead of hand-picked hex codes.

## The accent budget

When an accent colour gets used for decoration, it spreads across the layout as
content grows and stops drawing the eye. Keeping it to roughly three percent of
the visible viewport forces every red mark to justify itself.

<dl class="meta-rows">
  <div><dt>Section numbers</dt><dd>yes, they mark navigation</dd></div>
  <div><dt>Figure tags</dt><dd>yes, they tie captions to plates</dd></div>
  <div><dt>Links</dt><dd>underline at rest, accent on hover</dd></div>
  <div><dt>Headings</dt><dd>no, weight and size already separate them</dd></div>
  <div><dt>Body text</dt><dd>never</dd></div>
</dl>

Used that sparingly, any spot of vermilion immediately pulls focus without
needing a heavier border or a drop shadow.

### Deriving the tints

Hairlines and soft fills come from the ink and accent tokens at low alpha:

```css
--rule:      rgba(21, 21, 19, 0.20);
--rule-soft: rgba(21, 21, 19, 0.10);
--accent-soft: rgba(233, 82, 28, 0.14);
```

Because the rules share the exact hue of the body ink, they sit quietly beside the
text, and re-theming only requires changing two base colours instead of half a
dozen greys.

## Contrast

Vermilion `#e9521c` over paper `#f6f3eb` measures 3.4:1. That passes for large
display elements, rules, and short labels, while falling short for long passages
of small text. Body copy stays in near-black ink at 15.8:1 so reading remains
effortless.

> An accent bright enough to stand out at a glance rarely has enough contrast for
> body paragraphs.

## One more constraint

The colour bar in the cover's metadata block prints five swatches, four of which
never appear anywhere else in the palette: process cyan, magenta, yellow, and
black. Those four belong to the press-proof motif as a printer's control strip,
kept strictly inside that one widget so the rest of the layout stays monochrome
plus vermilion.
