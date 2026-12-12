import type { SkinMeta } from '../contract';

/**
 * Graphic — inspired by "Graphic Realism" (Bungie's Marathon / Swiss-brutalist
 * utilitarian sci-fi): unapologetic acid-lime + jet-black + ceramic-white
 * colour blocking, zero blur/radius, hard 2px rules, hazard stripes, and
 * Bayer-dithered vector specimen graphics.
 */
const graphic: SkinMeta = {
  id: 'graphic',
  name: 'Graphic',
  tagline: 'Graphic realism, acid colour-block poster',
  scheme: 'light',
  themeColor: '#c6ff00',
  swatch: '#c6ff00',
  features: {
    unseal: false,
    halftone: true,
    scanline: false,
    hud: false,
    printArtifacts: false,
    barcode: true,
    columnRules: true,
    crt: false,
    marquee: false,
    destijl: false,
    punchcard: false,
    morse: false,
  },
};

export default graphic;
