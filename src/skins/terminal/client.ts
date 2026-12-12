/**
 * Terminal skin — the client layer.
 *
 * Progressive by construction: with JavaScript off the site is a complete
 * document on paper. This file adds the machine's behaviour — the boot ceremony,
 * the halftone plate, the barcode, the stagger.
 *
 * Rules that carry over from the other skins:
 *   - Nothing here makes a noise.
 *   - `prefers-reduced-motion` short-circuits the ceremony and every tween
 *     checks it; the rail still mounts, because it is chrome, not an effect.
 *   - Canvas backing stores are capped at DPR 2 and paint once, then lock.
 *
 * Rules specific to this skin:
 *   - The ceremony is a *link establishment*, not a lock: it can be dismissed by
 *     click, Enter, Escape, `?skip=1`, or the inline 8s timeout in Chrome.astro
 *     that fires even if this bundle never loads.
 *   - Colours come from the CSS tokens, never restated as literals. The plate
 *     used to hardcode the console's dark ground; when the skin moved to paper
 *     the figures stayed dark. Reading the custom properties means the canvas
 *     follows the rest of the skin without a second copy of the palette.
 */
import {
  bootReveals,
  clamp01,
  dpr,
  enableMotion,
  hash,
  onEnter,
  outCubic,
  reduceMotion,
  settleEverything,
} from '../../lib/motion';
import { initRail } from '../../lib/rail';

/* -------------------------------------------------------------------------- */
/* halftone                                                                    */
/* -------------------------------------------------------------------------- */

type Sampler = (x: number, y: number) => number;

/** Smooth 2D value noise + 4-octave fBm for organic topographic relief. */
function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function vnoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  let val = 0;
  let amp = 0.52;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    val += vnoise(x * freq, y * freq) * amp;
    freq *= 2.04;
    amp *= 0.48;
  }
  return clamp01(val);
}

/**
 * Terminal-specific organic fBm elevation fields, 0..1.
 */
function makeSampler(variant: string, w: number, h: number): Sampler {
  const scale = 3.2 / Math.max(w, h);
  switch (variant) {
    case 'orbit':
      return (x, y) => fbm(x * scale * 1.15 + 7.4, y * scale * 1.15 + 3.1);
    case 'wave':
      return (x, y) => fbm(x * scale * 1.3 + 14.2, y * scale * 0.9 + 5.7);
    case 'grid':
      return (x, y) => fbm(x * scale * 1.0 + 21.8, y * scale * 1.0 + 11.4);
    case 'figure':
    case 'noise':
    default:
      return (x, y) => fbm(x * scale * 1.25 + 2.3, y * scale * 1.25 + 4.8);
  }
}

