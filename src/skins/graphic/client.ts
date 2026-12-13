/**
 * Graphic — True "Graphic Realism" client layer.
 *
 * Self-boots when `[data-skin="graphic"]` is active:
 *   - Runs the shared reveal, TOC, and section-rail systems.
 *   - Paints an industrial Obsidian + Acid Lime barcode onto `.barcode`.
 *   - Keeps `.plate canvas` transparent so the underlying real photograph
 *     shines through, and stamps razor-sharp flat 2D vector graphic overlays
 *     (corner brackets, optical target reticle, callout tags, halftone ruler
 *     strip) directly onto the photograph.
 *   - Respects `prefers-reduced-motion: reduce` (renders the complete static
 *     2D overlay without pointer-tracking redraw loops).
 */
import {
  bootReveals,
  dpr as getDpr,
  enableMotion,
  hash,
  isActiveSkin,
  reduceMotion,
  settleEverything,
} from '../../lib/motion';
import { initRail } from '../../lib/rail';

const LIME = '#C6FF00';
const WHITE = '#F5F5F0';
const INK = '#0A0A0B';

function paintOverlay(canvas: HTMLCanvasElement): void {
  if (canvas.dataset.grMounted === '1') return;
  canvas.dataset.grMounted = '1';

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isCover = Boolean(canvas.closest('.cover'));
  const parent = canvas.parentElement || canvas;
  let w = 0;
  let h = 0;
  let px = isCover ? 0.52 : 0.49;
  let py = isCover ? 0.45 : 0.44;
  let raf = 0;

  const resize = () => {
    const r = parent.getBoundingClientRect();
    w = Math.max(180, Math.round(r.width));
    h = Math.max(120, Math.round(r.height));
    const scale = getDpr();
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };

  const drawCross = (x: number, y: number, size: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y + size);
    ctx.stroke();
  };

  const drawBracket = (
    x: number,
    y: number,
    bw: number,
    bh: number,
    leg: number,
    color: string
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + leg);
    ctx.lineTo(x, y);
    ctx.lineTo(x + leg, y);
    ctx.moveTo(x + bw - leg, y);
    ctx.lineTo(x + bw, y);
    ctx.lineTo(x + bw, y + leg);
    ctx.moveTo(x, y + bh - leg);
    ctx.lineTo(x, y + bh);
    ctx.lineTo(x + leg, y + bh);
    ctx.moveTo(x + bw - leg, y + bh);
    ctx.lineTo(x + bw, y + bh);
    ctx.lineTo(x + bw, y + bh - leg);
    ctx.stroke();
  };

  const draw = () => {
    if (w < 10 || h < 10) return;

    // Transparent canvas so the real photograph underneath remains sharp
    ctx.clearRect(0, 0, w, h);

    // Subtle editorial edge vignette so white/lime 2D graphics pop against daylight
    const vig = ctx.createLinearGradient(0, 0, 0, h);
    vig.addColorStop(0, 'rgba(10, 10, 11, 0.24)');
    vig.addColorStop(0.5, 'rgba(10, 10, 11, 0.04)');
    vig.addColorStop(1, 'rgba(10, 10, 11, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Outer razor-thin 2D drafting border
    const pad = 12;
    ctx.strokeStyle = 'rgba(245, 245, 240, 0.34)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + 0.5, pad + 0.5, w - pad * 2 - 1, h - pad * 2 - 1);

    // Right-edge Swiss ruler ticks
    const ticks = 14;
    ctx.strokeStyle = 'rgba(245, 245, 240, 0.52)';
    ctx.lineWidth = 1;
    for (let i = 1; i < ticks; i++) {
      const ty = pad + ((h - pad * 2) * i) / ticks;
      const major = i % 4 === 0;
      ctx.beginPath();
      ctx.moveTo(w - pad - (major ? 10 : 5), Math.round(ty) + 0.5);
      ctx.lineTo(w - pad, Math.round(ty) + 0.5);
      ctx.stroke();
    }

    // Flat 2D Acid Lime graphic rhythm strip in bottom-left
    const stripX = pad + 8;
    const stripY = h - pad - 18;
    ctx.fillStyle = LIME;
    for (let i = 0; i < 11; i++) {
      const bw = i % 3 === 0 ? 5 : 2;
      ctx.fillRect(stripX + i * 7, stripY, bw, 8);
    }

    // Target lock brackets anchored onto the physical object in the photo
    const tx = Math.round(w * (isCover ? 0.52 : 0.49) + (px - 0.5) * 14);
    const ty = Math.round(h * (isCover ? 0.45 : 0.44) + (py - 0.5) * 10);
    const boxW = Math.round(Math.min(w, h) * (isCover ? 0.46 : 0.38));
    const boxH = Math.round(boxW * (isCover ? 0.84 : 1.08));

    drawBracket(Math.round(tx - boxW / 2), Math.round(ty - boxH / 2), boxW, boxH, 12, LIME);

    // Optical reticle circle + crosshair
    ctx.strokeStyle = 'rgba(198, 255, 0, 0.9)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(tx, ty, 14, 0, Math.PI * 2);
    ctx.stroke();
    drawCross(tx, ty, 6, WHITE);

    // Diagonal callout leader + flat 2D black/lime tag
    const lx = Math.min(w - pad - 114, tx + Math.round(boxW * 0.44));
    const ly = Math.max(pad + 26, ty - Math.round(boxH * 0.44));
    ctx.strokeStyle = LIME;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(tx + 11, ty - 11);
    ctx.lineTo(lx, ly);
    ctx.lineTo(lx + 12, ly);
    ctx.stroke();

    const label = isCover ? 'OBJ // VAB-01' : 'SITE // 54.2N';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    const tw = Math.ceil(ctx.measureText(label).width) + 12;
    ctx.fillStyle = INK;
    ctx.fillRect(lx + 12, ly - 10, tw, 18);
    ctx.strokeStyle = LIME;
    ctx.lineWidth = 1;
    ctx.strokeRect(lx + 12.5, ly - 9.5, tw - 1, 17);
    ctx.fillStyle = LIME;
    ctx.fillText(label, lx + 18, ly + 2.5);

    // Registration crosses
    drawCross(pad + 8, h - pad - 30, 4, WHITE);
    drawCross(w - pad - 14, pad + 14, 4, LIME);
  };

  const schedule = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      draw();
    });
  };

  resize();
  draw();

  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  ro.observe(parent);

  if (!reduceMotion()) {
    canvas.addEventListener(
      'pointermove',
      (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        schedule();
      },
      { passive: true }
    );
    canvas.addEventListener(
      'pointerleave',
      () => {
        px = isCover ? 0.52 : 0.49;
        py = isCover ? 0.45 : 0.44;
        schedule();
      },
      { passive: true }
    );
  }
}

