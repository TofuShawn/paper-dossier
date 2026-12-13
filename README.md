# Paper Dossier: a multi-skin blog template

**Live preview:** [dossier.tofuweb.win](https://dossier.tofuweb.win) — try individual skins directly:
[Press](https://dossier.tofuweb.win/?skin=press) ·
[Lone Trail](https://dossier.tofuweb.win/?skin=lone-trail) ·
[Terminal](https://dossier.tofuweb.win/?skin=terminal) ·
[Paper](https://dossier.tofuweb.win/?skin=paper) ·
[Static](https://dossier.tofuweb.win/?skin=static) ·
[Graphic](https://dossier.tofuweb.win/?skin=graphic)

A blog template built on the idea that a website can behave like a printed
object: numbered spreads, crop marks, a registration target, a fold line, a
colophon. Six skins ship, and they are far apart on purpose.

- **Press**. A press proof, still on the bed. A sheet pulled for approval, not a
  finished book: crop marks at the corners, a CMYK colour bar and registration
  target, a fold line, binding holes, tape, a stamp, redacted lines, halftone
  plates, a coordinate HUD. The palette, type ramp and motion are a faithful
  port of
  [`Rad-Weed/rhine-lab-motion`](https://github.com/Rad-Weed/rhine-lab-motion)
  (MIT). The name says what the page *is*; the attribution says where the
  vocabulary came from.
- **Lone Trail**. A control room printed on paper. Ruled 12-column grid with no
  gutters, CRT scanlines (toneable, and switchable off with `S`), an 11s scan
  beam, a live ticker, a punch card you can type into, a morse readout, De Stijl
  bars. Every page opens under a solid ink running head; `/tags/` is a ruled
  register instead of a cloud.
- **Terminal**. Acid layout, Endfield ink. A `#FCFBF7` sheet on an `#EFEEE8`
  desk with 56px margins and 1.8 leading, then the structural aggression of acid
  design rebuilt out of a single colour: the cover title is printed twice and the
  second plate is out of register, a step wedge runs under the lockup, the index
  numeral is a solid `#989200` slab. Saira at 800 with a 125% width axis, cut
  corners on anything pressable. Acid's palette is refused here. This skin has
  one ink, Endfield yellow, used as a measured value ladder.
- **Paper**. A printed ledger, set in type. Serif throughout (Iowan Old Style /
  Palatino / Source Han Serif), cream stock `#E6E1D6`, paper `#FBF9F4`, ink
  `#1C1A17`, one navy `#1B3F7A` for anything the reader should land on. Hairline
  rules, drop capitals, marginalia, page numbers; no ticker, no panels.
- **Static**. A controlled document: `--bg #EEF0F2` page, white sheet, ink
  `#14181B`, one grey-blue hairline `#B9C4CC`, accent `#24445C` reserved for the
  revision field and current clause. Numbered clauses in a fixed left gutter
  (CSS counters, 1 / 1.1), a control table in place of a printed lockup, ruled
  figure fields, footnotes filed at the foot of the sheet. No `Chrome.astro`, no
  `client.ts`, no script at all: no ceremony, no ticker, no rail, no canvas
  plates. It exists to prove the template degrades. With the script layer gone
  the cover must still scroll, which is why `body.locked { overflow: auto }`
  matters (the layout locks the body for a ceremony this skin never opens), and
  every reveal has to be visible without help.
- **Graphic**. Graphic Realism: physical photography (an overcast brutalist
  relay station and a NASA VAB spacecraft cleanroom) colliding directly with
  flat, razor-sharp 2D Swiss/industrial graphic blocks in matte obsidian
  `#0A0A0B`, matte ceramic `#EFEFE9`, and surgical acid lime `#C6FF00`. Transparent
  canvases stamp vector target brackets, optical reticles, and ruler ticks directly
  onto the photographs.

These are not colourways of one another. Each sets its own type stack, its own
page structure and its own way of identifying a page (a plate number, a page
folio, a clause number). Shipping six is the test: a skin system you have only
ever exercised with one skin is a skin system you have not tested.

```
src/
  skins/
    contract.ts        the token list and feature flags every skin must satisfy
    registry.ts        filesystem discovery; throws on a broken skin
    press/             skin 1 (meta, tokens, chrome, behaviour)
    lone-trail/        skin 2
    terminal/          skin 3, acid layout, one ink, on paper
    paper/             skin 4, a printed ledger, set in type
    static/            skin 5, a controlled document; no chrome, no client
    graphic/           skin 6, graphic realism: real photography × 2D vector overlays
    _template/         copy-me starter; ignored by the registry
    .generated/        build output of scripts/scope-skins.mjs, do not edit
  lib/motion.ts        shared easing, scramble, odometer, reveal, DPR
  styles/base.css      structure only: no colours, no fonts, no literals
  layouts/BaseLayout   picks the skin, boots it before first paint
  pages/               cover, index, article, tags, colophon, 404, rss, sitemap
  content/posts/       Markdown
docker/
  nginx.conf           routing, caching, compression, 404
  security-headers.conf  the add_header set every location must include
Dockerfile             two-stage: node build → nginx serve
.github/
  workflows/verify.yml lint → format → contract → build → container
  dependabot.yml       npm, Actions and base images
```

## Quick start

```bash
git clone https://github.com/TofuShawn/paper-dossier
cd paper-dossier
npm install
npm run dev        # http://localhost:4321/
```

Then:

1. `src/content/posts/`: delete the five sample posts, write your own. `npm run
   new` scaffolds the frontmatter; [WRITING.md](WRITING.md) explains the rest.
2. `src/lib/site.ts`: title, subtitle, author, navigation, colophon.
3. `astro.config.mjs`: set `site` to your production origin.
4. `public/robots.txt`: point the sitemap line at the same origin.
5. `src/skins/`: pick a default, or write a third ([SKINS.md](SKINS.md)).

## Requirements

Node ≥ 22.23.4 (Astro 7 needs it), or Docker. No other services, no database,
no accounts.

```bash
npm install
npm run build     # scopes skins, then builds → dist/
npm run check     # skin contract + colour containment
npm run verify    # checks a clean dist/ (routes, furniture, metadata)
```

### Serving it

```bash
docker compose up --build     # http://localhost:4322  ← the intended path
npm run verify:docker         # asserts what the *server* actually returns
```

Two-stage image: `node:26-alpine` builds, `nginx:alpine` serves. 94MB, read-only
container, gzip on, immutable caching for `/_astro/*`, prerendered 404, relative
redirects.

`npm run verify` proves the HTML is right; it cannot prove the server is.
`npm run verify:docker` talks to the running container over HTTP and checks the
things a build cannot: redirect `Location` headers, the security headers on
every response type, `Cache-Control` on assets vs HTML, gzip, and that the 404
page is a real 404. Details and the three nginx traps worth knowing live in
[docker/README.md](docker/README.md).

Without Docker, `node scripts/serve.mjs` after a build serves `dist/` on :4399
for local viewing only.

> **Dev server.** `npm run dev` runs on `http://localhost:4321/` with hot reload;
> a new `.md` file appears in `/posts/` within seconds. Bad frontmatter makes the
> dev server return a 500, and it recovers as soon as the file is fixed. No
> restart. The template does not *depend* on the dev server (everything it ships
> is prerendered), so if `astro dev` will not start in your environment (it has
> been seen to fail with `require is not defined` or `spawn EPERM` under some
> sandboxed hosts), `astro build` plus a static server is a complete workflow.

### Measuring a design change

`npm run verify` checks what a build can check without a browser. It cannot tell
you whether a rule is cutting a descender, whether the scanline layer costs
contrast, or where the cover's content stops. Those need a layout engine.

`scripts/` carries 37 small browser harnesses for that work. Each answers one
question, and each prints numbers instead of a verdict:

```bash
npm run build                        # they measure the built site
node scripts/probe.mjs               # list them
node scripts/probe.mjs fidelity      # resolved tokens, grid, type ramp
node scripts/probe.mjs sweep         # every page x skin x width, one row each
node scripts/probe.mjs overlap --page home
```

They load the site into a same-origin `<iframe>` and read `contentDocument`, so
the runner serves them from `dist/`. A probe served from `scripts/` is a
different origin, and every measurement comes back empty with no error. Full
catalogue, the conventions for writing one, and when to delete one:
[docs/PROBES.md](docs/PROBES.md).

## Checks, and what each one defends

Five gates, in the order they fail. The first three run in a second and need
nothing but Node; the last two need Docker.

```bash
npm run lint          # eslint .            defects, not style
npm run format:check  # prettier --check .  layout, so review can be about code
npm run check         # the skin contract   tokens, colour containment
npm run verify        # build + 7 routes    every route, with its furniture
npm run verify:docker # the running image   headers, redirects, caching
```

| Command | Catches | Runs on |
| --- | --- | --- |
| `lint` | A floating promise in a build script (passes `build`, fails silently later), a variable that is never used, an unreachable branch | every push |
| `format:check` | Nothing functional. It exists so that formatting is never a review comment. | every push |
| `check` | A skin that forgot a `REQUIRED_TOKENS` entry, or a colour literal outside `src/skins/` | every push |
| `verify` | A route that stopped being generated, a skin that lost its advertised furniture, a feed that no longer matches the content | every push |
| `verify:docker` | A `Location` header that drops the port, a missing security header, HTML cached immutably | every push |

### Where the dividing lines are

- **ESLint and Prettier do not overlap.** No stylistic rule is enabled in
  `eslint.config.mjs`, so there is no conflict to resolve and no
  `eslint-config-prettier` to maintain. Prettier decides how code looks; ESLint
  decides whether it is wrong.
- **`.css` and `*.md` are not formatted.** `.prettierignore` explains why: the
  skin stylesheets are hand-set typography written one declaration per line, and
  Prettier would turn one rule into four lines, producing a few thousand lines of
  diff that change no rendered pixel. Markdown is reformatted into whole-table
  diffs for a one-word edit.
- **The probes are not in CI.** They measure geometry, and a probe "failing"
  means a design moved, which is a decision and not a defect. See
  [docs/PROBES.md](docs/PROBES.md).
- **`Chrome.astro`'s canvas scene keeps `var`.** It is 250 lines of ES5 drawing
  code whose output is pixels. Rewriting it to `let` with no test that can assert
  the picture is unchanged is how a colour shifts silently. The exemption is
  scoped to that one file in `eslint.config.mjs`.

The settings that look arbitrary and are not (`trailingComma: "es5"`, the
ignored file types, the scoped `no-var` exemption) are explained in
[docs/TOOLING.md](docs/TOOLING.md). Read it before changing any of them.

### Keeping dependencies current

`.github/dependabot.yml` runs three ecosystems:

| Ecosystem | Cadence | Grouping |
| --- | --- | --- |
| npm, tooling | weekly | one PR per minor/patch batch |
| npm, `astro`, `@astrojs/*`, `zod` | weekly | one PR per package, because these decide what HTML ships |
| GitHub Actions | monthly | one PR |
| Docker base images | monthly | one PR |

Major versions stay out of the npm groups, so an Astro major arrives as its own
reviewable PR instead of inside a three-package bump. Every one of these PRs is
gated by the same five commands above.

## Template and content are two layers

This repository is the **template**. It is published as a library, so it ships
with demo content rather than anyone's real archive. Keep that separation
straight when changing things:

| Layer | Files | Who owns it |
| --- | --- | --- |
| Template | `src/skins/`, `src/styles/`, `src/layouts/`, `src/components/`, `src/pages/`, `src/lib/posts.ts`, `scripts/` | This repo. Changes are library changes and should stay generic. |
| Content | `src/content/posts/*.md`, `src/lib/site.ts`, `public/` | Whoever deploys it. Changes are personal and never upstreamed. |

What that means in practice:

- **The five sample posts are demonstration material.** They are about the
  template's own subject (layout, print, typography, archive-keeping), chosen so
  the site is legible with no personal history attached. Delete them and drop
  your own in. Nothing in the layout depends on them existing.
- **`src/lib/site.ts` is the seam.** Title, subtitle, author, URL, navigation,
  and colophon all live there. Nothing else in the template hardcodes a name.
- **Do not make the template more opinionated to fit one blog.** If a change
  only makes sense for one person's archive, it belongs in their content layer,
  not in a component.
- **The demo voice is not the house style.** [WRITING.md](WRITING.md) documents
  it as an example of one coherent editorial stance, and says explicitly that
  keep-the-structure, discard-the-voice is the expected path.

If you are deploying this for yourself, the intended first moves are: replace
`src/content/posts/`, edit `src/lib/site.ts`, set `site` in `astro.config.mjs`,
and update `public/robots.txt`.

## Writing a post

```bash
npm run dev                                    # http://localhost:4321/, edits appear live
npm run new -- --title "On paper"              # or just `npm run new` to be prompted
```

[WRITING.md](WRITING.md) is the specification: the two post shapes, the
frontmatter fields, the tag vocabulary, the code-prefix convention, and the
voice. Read it once; it is shorter than the number of decisions it settles.

`npm run new` writes `src/content/posts/<slug>.md` with the frontmatter and a
skeleton body. It warns about the things the layout cares about (an unquoted
title, a tag that is not in the vocabulary, a title long enough to wrap badly)
and refuses a title with no Latin characters unless you pass `--slug`, because
`論紙張` would percent-encode into an unreadable URL.

Frontmatter is validated with Zod at build time, so a typo fails the build with
the field name instead of rendering `undefined`:

```yaml
---
title: On keeping an archive
titleCn: 论保存一份档案        # optional, shown as a subtitle
description: One line for the index and the RSS feed.
date: 2026-02-14
updated: 2026-02-20           # optional
tags: [archives, writing]
featured: true                # optional, pins it on the cover
draft: false                  # optional, true hides it from every list
code: OA-0417                 # optional, else derived from the slug
---
```

Reading time and word count are computed from the body, counting Latin runs as
words and each CJK character as one word.

## Configuration

Everything site-specific is in `src/lib/site.ts`: title, subtitle, description,
author, canonical URL, locale, navigation, and the colophon text. Change
`site` in `astro.config.mjs` to match it, because RSS and canonical URLs read it.

## What ships

| Route | Page |
| --- | --- |
| `/` | Cover: masthead, title, metadata rows, barcode, index card |
| `/posts/` | Index, grouped by year |
| `/posts/<slug>/` | Article: running head, TOC, halftone plate, prev/next |
| `/tags/` | Flat tag list with counts |
| `/tags/<tag>/` | Entries carrying one tag |
| `/about/` | Colophon |
| `/404.html` | Not found |
| `/rss.xml` | Feed |
| `/sitemap.xml` | Sitemap |

## Skins

Five ship: `press` (default), `lone-trail`, `terminal`, `paper` and `static`. See
[SKINS.md](SKINS.md) to add a sixth, and [DESIGN.md](DESIGN.md) for the editorial
system every one of them is built on.

Skins are selectable at runtime with `?skin=<id>`, and the choice persists in
`localStorage`. Switching is an attribute change on `<html>`: the CSS is already
in the page and scoped by `[data-skin]`, so there is no reload and no flash.

Adding a skin means copying one folder. Two things make that work:

- `scripts/scope-skins.mjs` runs before every build and rewrites each skin's
  rules to `:root[data-skin='<id>'] …` before concatenating them into one bundle.
  You write plain CSS; the build guarantees it cannot leak.
- Pages emit the **union** of all skins' furniture, because the skin is not known
  at build time. Each skin's CSS hides what it does not want. See "feature flags
  are a superset" in SKINS.md before you turn a flag on.

## Accessibility notes

- Body text measures 5.09:1 (Press) and 12.84:1 (Lone Trail) against the sheet;
  ink is 16.49:1 and 17.05:1. Accent-coloured *text* uses `--accent-text`, a
  darkened variant that clears 4.5:1 in both skins. The raw accent appears only on
  rules, dots and fills, where the 3:1 graphic threshold applies.
- Paper is no longer the light twin of Terminal: it is a printed ledger in serif,
  so its contrast story is a book's. Ink `#1C1A17` is 16.50:1 on paper
  `#FBF9F4`, body `#3A352E` is 11.55:1, the navy `#1B3F7A` used for text is
  `#17356A` (11.38:1), and captions `#6C6459` are 5.54:1.
- Static is a controlled document: ink `#14181B` is 17.85:1 on white, body
  `#303840` is 11.90:1, field labels `#5D6A73` are 5.56:1, and the single
  hairline `#B9C4CC` is 1.78:1. That hairline is a separator, never a control edge
  or a carrier of meaning. Its accent `#24445C` is 10.21:1 and its accent text
  `#1E3A4F` is 11.84:1; both appear only on the revision value and the clause
  number.
- Terminal's one ink is a measured four-step ladder, and the rule is that the
  purer the yellow the less it may do: `#FFFA00` is 1.07:1 on paper and is a fill
  only (ink on it is 17.03:1); `#989200` at 3.15:1 is the graphic tier and the
  only value allowed to draw a rule or the ghost numeral; `#6B6400` (5.88:1)
  carries heavy marks; `#4A4600` (9.36:1) is the text tier. Nothing structural
  uses the raw value, which is why the misregistered second plate on the cover
  title is `#989200` and not the accent itself.
- Lone Trail's De Stijl yellow (`#e3a724`, 1.86:1) never carries text; it exists
  as a stripe.
- Static removes the script layer entirely, so nothing intercepts `Enter`,
  nothing paints a canvas, and nothing needs to: the fallback is the page a
  visitor gets when JavaScript does not run at all.
- `prefers-reduced-motion: reduce` skips the opening ceremony and every
  transition, renders halftone plates at their final state, and stops the scan
  beam and ticker.
- The opening ceremony plays once per tab. Returning to the cover later in the
  same tab shows the page, not the boot; `sessionStorage.seal-seen` remembers.
  `?seal=1` asks for it again on purpose, `?skip=1` bypasses it entirely for
  screenshots, and `prefers-reduced-motion: reduce` wins over both.
- `?skip=1` bypasses the ceremony for screenshots and for anyone who wants in
  immediately.
- Lone Trail's CRT overlay is opt-out: the tab in the bottom-left corner, the
  `S` key, or `?fx=off`. The choice persists in `localStorage.fx` and is applied
  before first paint.
- Every interactive element is reachable by keyboard; the seal responds to
  `Enter`/`Space` and the CRT overlay to `S`. The punch-card input is an
  ordinary form control.
- Silent by design. No skin makes a noise: no hover ticks, no interface tones,
  no audio files.

## Licence

Dual-licensed by asset type:

- **Code, skins, stylesheets, and scripts**: Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
- **Sample posts and documentation**: Creative Commons Attribution 4.0 International (CC BY 4.0). See [LICENSE-CONTENT](LICENSE-CONTENT).
- **Bundled fonts**: SIL Open Font License 1.1. See [THIRD-PARTY.md](THIRD-PARTY.md).

The Press skin is derived from
[`Rad-Weed/rhine-lab-motion`](https://github.com/Rad-Weed/rhine-lab-motion),
which is MIT; that notice must stay with the skin and is reproduced in
[THIRD-PARTY.md](THIRD-PARTY.md). Lone Trail, Terminal, Paper, Static, and
Graphic are original to this template and ship no third-party game assets.
