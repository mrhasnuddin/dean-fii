// Live 3x3 showcase of 9 procedural Starter Pack covers from stashcube.vercel.app.
// Ports the exact 8x8 Bayer ordered-dither engine: each pack draws an offscreen 160x100
// vector emblem over a subtle radial spotlight, quantizes luminance into 3 color-ramp stops
// via an 8x8 Bayer threshold matrix, and paints crisp 3x3px squares on a 4x4px dot grid.
import './stashcubePacks.css';

type Ctx = CanvasRenderingContext2D;
type Category = 'web-design-build' | 'motion-graphics' | 'documents-slides';
type Ramp = readonly [string, string, string];

interface PackSpec {
  slug: string;
  title: string;
  category: Category;
  categoryLabel: string;
  skills: string;
  draw: (ctx: Ctx, rand: () => number) => void;
}

const TAU = 2 * Math.PI;
const A = 1 / 3;
const I = 2 / 3;

const shade = (v: number): string => {
  const c = Math.round(255 * Math.min(1, Math.max(0, v)));
  return `rgb(${c},${c},${c})`;
};

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number, v: number) {
  ctx.fillStyle = shade(v);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function strokeRoundRect(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number, v: number, lw: number) {
  ctx.strokeStyle = shade(v);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
}

function circle(ctx: Ctx, x: number, y: number, rad: number, v: number) {
  ctx.fillStyle = shade(v);
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, TAU);
  ctx.fill();
}

function strokeCircle(ctx: Ctx, x: number, y: number, rad: number, v: number, lw: number) {
  ctx.strokeStyle = shade(v);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, TAU);
  ctx.stroke();
}