function paintBarcodes(): void {
  const canvases = document.querySelectorAll<HTMLCanvasElement>('canvas.barcode');
  canvases.forEach((cv) => {
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width || 440;
    const h = cv.height || 88;
    const seedStr = cv.dataset.code || 'AR-005-2026';
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;

    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, h);

    const bars = 68;
    const padX = 10;
    const usable = w - padX * 2;
    const step = usable / bars;
    const barH = h - 24;

    for (let i = 0; i < bars; i++) {
      const r = hash(seed + i * 1.37);
      if (r < 0.28) continue;
      const bw = r > 0.78 ? Math.max(2, step * 0.82) : Math.max(1.2, step * 0.46);
      const isGuard = i === 0 || i === 1 || i === bars - 1 || i === bars - 2 || i === 34;
      ctx.fillStyle = isGuard ? LIME : WHITE;
      ctx.fillRect(Math.round(padX + i * step), 6, Math.round(bw), isGuard ? barH + 8 : barH);
    }

    ctx.fillStyle = '#8d8d96';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(`SPEC // ${seedStr}   [GR-04]`, padX, h - 4);
  });
}

function boot(): void {
  if (!isActiveSkin('graphic')) return;

  const motion = enableMotion();
  initRail({ skin: 'graphic' });
  paintBarcodes();

  if (!motion) {
    settleEverything(paintOverlay);
    return;
  }

  bootReveals(paintOverlay);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