/** Draw major/minor `+` cartographic survey crosshairs across a canvas. */
function drawSurveyCrosses(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  step = 28,
  majorEvery = 3
): void {
  ctx.save();
  ctx.lineWidth = 1;
  for (let gy = step; gy < h; gy += step) {
    const rowIdx = Math.round(gy / step);
    for (let gx = step; gx < w; gx += step) {
      const colIdx = Math.round(gx / step);
      const isMajor = rowIdx % majorEvery === 0 && colIdx % majorEvery === 0;
      const arm = isMajor ? 6 : 3;
      const cx = Math.round(gx) + 0.5;
      const cy = Math.round(gy) + 0.5;
      ctx.strokeStyle = isMajor ? 'rgba(218, 224, 234, 0.34)' : 'rgba(200, 208, 220, 0.13)';
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm);
      ctx.lineTo(cx, cy + arm);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Paint a Terminal cartographic topographic contour plate: dense fine isolines
 * from 4-octave fBm terrain, 2 bold index contours (cool silver + optional
 * `#FFFA00` highlight), and major/minor `+` survey crosshairs.
 */
export function plate(cv: HTMLCanvasElement, { animate = true } = {}): void {
  const rect = cv.getBoundingClientRect();
  if (rect.width < 60 || rect.height < 40) return;
  if (cv.dataset.drawn === '1') return;

  const ratio = dpr();
  const w = rect.width;
  const h = rect.height;
  cv.width = Math.round(w * ratio);
  cv.height = Math.round(h * ratio);

  const ctx = cv.getContext('2d');
  if (!ctx) return;

  const sample = makeSampler(cv.dataset.plate || 'figure', w, h);
  const css = getComputedStyle(cv);
  const ground = css.getPropertyValue('--bg-sheet').trim() || '#0e1015';
  const accent = css.getPropertyValue('--accent-text').trim() || '#fffa00';
  const reduce = reduceMotion();

  const step = 4;
  const cols = Math.ceil(w / step) + 1;
  const rows = Math.ceil(h / step) + 1;
  const field = new Float32Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    const py = r * step;
    for (let c = 0; c < cols; c++) {
      field[r * cols + c] = sample(c * step, py);
    }
  }

  // 22 closely spaced elevation levels for dense organic contour texture.
  const levels = Array.from({ length: 22 }, (_, i) => 0.16 + (i / 21) * 0.68);
  const silverIndex = 13; // bold silver-grey index contour
  const yellowIndex = 17; // subtle signal-yellow index contour
  let hoverLevelIdx = -1;

  const interp = (a: number, b: number, lv: number) => {
    const d = b - a;
    return Math.abs(d) < 1e-5 ? 0.5 : (lv - a) / d;
  };

  const render = (visibleCount: number) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);

    for (let li = 0; li < visibleCount && li < levels.length; li++) {
      const lv = levels[li];
      const isYellow = hoverLevelIdx >= 0 ? li === hoverLevelIdx : li === yellowIndex;
      const isSilverBold = li === silverIndex;

      ctx.beginPath();
      for (let r = 0; r < rows - 1; r++) {
        const y0 = r * step;
        const y1 = y0 + step;
        const rowOff = r * cols;
        const nextOff = rowOff + cols;

        for (let c = 0; c < cols - 1; c++) {
          const v00 = field[rowOff + c];
          const v10 = field[rowOff + c + 1];
          const v11 = field[nextOff + c + 1];
          const v01 = field[nextOff + c];

          const x0 = c * step;
          const x1 = x0 + step;
          const pts: Array<[number, number]> = [];

          if ((v00 < lv) !== (v10 < lv)) pts.push([x0 + interp(v00, v10, lv) * step, y0]);
          if ((v10 < lv) !== (v11 < lv)) pts.push([x1, y0 + interp(v10, v11, lv) * step]);
          if ((v11 < lv) !== (v01 < lv)) pts.push([x1 - interp(v11, v01, lv) * step, y1]);
          if ((v01 < lv) !== (v00 < lv)) pts.push([x0, y1 - interp(v01, v00, lv) * step]);

          if (pts.length >= 2) {
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
            if (pts.length === 4) {
              ctx.moveTo(pts[2][0], pts[2][1]);
              ctx.lineTo(pts[3][0], pts[3][1]);
            }
          }
        }
      }

      if (isYellow) {
        ctx.strokeStyle = hoverLevelIdx >= 0 ? accent : 'rgba(255, 250, 0, 0.72)';
        ctx.lineWidth = 1.45;
      } else if (isSilverBold) {
        ctx.strokeStyle = 'rgba(208, 214, 224, 0.76)';
        ctx.lineWidth = 1.6;
      } else {
        ctx.strokeStyle = 'rgba(195, 202, 214, 0.14)';
        ctx.lineWidth = 0.75;
      }
      ctx.stroke();
    }

    drawSurveyCrosses(ctx, w, h, 26, 3);
  };

  const bindHover = () => {
    if (reduce) return;
    cv.addEventListener(
      'pointermove',
      (e) => {
        const r = cv.getBoundingClientRect();
        const v = sample(e.clientX - r.left, e.clientY - r.top);
        let best = 0;
        let bestDist = 9;
        for (let i = 0; i < levels.length; i++) {
          const d = Math.abs(levels[i] - v);
          if (d < bestDist) {
            bestDist = d;
            best = i;
          }
        }
        if (best !== hoverLevelIdx) {
          hoverLevelIdx = best;
          render(levels.length);
        }
      },
      { passive: true }
    );
    cv.addEventListener(
      'pointerleave',
      () => {
        if (hoverLevelIdx !== -1) {
          hoverLevelIdx = -1;
          render(levels.length);
        }
      },
      { passive: true }
    );
  };

  if (!animate || reduce) {
    render(levels.length);
    cv.dataset.drawn = '1';
    return;
  }

  const start = performance.now();
  const duration = 560;
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    render(levels.length);
    cv.dataset.drawn = '1';
    bindHover();
  };

  const frame = (now: number) => {
    if (finished) return;
    const p = clamp01((now - start) / duration);
    render(Math.max(2, Math.ceil(outCubic(p) * levels.length)));
    if (p < 1) requestAnimationFrame(frame);
    else finish();
  };

  requestAnimationFrame(frame);
  setTimeout(finish, duration + 400);
}