function poly(ctx: Ctx, pts: readonly [number, number][], v: number) {
  ctx.fillStyle = shade(v);
  ctx.beginPath();
  pts.forEach(([px, py], idx) => (idx ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.fill();
}

function strokePath(ctx: Ctx, pts: readonly [number, number][], v: number, lw: number, dash: number[] = []) {
  ctx.strokeStyle = shade(v);
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach(([px, py], idx) => (idx ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  ctx.setLineDash([]);
}

function label(ctx: Ctx, text: string, x: number, y: number, size: number, v: number) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = shade(v);
  ctx.fillText(text, x, y);
}

function shadowRect(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number, v: number) {
  roundRect(ctx, x + 2, y + 2, w, h, radius, A);
  roundRect(ctx, x, y, w, h, radius, v);
}

const PACKS: readonly PackSpec[] = [
  {
    slug: 'seo',
    title: 'SEO',
    category: 'web-design-build',
    categoryLabel: 'Web Design & Build',
    skills: '5 skills',
    draw(ctx) {
      for (const [x, h] of [
        [50, 18],
        [64, 28],
        [78, 40],
      ]) {
        roundRect(ctx, x, 64 - h, 10, h, 1, I);
        roundRect(ctx, x, 64 - h, 10, 2.5, 1, 1);
      }
      strokePath(
        ctx,
        [
          [44, 65],
          [118, 65],
        ],
        I,
        1.5,
      );
      circle(ctx, 100, 32, 17, 0.2);
      strokePath(
        ctx,
        [
          [89, 39],
          [96, 32],
          [101, 36],
          [109, 27],
        ],
        1,
        2.4,
      );
      poly(
        ctx,
        [
          [104, 26],
          [111, 25],
          [110, 32],
        ],
        1,
      );
      strokeCircle(ctx, 100, 32, 17, 1, 4.5);
      ctx.beginPath();
      ctx.strokeStyle = shade(I);
      ctx.lineWidth = 1.6;
      ctx.arc(100, 32, 12, 1.1 * Math.PI, 1.45 * Math.PI);
      ctx.stroke();
      strokePath(
        ctx,
        [
          [112, 44],
          [124, 57],
        ],
        1,
        6.5,
      );
    },
  },
  {
    slug: 'webgl-animation-skills',
    title: 'WebGL and 3D',
    category: 'motion-graphics',
    categoryLabel: 'Motion Graphics',
    skills: '3 skills · iart.ai',
    draw(ctx, rand) {
      ctx.strokeStyle = shade(I);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(80, 40, 50, 13, -0.18, 0, TAU);
      ctx.stroke();
      poly(
        ctx,
        [
          [80, 14],
          [101, 26],
          [80, 38],
          [59, 26],
        ],
        1,
      );
      poly(
        ctx,
        [
          [59, 26],
          [80, 38],
          [80, 62],
          [59, 50],
        ],
        I,
      );
      poly(
        ctx,
        [
          [80, 38],
          [101, 26],
          [101, 50],
          [80, 62],
        ],
        0.45,
      );
      for (let idx = 0; idx < 26; idx++) {
        const px = 20 + 120 * rand();
        const py = 6 + 60 * rand();
        if (26 > Math.abs(px - 80) && py > 10 && py < 64) continue;
        roundRect(ctx, px, py, 1.6, 1.6, 0, 0.4 + 0.6 * rand());
      }
    },
  },
  {
    slug: 'office-files',
    title: 'Office files',
    category: 'documents-slides',
    categoryLabel: 'Documents & Slides',
    skills: '4 skills · Anthropic',
    draw(ctx) {
      const sheet = (cx: number, rot: number, v: number, front: boolean) => {
        ctx.save();
        ctx.translate(cx, 40);
        ctx.rotate(rot);
        roundRect(ctx, -14, -20, 32, 44, 2, A);
        roundRect(ctx, -16, -22, 32, 44, 2, v);
        poly(
          ctx,
          [
            [8, -22],
            [16, -14],
            [8, -14],
          ],
          1,
        );
        poly(
          ctx,
          [
            [8, -22],
            [16, -22],
            [16, -14],
          ],
          0,
        );
        roundRect(ctx, -12, -18, 16, 4, 1, 1);
        if (front) {
          [-8, -3, 2].forEach((yy, idx) => roundRect(ctx, -12, yy, idx === 1 ? 18 : 24, 2, 1, A));
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              roundRect(ctx, -12 + 8.5 * c, 8 + 4 * r, 7, 3, 0, c ? A : 1);
            }
          }
        }
        ctx.restore();
      };
      sheet(60, -0.24, 0.45, false);
      sheet(80, -0.04, 0.55, false);
      sheet(100, 0.18, I, true);
    },
  },
  {
    slug: 'explainer-video-skills',
    title: 'Explainer videos',
    category: 'motion-graphics',
    categoryLabel: 'Motion Graphics',
    skills: '5 skills · iart.ai',
    draw(ctx) {
      for (let ang = -Math.PI; ang <= 0.01; ang += Math.PI / 5) {
        const cx = Math.cos(ang);
        const cy = Math.sin(ang);
        strokePath(
          ctx,
          [
            [80 + 25 * cx, 30 + 25 * cy],
            [80 + 32 * cx, 30 + 32 * cy],
          ],
          I,
          2.4,
        );
      }
      circle(ctx, 80, 30, 18, I);
      circle(ctx, 78, 28, 16, 1);
      poly(
        ctx,
        [
          [71, 43],
          [89, 43],
          [86, 52],
          [74, 52],
        ],
        1,
      );
      strokePath(
        ctx,
        [
          [73, 36],
          [76, 31],
          [79, 36],
          [82, 31],
          [85, 36],
        ],
        A,
        1.5,
      );
      roundRect(ctx, 73, 53, 14, 3, 1, I);
      roundRect(ctx, 73, 57, 14, 3, 1, I);
      roundRect(ctx, 77, 61, 6, 3, 1.5, A);
      circle(ctx, 72, 22, 3, 1);
    },
  },
  {
    slug: 'map-animation-skills',
    title: 'Map animation',
    category: 'motion-graphics',
    categoryLabel: 'Motion Graphics',
    skills: '1 skill · iart.ai',
    draw(ctx) {
      const cols = [40, 58, 76, 94, 112];
      for (let idx = 0; idx < 4; idx++) {
        const up = idx % 2 === 0;
        poly(
          ctx,
          [
            [cols[idx], up ? 20 : 16],
            [cols[idx + 1], up ? 16 : 20],
            [cols[idx + 1], up ? 62 : 66],
            [cols[idx], up ? 66 : 62],
          ],
          up ? I : 0.5,
        );
      }
      strokePath(
        ctx,
        [
          [46, 54],
          [58, 42],
          [72, 48],
          [86, 36],
          [98, 32],
        ],
        1,
        1.8,
        [3, 3],
      );
      ctx.fillStyle = shade(A);
      ctx.beginPath();
      ctx.ellipse(102, 44, 6, 1.8, 0, 0, TAU);
      ctx.fill();
      circle(ctx, 102, 22, 9.5, 1);
      poly(
        ctx,
        [
          [93.5, 25],
          [110.5, 25],
          [102, 42],
        ],
        1,
      );
      circle(ctx, 102, 22, 3.6, A);
    },
  },
  {
    slug: 'javascript-animation-skills',
    title: 'JavaScript films',
    category: 'motion-graphics',
    categoryLabel: 'Motion Graphics',
    skills: '2 skills · iart.ai',
    draw(ctx) {
      roundRect(ctx, 26, 16, 108, 44, 2, I);
      for (let px = 29; px < 132; px += 7) {
        roundRect(ctx, px, 19, 3.5, 3.5, 0.5, 0);
        roundRect(ctx, px, 53.5, 3.5, 3.5, 0.5, 0);
      }
      [42, 32, 30, 40].forEach((dotY, idx) => {
        const fx = 31 + 25.5 * idx;
        roundRect(ctx, fx, 26, 22, 24, 1, 0.08);
        roundRect(ctx, fx + 2, 46, 18, 1.5, 0, A);
        circle(ctx, fx + 11, dotY, 4, 1);
      });
      label(ctx, '{', 16, 38, 24, 1);
      label(ctx, '}', 144, 38, 24, 1);
    },
  },
  {
    slug: 'motion-design-skills',
    title: 'Motion design',
    category: 'motion-graphics',
    categoryLabel: 'Motion Graphics',
    skills: '9 skills · iart.ai',
    draw(ctx) {
      for (let x = 56; x <= 112; x += 8) {
        for (let y = 18; y <= 62; y += 8) circle(ctx, x, y, 0.6, A);
      }
      strokePath(
        ctx,
        [
          [48, 12],
          [48, 66],
          [116, 66],
        ],
        I,
        1.5,
      );
      strokePath(
        ctx,
        [
          [50, 64],
          [86, 64],
        ],
        I,
        1.2,
      );
      strokePath(
        ctx,
        [
          [112, 16],
          [76, 16],
        ],
        I,
        1.2,
      );
      ctx.strokeStyle = shade(1);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(50, 64);
      ctx.bezierCurveTo(86, 64, 76, 16, 112, 16);
      ctx.stroke();
      for (const [hx, hy] of [
        [86, 64],
        [76, 16],
      ]) {
        roundRect(ctx, hx - 3, hy - 3, 6, 6, 1, A);
        strokeRoundRect(ctx, hx - 3, hy - 3, 6, 6, 1, 1, 1.4);
      }
      circle(ctx, 50, 64, 2.6, 1);
      circle(ctx, 112, 16, 2.6, 1);
    },
  },
  {
    slug: 'kinetic-typography-skills',
    title: 'Kinetic typography',
    category: 'motion-graphics',
    categoryLabel: 'Motion Graphics',
    skills: '1 skill · iart.ai',
    draw(ctx) {
      for (const [dx, v] of [
        [-18, 0.24],
        [-12, 0.4],
        [-6, 0.58],
      ]) {
        label(ctx, 'Aa', 84 + dx, 38, 42, v);
      }
      label(ctx, 'Aa', 84, 38, 42, 1);
      strokePath(
        ctx,
        [
          [44, 62],
          [120, 62],
        ],
        I,
        1.2,
        [2, 3],
      );
      circle(ctx, 104, 62, 2.2, 1);
    },
  },
  {
    slug: 'slides-visual-docs',
    title: 'Slides and visual docs',
    category: 'documents-slides',
    categoryLabel: 'Documents & Slides',
    skills: '3 skills',
    draw(ctx) {
      strokePath(
        ctx,
        [
          [80, 56],
          [80, 66],
        ],
        I,
        2.4,
      );
      strokePath(
        ctx,
        [
          [80, 62],
          [70, 72],
        ],
        I,
        2.4,
      );
      strokePath(
        ctx,
        [
          [80, 62],
          [90, 72],
        ],
        I,
        2.4,
      );
      shadowRect(ctx, 38, 8, 84, 48, 2, A);
      strokeRoundRect(ctx, 38, 8, 84, 48, 2, 1, 2);
      roundRect(ctx, 44, 13, 26, 3, 1, 1);
      circle(ctx, 60, 36, 12, 1);
      ctx.fillStyle = shade(A);
      ctx.beginPath();
      ctx.moveTo(60, 36);
      ctx.arc(60, 36, 12, -Math.PI / 2, 0.2);
      ctx.fill();
      for (const [bx, bh] of [
        [82, 10],
        [90, 16],
        [98, 22],
        [106, 13],
      ]) {
        roundRect(ctx, bx, 48 - bh, 6, bh, 0, I);
      }
      strokePath(
        ctx,
        [
          [80, 48.5],
          [114, 48.5],
        ],
        I,
        1,
      );
    },
  },
];

const RAMPS: Record<Category, readonly Ramp[]> = {
  'web-design-build': [
    ['#1B2706', '#4A6D0A', '#95D914'],
    ['#082419', '#166544', '#34D399'],
    ['#062129', '#0F5C6E', '#38BDF8'],
  ],
  'motion-graphics': [
    ['#261409', '#7C3515', '#F59E0B'],
    ['#2B0F23', '#832463', '#F472B6'],
    ['#2A0B0B', '#8A1F1F', '#F87171'],
    ['#1D0F33', '#5B2B99', '#A78BFA'],
    ['#262006', '#78620F', '#FACC15'],
  ],
  'documents-slides': [
    ['#0B1A33', '#1E4D8C', '#60A5FA'],
    ['#14161C', '#3F4656', '#CBD5E1'],
    ['#0A2230', '#16607A', '#67E8F9'],
  ],
};

// 8x8 Bayer ordered-dither threshold matrix normalized on [0..63]
const BAYER_8X8: number[][] = (() => {
  let m: number[][] = [[0]];
  for (let n = 1; n < 8; n *= 2) {
    const next: number[][] = [];
    for (let y = 0; y < 2 * n; y++) {
      next[y] = [];
      for (let x = 0; x < 2 * n; x++) {
        const quad = y < n ? (x < n ? 0 : 2) : x < n ? 3 : 1;
        next[y][x] = 4 * m[y % n][x % n] + quad;
      }
    }
    m = next;
  }
  return m;
})();

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (31 * h + slug.charCodeAt(i)) >>> 0;
  return h;
}

