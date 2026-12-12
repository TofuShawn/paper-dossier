---
title: 'On keeping an archive'
titleCn: '论归档'
description: 'Why a personal site holds up better as a numbered volume than a reverse-chronological feed: stable codes, visible revisions, and fixed layout rules.'
date: 2026-02-14
updated: 2026-03-02
tags: ['writing', 'archives', 'design']
featured: true
code: 'OA-0417'
---

An archive differs from a miscellaneous folder in one plain way: it has rules
about what enters and where it sits. Without those rules, a site just accumulates
loose posts until nobody, including the author, can find anything from two years
ago.

Over time, sites rebuilt to chase current visual trends tend to lose old URLs and
old context. The ones that remain useful are usually the ones that kept adding to
a stable structure.

## The numbering problem

Every entry here carries a short code like `OA-0417`. Bound to the entry itself
rather than its current URL slug, a code lets you cite a piece in a footnote and
expect the reference to still make sense years later.

Codes follow the order in which entries are drafted, even when publication happens
out of order. Seeing a lower number appear after a higher one tells you the draft
sat on the desk for a while before going out.

Social feeds work the opposite way. A post starts at the top, sinks to position
400, and effectively vanishes. You can link to a timestamp, yet there is no real
shelf location to point back to.

> Without a stable identifier, an essay behaves more like a passing remark than
> something you can cite later.

## Fixity

Once published, an entry stays intact. When a claim turns out wrong, a dated
revision note goes at the bottom while the original wording remains above it.
Leaving old mistakes visible feels awkward at first, yet it preserves an honest
record of how the thinking changed.

<dl class="meta-rows">
  <div><dt>Rule 01</dt><dd>Append revisions instead of silently rewriting</dd></div>
  <div><dt>Rule 02</dt><dd>Assign a code to everything worth citing</dd></div>
  <div><dt>Rule 03</dt><dd>Date the revision separately from the entry</dd></div>
</dl>

### What this costs

It slows down publishing. Feeds reward quick reactions, while a fixed archive
encourages reading a draft twice before hitting publish. Plenty of half-finished
notes stay in drafts and never make it into the index.

Filtering at the door keeps the index readable. If every passing thought were
filed automatically, the archive would quickly turn back into a junk drawer.

## On the typography of records

Print makes a useful reference because a physical page has fixed bounds. Knowing
the text has to sit inside a defined measure forces clear hierarchy early on,
whereas an endless scrolling column makes it easy to put off layout decisions.

This layout uses twelve columns across a 1180px measure, 56px margins, and 20px
gutters, giving a 70.67px column width and an 8px vertical step. Having those
numbers fixed ahead of time takes guesswork out of every new page.

```ts
// Keep the identifier separate from the URL slug.
type Entry = {
  code: string;   // stable, assigned once
  slug: string;   // may change if the title changes
  date: string;   // first publication
  revised?: string;
};
```

Keeping `code` independent of `slug` means a title edit can update the URL without
breaking references that point to the entry code.

## Starting a new archive

Three habits worth setting up early:

1. Start numbering entries before the collection feels large enough to need it.
2. Avoid deleting old posts; mark them superseded and link to the newer version.
3. Choose a typeface you will still enjoy reading years from now.

Motion effects, sound toggles, and cover ceremonies add character to the site,
yet they remain optional dressing. What actually makes the archive hold up over
time is consistent numbering and a reluctance to erase old work.

<aside class="sidenote">
  <b>注 01</b> The cover seal works as a quick opening step rather than a loading
  screen: one click to open the volume, or skip straight past it with <code>?skip=1</code>.
</aside>