/* -------------------------------------------------------------------------- */
/* barcode                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * A decorative Code-39-ish strip. Reads the canvas `width`/`height` attributes,
 * so the element must carry them. Bars are ink on the sheet, not light on a
 * panel: on paper a barcode is a dark mark, and inverting it here to keep the
 * console's look would have made it a dark rectangle on a white page.
 */
export function barcode(cv: HTMLCanvasElement): void {
  const code = cv.dataset.barcode || 'ARCHIVE';
  const w = cv.width;
  const h = cv.height;
  if (!w || !h) return;

  const ratio = dpr();
  cv.width = Math.round(w * ratio);
  cv.height = Math.round(h * ratio);

  const ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.scale(ratio, ratio);

  const css = getComputedStyle(cv);
  ctx.fillStyle = css.getPropertyValue('--bg-sheet').trim() || '#fcfbf7';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = css.getPropertyValue('--fg').trim() || '#111110';

  const pad = 10;
  const usable = w - pad * 2;
  const slots = code.length * 4;
  const unit = Math.max(2, usable / (slots * 2.15));

  let x = pad;
  for (let c = 0; c < code.length; c++) {
    const ch = code.charCodeAt(c);
    for (let k = 0; k < 4; k++) {
      const barW = Math.max(1.5, (0.6 + hash(ch * 0.7 + k * 3.1 + c) * 1.3) * unit);
      const gap = Math.max(1.5, (0.5 + hash(ch * 1.3 + k) * 0.9) * unit);
      if (hash(ch + k * 1.7) > 0.28) {
        ctx.fillRect(Math.round(x), 8, Math.round(barW), h - 16);
      }
      x += barW + gap;
      if (x > w - pad) break;
    }
    x += unit * 0.8;
    if (x > w - pad) break;
  }
}

function initBarcodes() {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-barcode]').forEach(barcode);
}

/* -------------------------------------------------------------------------- */
/* grid overlay                                                                */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* table of contents                                                           */
/* -------------------------------------------------------------------------- */

function initToc() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.toc a'));
  if (!links.length) return;

  const targets = links
    .map((a) => {
      const id = decodeURIComponent(a.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      return el ? { a, el } : null;
    })
    .filter((x): x is { a: HTMLAnchorElement; el: HTMLElement } => !!x);

  if (!targets.length) return;

  const mark = () => {
    const edge = 120;
    let active = targets[0];
    for (const t of targets) {
      if (t.el.getBoundingClientRect().top <= edge) active = t;
      else break;
    }
    links.forEach((a) => a.classList.toggle('on', a === active.a));
  };

  let queued = false;
  addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        mark();
      });
    },
    { passive: true }
  );

  mark();
}

/* -------------------------------------------------------------------------- */
/* the boot ceremony                                                           */
/* -------------------------------------------------------------------------- */

function initSeal() {
  const seal = document.getElementById('term-seal');
  if (!seal) return;

  const btn = seal.querySelector<HTMLButtonElement>('.term-seal-btn');
  let open = true;

  // The strip is decorative and cheap; the bar is a CSS animation so it costs
  // nothing per frame. What JS owns is the dismissal.
  // Focus the overlay itself, not the button: the button is the only control on
  // screen and a focus ring on it reads as "pressed" before the visitor has done
  // anything. The overlay is a dialog with tabindex="-1", so focus still lands
  // inside it and the keydown handler below still gets the keys.
  seal.focus({ preventScroll: true });

  const release = () => {
    if (!open) return;
    open = false;
    seal.classList.add('off');
    document.body.classList.remove('locked');
    (window as any)._unsealed = true;
    // The ceremony *is* the cover's entrance: hand the reveal pass its cue now
    // that the overlay is lifting, on a short stagger so the page arrives
    // rather than merely being uncovered.
    document.querySelectorAll<HTMLElement>('.cover [data-rev]').forEach((el, i) => {
      setTimeout(() => el.classList.add('in'), 50 + i * 70);
    });
    document.querySelectorAll<HTMLElement>('.cv-rule').forEach((el) => {
      setTimeout(() => el.classList.add('in'), 140);
    });
    bootReveals(plate);
  };

  btn?.addEventListener('click', release);

  addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      release();
    }
  });

  // Safety net above the inline one: if rAF or the observer stalled, the page
  // must still become reachable.
  setTimeout(release, 12000);
}