function drawPackCover(canvas: HTMLCanvasElement, spec: PackSpec) {
  const w = canvas.clientWidth || 360;
  const h = canvas.clientHeight || 225;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const out = canvas.getContext('2d');
  if (!out) return;

  out.setTransform(dpr, 0, 0, dpr, 0, 0);
  out.clearRect(0, 0, w, h);

  const cols = Math.ceil(w / 4);
  const rows = Math.ceil(h / 4);
  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cols, rows);

  const scale = Math.max(cols / 160, rows / 100);
  ctx.setTransform(scale, 0, 0, scale, (cols - 160 * scale) / 2, (rows - 100 * scale) / 2);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 160, 100);

  const spot = ctx.createRadialGradient(80, 36, 4, 80, 36, 84);
  spot.addColorStop(0, shade(0.15));
  spot.addColorStop(1, shade(0));
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, 160, 100);

  const hash = hashSlug(spec.slug);
  let seed = hash % 97 || 1;
  const rand = () => {
    seed = (16807 * seed) % 0x7fffffff;
    return (seed - 1) / 0x7ffffffe;
  };
  spec.draw(ctx, rand);

  const rampList = RAMPS[spec.category];
  const ramp = rampList[hash % rampList.length];
  const img = ctx.getImageData(0, 0, cols, rows).data;

  for (let py = 0; py < rows; py++) {
    const row = BAYER_8X8[py % 8];
    for (let px = 0; px < cols; px++) {
      const lum = img[(py * cols + px) * 4] / 255;
      const stop = Math.min(3, Math.floor(3 * lum + (row[px % 8] + 0.5) / 64));
      if (!stop) continue;
      out.fillStyle = ramp[stop - 1];
      out.fillRect(4 * px, 4 * py, 3, 3);
    }
  }
}

