/**
 * Graphic Realism client layer — Marathon-inspired Bayer 4x4 ordered dithering
 * specimen renderer + stark vector HUD overlays + high-contrast acid barcode.
 * Strictly honours `prefers-reduced-motion` and guards aspect ratio via
 * `ResizeObserver`.
 */
import {
  bootReveals,
  clamp01,
  dpr,
  enableMotion,
  hash,
  reduceMotion,
  settleEverything,
} from '../../lib/motion';
import { initRail } from '../../lib/rail';

/* Classic 4x4 Bayer ordered dithering matrix normalised to 0..1 */
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => (v + 0.5) / 16));

/**
 * Paint a Graphic Realism Bayer-dithered synthetic specimen plate in Jet Black,
 * Electric Cobalt (#0038FF), Acid Lime (#C6FF00), and Ceramic White (#F4F4F1),
 * overlaid with sharp Swiss-brutalist vector target graphics.
 */
export function plate(cv: HTMLCanvasElement): void {
  if (cv.dataset.drawn === '1') return;
  const rect = cv.getBoundingClientRect();
  if (rect.width < 60 || rect.height < 40) return;
  cv.dataset.drawn = '1';

  const ctx = cv.getContext('2d');
  if (!ctx) return;

  const variant = cv.dataset.plate || 'figure';
  const reduce = reduceMotion();

  let w = 0;
  let h = 0;
  let ratio = 1;
  let glitchShift = 0;

  const resize = () => {
    const r = cv.getBoundingClientRect();
    if (r.width < 60 || r.height < 40) return false;
    ratio = dpr();
    w = r.width;
    h = r.height;
    cv.width = Math.round(w * ratio);
    cv.height = Math.round(h * ratio);
    return true;
  };

  const sample = (u: number, v: number): number => {
    if (variant === 'orbit') {
      const dx = u - 0.5;
      const dy = v - 0.5;
      const r = Math.sqrt(dx * dx + dy * dy);
      const a = Math.atan2(dy, dx);
      const rings = Math.sin(r * 24 - a * 2) * 0.5 + 0.5;
      const sphere = clamp01(1 - r * 2.1);
      return clamp01(rings * 0.55 + sphere * 0.85);
    }
    // Synthetic graphic torus / runner emblem silhouette with hard lighting
    const dx = u - 0.5;
    const dy = v - 0.48;
    const r = Math.sqrt(dx * dx + dy * dy);
    const ring = Math.exp(-Math.pow(r - 0.25, 2) * 85);
    const core = Math.exp(-((u - 0.5) ** 2 + (v - 0.48) ** 2) * 32) * 0.9;
    const diag = Math.sin((u + v) * Math.PI * 5) * 0.14;
    const shade = clamp01(0.65 - (dx * 0.8 + dy * 0.9));
    return clamp01((ring * 1.15 + core) * (0.45 + shade * 0.75) + diag * ring);
  };

  const render = () => {
    if (!w || !h) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, w, h);

    const px = 3;
    const cols = Math.ceil(w / px);
    const rows = Math.ceil(h / px);

    for (let ry = 0; ry < rows; ry++) {
      // Optional crisp horizontal scan-slice glitch on hover (0 when reduced motion)
      const sliceOffset =
        glitchShift && ry % 17 >= 0 && ry % 17 <= 2 ? Math.round(glitchShift * 6) : 0;
      const v = ry / rows;
      for (let cx = 0; cx < cols; cx++) {
        const u = cx / cols;
        const val = sample(u, v);
        if (val < 0.08) continue;

        const thr = BAYER4[ry & 3][cx & 3];
        const x = (cx + sliceOffset) * px;
        const y = ry * px;

        if (val > 0.78 && val > thr * 0.95) {
          ctx.fillStyle = '#f4f4f1';
          ctx.fillRect(x, y, px, px);
        } else if (val > 0.46 && val > thr) {
          ctx.fillStyle = '#c6ff00';
          ctx.fillRect(x, y, px, px);
        } else if (val > thr * 0.85) {
          ctx.fillStyle = '#0038ff';
          ctx.fillRect(x, y, px, px);
        }
      }
    }

    // Crisp 45-degree Graphic Realism diagonal razor slice cutting across the specimen
    ctx.save();
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.92);
    ctx.lineTo(w * 0.92, h * 0.14);
    ctx.stroke();

    ctx.strokeStyle = '#c2f500';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.92);
    ctx.lineTo(w * 0.92, h * 0.14);
    ctx.stroke();

    // Broken vector target ring
    const cx = w * 0.5;
    const cy = h * 0.48;
    const rad = Math.min(w, h) * 0.36;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, -0.4, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, Math.PI - 0.4, Math.PI + 0.9);
    ctx.stroke();

    // Magenta micro-crosshair in top-right quadrant
    ctx.strokeStyle = '#ff1e6e';
    ctx.lineWidth = 1.5;
    const mx = w - 28;
    const my = 28;
    ctx.beginPath();
    ctx.moveTo(mx - 8, my);
    ctx.lineTo(mx + 8, my);
    ctx.moveTo(mx, my - 8);
    ctx.lineTo(mx, my + 8);
    ctx.stroke();

    // High-contrast backing pill for stencil label
    ctx.fillStyle = '#09090b';
    ctx.fillRect(8, h - 22, 98, 16);
    ctx.fillStyle = '#c2f500';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillText('BAYER.04 // 45°', 12, h - 11);
    ctx.restore();
  };

  if (resize()) render();

  if (!reduce) {
    cv.addEventListener(
      'pointermove',
      (e) => {
        const r = cv.getBoundingClientRect();
        const u = (e.clientX - r.left) / r.width;
        glitchShift = (u - 0.5) * 2;
        render();
      },
      { passive: true }
    );
    cv.addEventListener(
      'pointerleave',
      () => {
        glitchShift = 0;
        render();
      },
      { passive: true }
    );
  }

  const onResize = () => {
    if (resize()) render();
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(onResize).observe(cv);
  else addEventListener('resize', onResize);
}

/* -------------------------------------------------------------------------- */
/* high-contrast acid barcode                                                  */
/* -------------------------------------------------------------------------- */

function barcode(cv: HTMLCanvasElement): void {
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

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, w, h);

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
        ctx.fillStyle = k === 0 && c % 3 === 0 ? '#0038ff' : '#c6ff00';
        ctx.fillRect(Math.round(x), 8, Math.round(barW), h - 16);
      }
      x += barW + gap;
      if (x > w - pad) break;
    }
    x += unit * 0.8;
    if (x > w - pad) break;
  }
}

/* -------------------------------------------------------------------------- */
/* table of contents                                                           */
/* -------------------------------------------------------------------------- */

function initToc(): void {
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
/* boot                                                                        */
/* -------------------------------------------------------------------------- */

function boot(): void {
  if (document.documentElement.dataset.skin !== 'graphic') return;

  document.body.classList.remove('locked');
  const motion = enableMotion();

  document.querySelectorAll<HTMLCanvasElement>('canvas[data-barcode]').forEach(barcode);
  initToc();
  initRail({ skin: 'graphic' });

  if (!motion) {
    settleEverything(plate);
    return;
  }

  bootReveals(plate);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