/* -------------------------------------------------------------------------- */
/* stagger                                                                     */
/* -------------------------------------------------------------------------- */

const STAGGER_GROUPS = '.ix-list, .tag-cloud, .meta-rows, .post-nav, .toc ol, .stag-group';
const STAGGER_STEP = 38;
const STAGGER_DUR = 700;

/** Return a group to rest: no `data-stag`, no inline `--i`. */
function release(group: HTMLElement) {
  group.classList.remove('in');
  delete group.dataset.stag;
  Array.from(group.children).forEach((kid) => (kid as HTMLElement).style.removeProperty('--i'));
}

/**
 * Reveal `el` as soon as it is on screen: synchronously if it already is,
 * otherwise when it scrolls in. The synchronous branch matters — an observer
 * answers on the next frame, which for already-painted content is late enough
 * to be seen as a flicker.
 */
function revealSeen(el: HTMLElement, onSeen: () => void) {
  const r = el.getBoundingClientRect();
  const seen = r.height > 0 && r.top < window.innerHeight && r.bottom > 0;
  if (seen) {
    onSeen();
    return;
  }
  onEnter([el], onSeen, 0.05);
}

function initStagger() {
  document.querySelectorAll<HTMLElement>('.rh, .cv-rule').forEach((el) => {
    revealSeen(el, () => el.classList.add('in'));
  });

  const armed: Array<{ el: HTMLElement; fire: () => void }> = [];

  const groups = Array.from(document.querySelectorAll<HTMLElement>(STAGGER_GROUPS)).filter(
    (g) => g.children.length > 0
  );

  groups.forEach((group) => {
    const kids = Array.from(group.children) as HTMLElement[];

    // A group with no geometry sits in an inactive skin wrapper or behind a
    // hidden ancestor; staggering it would hide it permanently.
    if (!group.getBoundingClientRect().height) return;

    group.dataset.stag = '';
    kids.forEach((kid, i) => kid.style.setProperty('--i', String(Math.min(i, 10))));

    const fire = () => {
      if (group.classList.contains('in')) return;
      group.classList.add('in');
      // Handing children back to their own transitions is what keeps `:hover`
      // instant; without this the hover rule inherits the stagger delay.
      const settle = Math.min(kids.length, 11) * STAGGER_STEP + STAGGER_DUR;
      setTimeout(() => release(group), settle);
    };

    armed.push({ el: group, fire });
    revealSeen(group, fire);
  });

  if (!armed.length) return;

  // The observer is the primary trigger, but a stalled animation must not leave
  // permanently invisible content. One passive listener guarantees anything
  // that reaches the viewport by any means is started anyway.
  const check = () => {
    for (let i = armed.length - 1; i >= 0; i--) {
      const r = armed[i].el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        armed[i].fire();
        armed.splice(i, 1);
      }
    }
    if (!armed.length) {
      removeEventListener('scroll', check);
      removeEventListener('resize', check);
    }
  };

  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
}

/* -------------------------------------------------------------------------- */
/* live sci-fi instruments (hero orbital radar + index spectral terrain)       */
/* -------------------------------------------------------------------------- */