export function mountStashcubePacks(host: HTMLElement): { destroy(): void } {
  host.innerHTML = `<div class="sc-packs-stage" role="group" aria-label="Stashcube procedural skill pack covers">
    <div class="sc-packs-bar">
      <span>Stashcube · Starter Pack Covers</span>
      <span>3×3 Grid · 8×8 Bayer</span>
    </div>
    <div class="sc-packs-grid">
      ${PACKS.map(
        (pack, idx) => `<figure class="sc-pack-card">
          <div class="sc-pack-cover">
            <i class="sc-c sc-tl" aria-hidden="true"></i>
            <i class="sc-c sc-tr" aria-hidden="true"></i>
            <i class="sc-c sc-bl" aria-hidden="true"></i>
            <i class="sc-c sc-br" aria-hidden="true"></i>
            <canvas class="sc-pack-cv" data-idx="${idx}" role="img" aria-label="${pack.title} procedural cover art"></canvas>
            <figcaption class="sc-pack-scrim">
              <span class="sc-pack-meta">${pack.skills} · ${pack.categoryLabel}</span>
              <strong class="sc-pack-title">${pack.title}</strong>
            </figcaption>
          </div>
        </figure>`,
      ).join('')}
    </div>
  </div>`;

  const canvases = [...host.querySelectorAll<HTMLCanvasElement>('.sc-pack-cv')];
  const renderAll = () => {
    canvases.forEach((cv, i) => drawPackCover(cv, PACKS[i]));
  };
  renderAll();

  let ro: ResizeObserver | null = null;
  let onWinResize: (() => void) | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(renderAll);
    const grid = host.querySelector('.sc-packs-grid');
    if (grid) ro.observe(grid);
  } else {
    onWinResize = renderAll;
    window.addEventListener('resize', onWinResize);
  }

  return {
    destroy() {
      ro?.disconnect();
      if (onWinResize) window.removeEventListener('resize', onWinResize);
      host.innerHTML = '';
    },
  };
}