function initHeroTopo() {
  const hero = document.querySelector<HTMLElement>('.cover .cv-left');
  if (!hero || hero.querySelector('.term-hero-topo')) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'term-hero-topo';
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const paint = () => {
    const r = hero.getBoundingClientRect();
    if (r.width < 120 || r.height < 120) return;
    const ratio = dpr();
    const w = r.width;
    const h = r.height;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const step = 9;
    const cols = Math.ceil(w / step) + 1;
    const rows = Math.ceil(h / step) + 1;
    const field = new Float32Array(cols * rows);
    const scale = 2.6 / Math.max(w, h);

    for (let ry = 0; ry < rows; ry++) {
      const py = ry * step;
      for (let cx = 0; cx < cols; cx++) {
        field[ry * cols + cx] = fbm(cx * step * scale * 1.35 + 3.7, py * scale * 1.35 + 1.9);
      }
    }

    const levels = Array.from({ length: 18 }, (_, i) => 0.18 + (i / 17) * 0.64);
    const boldIdx = 11;
    const interp = (a: number, b: number, lv: number) => {
      const d = b - a;
      return Math.abs(d) < 1e-5 ? 0.5 : (lv - a) / d;
    };

    for (let li = 0; li < levels.length; li++) {
      const lv = levels[li];
      const isBold = li === boldIdx;
      ctx.beginPath();
      for (let ry = 0; ry < rows - 1; ry++) {
        const y0 = ry * step;
        const y1 = y0 + step;
        const off = ry * cols;
        const next = off + cols;
        for (let cx = 0; cx < cols - 1; cx++) {
          const v00 = field[off + cx];
          const v10 = field[off + cx + 1];
          const v11 = field[next + cx + 1];
          const v01 = field[next + cx];
          const x0 = cx * step;
          const x1 = x0 + step;
          const pts: Array<[number, number]> = [];
          if ((v00 < lv) !== (v10 < lv)) pts.push([x0 + interp(v00, v10, lv) * step, y0]);
          if ((v10 < lv) !== (v11 < lv)) pts.push([x1, y0 + interp(v10, v11, lv) * step]);
          if ((v11 < lv) !== (v01 < lv)) pts.push([x1 - interp(v11, v01, lv) * step, y1]);
          if ((v01 < lv) !== (v00 < lv)) pts.push([x0, y1 - interp(v01, v00, lv) * step]);
          if (pts.length >= 2) {
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
            if (pts.length === 4) {
              ctx.moveTo(pts[2][0], pts[2][1]);
              ctx.lineTo(pts[3][0], pts[3][1]);
            }
          }
        }
      }
      ctx.strokeStyle = isBold ? 'rgba(205, 212, 224, 0.24)' : 'rgba(185, 194, 210, 0.065)';
      ctx.lineWidth = isBold ? 1.4 : 0.75;
      ctx.stroke();
    }

    drawSurveyCrosses(ctx, w, h, 48, 3);
  };

  paint();
  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    timer = window.setTimeout(paint, 100);
  };
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(schedule).observe(hero);
  } else {
    addEventListener('resize', schedule);
  }
}

function initHeroOrbital() {
  const hero = document.querySelector<HTMLElement>('.cover .cv-left');
  if (!hero || hero.querySelector('.term-hero-vis')) return;

  const wrap = document.createElement('div');
  wrap.className = 'term-hero-vis';
  wrap.setAttribute('aria-hidden', 'true');

  const canvas = document.createElement('canvas');
  wrap.appendChild(canvas);

  const hud = document.createElement('div');
  hud.className = 'term-hero-hud';
  hud.innerHTML =
    '<span>SYS.04 // ORBITAL TELEMETRY</span>' +
    '<span>AZ <b data-orb-az>142.4°</b> · INC <b>28.5°</b></span>';
  wrap.appendChild(hud);

  hero.prepend(wrap);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const azEl = hud.querySelector<HTMLElement>('[data-orb-az]');
  const reduce = reduceMotion();

  let w = 0;
  let h = 0;
  let ratio = 1;
  let mx = 0;
  let my = 0;
  let tx = 0;
  let ty = 0;

  const resize = () => {
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    ratio = dpr();
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    return true;
  };

  hero.addEventListener(
    'pointermove',
    (e) => {
      if (reduce) return;
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 0.32;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 0.24;
    },
    { passive: true }
  );

  hero.addEventListener(
    'pointerleave',
    () => {
      tx = 0;
      ty = 0;
    },
    { passive: true }
  );

  const draw = (now: number) => {
    if (!w || !h) return;
    mx += (tx - mx) * 0.08;
    my += (ty - my) * 0.08;

    const t = reduce ? 0 : now * 0.00028;
    const cx = w * 0.56;
    const cy = h * 0.48;
    const rad = Math.min(w, h) * 0.34;
    const tiltX = 0.42 + my;
    const yaw = t + mx;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Outer calibrated compass ring & degree ticks
    const outerR = rad * 1.38;
    ctx.strokeStyle = 'rgba(130, 145, 175, 0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const major = i % 9 === 0;
      const r0 = outerR - (major ? 8 : 4);
      const r1 = outerR + (major ? 4 : 0);
      ctx.strokeStyle = major ? 'rgba(255, 250, 0, 0.55)' : 'rgba(130, 145, 175, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Subtle crosshair axes
    ctx.strokeStyle = 'rgba(130, 145, 175, 0.14)';
    ctx.beginPath();
    ctx.moveTo(cx - outerR - 22, cy);
    ctx.lineTo(cx + outerR + 22, cy);
    ctx.moveTo(cx, cy - outerR - 18);
    ctx.lineTo(cx, cy + outerR + 18);
    ctx.stroke();

    // 3D wireframe globe projection
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const proj = (x: number, y: number, z: number): [number, number, number] => {
      const rx = x * Math.cos(yaw) + z * Math.sin(yaw);
      const rz = -x * Math.sin(yaw) + z * Math.cos(yaw);
      const ry = y * cosX - rz * sinX;
      const zz = y * sinX + rz * cosX;
      const f = 3.6 / (3.6 - zz);
      return [cx + rx * rad * f, cy - ry * rad * f, zz];
    };

    // Parallels
    for (let p = -3; p <= 3; p++) {
      const lat = (p / 4) * (Math.PI / 2);
      const rl = Math.cos(lat);
      const yl = Math.sin(lat);
      ctx.beginPath();
      for (let s = 0; s <= 48; s++) {
        const a = (s / 48) * Math.PI * 2;
        const pt = proj(rl * Math.cos(a), yl, rl * Math.sin(a));
        if (s === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.strokeStyle = p === 0 ? 'rgba(244, 245, 247, 0.34)' : 'rgba(180, 192, 215, 0.16)';
      ctx.stroke();
    }

    // Meridians
    for (let m = 0; m < 10; m++) {
      const a = (m / 10) * Math.PI;
      ctx.beginPath();
      for (let s = 0; s <= 48; s++) {
        const b = (s / 48) * Math.PI * 2;
        const pt = proj(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
        if (s === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.strokeStyle = 'rgba(180, 192, 215, 0.15)';
      ctx.stroke();
    }

    // Inclined satellite orbit ring + live #FFFA00 beacon
    const orbR = 1.28;
    const inc = 0.52;
    const satAng = t * 2.6 + 0.8;
    ctx.beginPath();
    for (let s = 0; s <= 72; s++) {
      const a = (s / 72) * Math.PI * 2;
      const ox = Math.cos(a) * orbR;
      const oy = Math.sin(a) * orbR * Math.sin(inc);
      const oz = Math.sin(a) * orbR * Math.cos(inc);
      const pt = proj(ox, oy, oz);
      if (s === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    }
    ctx.strokeStyle = 'rgba(255, 250, 0, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Active satellite node
    const sx = Math.cos(satAng) * orbR;
    const sy = Math.sin(satAng) * orbR * Math.sin(inc);
    const sz = Math.sin(satAng) * orbR * Math.cos(inc);
    const spt = proj(sx, sy, sz);

    ctx.fillStyle = '#fffa00';
    ctx.beginPath();
    ctx.arc(spt[0], spt[1], 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 250, 0, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(spt[0], spt[1], 9, 0, Math.PI * 2);
    ctx.stroke();

    // Leader callout from beacon
    ctx.strokeStyle = 'rgba(255, 250, 0, 0.45)';
    ctx.beginPath();
    ctx.moveTo(spt[0] + 10, spt[1] - 4);
    ctx.lineTo(spt[0] + 28, spt[1] - 18);
    ctx.lineTo(spt[0] + 74, spt[1] - 18);
    ctx.stroke();

    ctx.fillStyle = '#fffa00';
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.fillText('SAT-04', spt[0] + 32, spt[1] - 22);

    if (azEl && !reduce) {
      const deg = ((satAng * 180) / Math.PI) % 360;
      azEl.textContent = `${(deg < 0 ? deg + 360 : deg).toFixed(1)}°`;
    }
  };

  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (document.hidden || now - last < 33) return;
    last = now;
    draw(now);
  };

  if (resize()) {
    draw(performance.now());
    if (!reduce) raf = requestAnimationFrame(loop);
  }

  const onResize = () => {
    if (resize()) draw(performance.now());
  };
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(onResize).observe(wrap);
  } else {
    addEventListener('resize', onResize);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !reduce && !raf) raf = requestAnimationFrame(loop);
  });
}

function initIndexSpectrum() {
  const bigNo = document.querySelector<HTMLElement>('.big-no');
  if (!bigNo || bigNo.querySelector('.term-scope')) return;

  const sidenote = bigNo.querySelector('.sidenote');
  const box = document.createElement('div');
  box.className = 'term-scope';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML =
    '<div class="term-scope-head"><span>SIGNAL // TOPOGRAPHY</span><b>NOMINAL</b></div>' +
    '<canvas></canvas>';

  if (sidenote) bigNo.insertBefore(box, sidenote);
  else bigNo.appendChild(box);

  const canvas = box.querySelector('canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduce = reduceMotion();
  let w = 0;
  let h = 0;
  let ratio = 1;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    ratio = dpr();
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    return true;
  };

  const draw = (now: number) => {
    if (!w || !h) return;
    const t = reduce ? 0 : now * 0.0009;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle calibration grid
    ctx.strokeStyle = 'rgba(130, 145, 175, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }

    // 6 layered isometric terrain / spectral ridge curves
    const layers = 6;
    const steps = 42;
    for (let l = 0; l < layers; l++) {
      const baseY = 24 + (l / (layers - 1)) * (h - 38);
      const isFront = l === layers - 1;
      let peakX = 0;
      let peakY = baseY;

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const env = Math.sin(u * Math.PI);
        const wave =
          Math.sin(u * 9.5 + l * 0.85 + t * (0.7 + l * 0.12)) * 9 +
          Math.cos(u * 19 - l * 1.2 - t * 0.5) * 4.5;
        const y = baseY - Math.max(0, wave * env + env * 7);
        if (y < peakY) {
          peakY = y;
          peakX = x;
        }
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = isFront ? '#fffa00' : `rgba(210, 218, 232, ${0.14 + l * 0.07})`;
      ctx.lineWidth = isFront ? 1.5 : 1;
      ctx.stroke();

      if (isFront) {
        ctx.fillStyle = '#fffa00';
        ctx.beginPath();
        ctx.arc(peakX, peakY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  let last = 0;
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    if (document.hidden || now - last < 40) return;
    last = now;
    draw(now);
  };

  if (resize()) {
    draw(performance.now());
    if (!reduce) requestAnimationFrame(loop);
  }
  const onResize = () => {
    if (resize()) draw(performance.now());
  };
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(onResize).observe(canvas);
  } else {
    addEventListener('resize', onResize);
  }
}

/* -------------------------------------------------------------------------- */
/* boot                                                                        */
/* -------------------------------------------------------------------------- */

function boot() {
  if (document.documentElement.dataset.skin !== 'terminal') return;

  const noSeal = document.documentElement.classList.contains('no-seal');
  const motion = enableMotion();

  initBarcodes();
  initToc();
  initRail({ skin: 'terminal' });
  initHeroTopo();
  initHeroOrbital();
  initIndexSpectrum();

  const sealed =
    !noSeal && !!document.getElementById('term-seal') && document.body.classList.contains('locked');

  if (!motion) {
    document.getElementById('term-seal')?.classList.add('off');
    document.body.classList.remove('locked');
    (window as any)._unsealed = true;
    settleEverything(plate);
    return;
  }

  if (sealed) initSeal();
  else (window as any)._unsealed = true;

  initStagger();

  if (!sealed) bootReveals(plate);
  // When the ceremony is up it owns the cover's entrance, so `bootReveals` runs
  // after `release()` reveals the cover itself; every other page enters here.
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
