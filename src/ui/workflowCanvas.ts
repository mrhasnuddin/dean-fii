// Reusable FigJam-style interactive process canvas for "How I work".
// Pure DOM + SVG + requestAnimationFrame, themed with DeanFi3 CSS tokens (site.css).
import './workflowCanvas.css';
import { sfx } from '../audio/sfx';
import { motion } from '../motion';

export type LogoId =
  | 'claude'
  | 'codex'
  | 'gemini'
  | 'figma'
  | 'photoshop'
  | 'mobbin'
  | 'pinterest'
  | 'gsap'
  | 'motion'
  | 'vercel'
  | 'github'
  | 'netlify'
  | 'cloudflare';

export interface BrandLogo {
  id: LogoId;
  name: string;
  src: string;
  /** Square raster/badge assets use tight square framing inside the dark tile. */
  square?: boolean;
  /** Centered wordmark inside a square image (zoomed horizontally to fill a wider tile). */
  wordmark?: boolean;
}

export const BRAND_LOGOS: Record<LogoId, BrandLogo> = {
  claude: { id: 'claude', name: 'Claude', src: '/media/tool-logos/claude.svg' },
  codex: { id: 'codex', name: 'Codex', src: '/media/tool-logos/codex.svg', square: true },
  gemini: { id: 'gemini', name: 'Gemini', src: '/media/tool-logos/gemini.svg' },
  figma: { id: 'figma', name: 'Figma', src: '/media/tool-logos/figma.svg' },
  photoshop: { id: 'photoshop', name: 'Photoshop', src: '/media/tool-logos/photoshop.svg', square: true },
  mobbin: { id: 'mobbin', name: 'Mobbin', src: '/media/tool-logos/mobbin.svg' },
  pinterest: { id: 'pinterest', name: 'Pinterest', src: '/media/tool-logos/pinterest.svg' },
  gsap: { id: 'gsap', name: 'GSAP', src: '/media/tool-logos/gsap.jpg', wordmark: true },
  motion: { id: 'motion', name: 'Motion', src: '/media/tool-logos/motion.svg' },
  vercel: { id: 'vercel', name: 'Vercel', src: '/media/tool-logos/vercel.svg' },
  github: { id: 'github', name: 'GitHub', src: '/media/tool-logos/github.svg' },
  netlify: { id: 'netlify', name: 'Netlify', src: '/media/tool-logos/netlify.svg' },
  cloudflare: { id: 'cloudflare', name: 'Cloudflare', src: '/media/tool-logos/cloudflare.svg' },
};

export type NodeId =
  | 'brief'
  | 'direction'
  | 'context'
  | 'assets'
  | 'motion'
  | 'system'
  | 'prototype'
  | 'review'
  | 'fix'
  | 'final-approval'
  | 'sent-to-dev'
  | 'ship';

export interface WorkflowNodeSpec {
  id: NodeId;
  title: string;
  kind: 'main' | 'sub';
  logos?: LogoId[];
  /** Circular profile avatar shown next to the node title (e.g. reviewer). */
  avatar?: { src: string; alt: string; title?: string };
  /** Non-platform compact metadata pills or live status shown on the node face. */
  faceChips?: string[];
  liveBadge?: string;
  description: string;
  tags: string[];
}

export const WORKFLOW_NODES: readonly WorkflowNodeSpec[] = [
  {
    id: 'brief',
    title: 'Brief',
    kind: 'main',
    faceChips: ['Goals', 'Scope'],
    description: 'Client goals, audience, and the look and tone they have in mind.',
    tags: ['Brief', 'Audience', 'Tone'],
  },
  {
    id: 'direction',
    title: 'Direction',
    kind: 'main',
    faceChips: ['Mood', 'Theme'],
    description: 'Turn the brief into a visual direction through context, assets, and motion.',
    tags: ['3 sub-steps', 'Theme'],
  },
  {
    id: 'context',
    title: 'Context',
    kind: 'sub',
    logos: ['mobbin', 'pinterest'],
    description: 'Visual references, open-source libraries, and UI patterns until a theme fits.',
    tags: ['Moodboard', 'Patterns'],
  },
  {
    id: 'assets',
    title: 'Assets',
    kind: 'sub',
    logos: ['figma', 'photoshop', 'gemini'],
    description: 'Custom vectors, illustrations, imagery, and 3D assets built for the brand.',
    tags: ['SVG / 3D', 'Visuals'],
  },
  {
    id: 'motion',
    title: 'Motion',
    kind: 'sub',
    logos: ['gsap', 'motion'],
    description: 'Scroll choreography, transitions, and tactile micro-interactions.',
    tags: ['Transitions', 'Micro-UI'],
  },
  {
    id: 'system',
    title: 'System',
    kind: 'main',
    logos: ['claude', 'codex', 'gemini'],
    description: 'Install skills.md, brief the agent, and lock design tokens before building.',
    tags: ['skills.md', 'Tokens', 'Components'],
  },
  {
    id: 'prototype',
    title: 'Prototype',
    kind: 'main',
    logos: ['vercel', 'github', 'netlify', 'cloudflare'],
    description: 'A working build comes early on localhost or a live preview URL.',
    tags: ['Prompt', 'Live preview'],
  },
  {
    id: 'review',
    title: 'Review',
    kind: 'main',
    avatar: { src: '/media/dean-portrait.webp', alt: 'Muhammad Hasnuddin', title: 'Reviewed by Muhammad Hasnuddin' },
    faceChips: ['Auto-review', 'Eye check'],
    description: 'Agent self-review plus my own eye check on layout, copy, and interactions.',
    tags: ['Auto-review', 'Eye check'],
  },
  {
    id: 'fix',
    title: 'Fix',
    kind: 'main',
    faceChips: ['Bugs', 'UI polish'],
    description: 'Iteration phase to fix bugs, refine UI components, and resolve review notes.',
    tags: ['Iteration', 'Bugs', 'UI fixes'],
  },
  {
    id: 'final-approval',
    title: 'Final approval',
    kind: 'main',
    faceChips: ['Team lead', 'PM'],
    description: 'Sent to the team lead or PM for final sign-off before handoff or launch.',
    tags: ['Team lead', 'PM', 'Sign-off'],
  },
  {
    id: 'sent-to-dev',
    title: 'Sent to dev',
    kind: 'main',
    faceChips: ['Backend', 'Handoff'],
    description: 'Production-ready frontend handed off to engineers for backend integration.',
    tags: ['Route 01', 'Backend', 'Handoff'],
  },
  {
    id: 'ship',
    title: 'Ship',
    kind: 'main',
    liveBadge: 'Live',
    description: 'Approved, verified, and deployed live directly to production.',
    tags: ['Route 02', 'Approved', 'Deployed'],
  },
];

const NODE_MAP = new Map<NodeId, WorkflowNodeSpec>(WORKFLOW_NODES.map((n) => [n.id, n]));

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export interface RenderNodeOptions {
  open?: boolean;
  active?: boolean;
  staticPreview?: boolean;
  width?: number;
}

/** Renders a single node card's markup (shared between live canvas and Design System Lab specimen). */
export function renderNodeMarkup(node: WorkflowNodeSpec, opts: RenderNodeOptions = {}): string {
  const isBubble = node.kind === 'sub';
  const cls = ['wfc-node', isBubble ? 'is-bubble' : '', opts.open && !isBubble ? 'is-open' : '', opts.active ? 'is-active' : '']
    .filter(Boolean)
    .join(' ');

  const logosHtml = node.logos?.length
    ? node.logos
        .map((id) => {
          const b = BRAND_LOGOS[id];
          return `<span class="wfc-logo-tile${b.square ? ' is-square' : ''}${b.wordmark ? ' is-wordmark' : ''}" data-tip="${esc(b.name)}" title="${esc(b.name)}" aria-label="${esc(b.name)}"><img src="${b.src}" alt="${esc(b.name)}" loading="lazy" decoding="async"></span>`;
        })
        .join('')
    : '';

  if (isBubble) {
    const sizeStyle = opts.width ? ` style="position:relative;width:${opts.width}px;height:${opts.width}px;transform:none"` : '';
    return `<article class="${cls}" data-node="${node.id}"${opts.staticPreview ? '' : ' tabindex="0"'} role="button" aria-label="${esc(`${node.title}: ${node.description}`)}"${sizeStyle}>
      <h4 class="wfc-title">${esc(node.title)}</h4>
      <div class="wfc-face">${logosHtml}</div>
    </article>`;
  }

  const chipsHtml = node.faceChips?.length
    ? node.faceChips.map((c) => `<span class="wfc-meta-chip">${esc(c)}</span>`).join('')
    : '';

  const liveHtml = node.liveBadge
    ? `<span class="wfc-live-pill"><i aria-hidden="true"></i>${esc(node.liveBadge)}</span>`
    : '';

  const avatarHtml = node.avatar
    ? `<img class="wfc-avatar" src="${esc(node.avatar.src)}" alt="${esc(node.avatar.alt)}" title="${esc(node.avatar.title ?? node.avatar.alt)}" loading="lazy" decoding="async">`
    : '';

  const tagsHtml = node.tags.map((t) => `<span class="wfc-tag">${esc(t)}</span>`).join('');
  const styleAttr = opts.width ? ` style="position:relative;width:${opts.width}px;transform:none"` : '';

  return `<article class="${cls}" data-node="${node.id}"${opts.staticPreview ? '' : ' tabindex="0"'} role="button" aria-expanded="${Boolean(opts.open)}" aria-label="${esc(`${node.title}: ${node.description}`)}"${styleAttr}>
    <div class="wfc-head">
      <div class="wfc-head-main">
        ${avatarHtml}
        <div class="wfc-titles">
          <h4 class="wfc-title">${esc(node.title)}</h4>
        </div>
      </div>
      <span class="wfc-toggle" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg></span>
    </div>
    <div class="wfc-face">${logosHtml}${chipsHtml}${liveHtml}</div>
    <div class="wfc-body">
      <div class="wfc-body-in">
        <div class="wfc-divider"></div>
        <p class="wfc-desc">${esc(node.description)}</p>
        <div class="wfc-tags">${tagsHtml}</div>
      </div>
    </div>
  </article>`;
}

// ---- Graph topology & animated pulse schedule -----------------------------------------------------------------------

type Endpoint = NodeId | 'j1' | 'j2';

interface EdgeDef {
  id: string;
  from: Endpoint;
  to: Endpoint;
  kind: 'main' | 'sub';
}

const EDGES: readonly EdgeDef[] = [
  { id: 'brief-dir', from: 'brief', to: 'direction', kind: 'main' },
  { id: 'dir-sys', from: 'direction', to: 'system', kind: 'main' },
  { id: 'sys-pro', from: 'system', to: 'prototype', kind: 'main' },
  { id: 'pro-rev', from: 'prototype', to: 'review', kind: 'main' },
  { id: 'rev-fix', from: 'review', to: 'fix', kind: 'main' },
  { id: 'fix-app', from: 'fix', to: 'final-approval', kind: 'main' },
  { id: 'app-j2', from: 'final-approval', to: 'j2', kind: 'main' },
  { id: 'j2-dev', from: 'j2', to: 'sent-to-dev', kind: 'main' },
  { id: 'j2-ship', from: 'j2', to: 'ship', kind: 'main' },
  { id: 'dir-j1', from: 'direction', to: 'j1', kind: 'sub' },
  { id: 'j1-ctx', from: 'j1', to: 'context', kind: 'sub' },
  { id: 'j1-ast', from: 'j1', to: 'assets', kind: 'sub' },
  { id: 'j1-mot', from: 'j1', to: 'motion', kind: 'sub' },
];

const MAIN_NODES: readonly NodeId[] = ['brief', 'direction', 'system', 'prototype', 'review', 'fix', 'final-approval', 'sent-to-dev', 'ship'];

const DOT_SPACING = 11;
const SUB_SAMPLE_STEP = 4;
const BASE_DOT_R = 1.9;
const PULSE_TAIL = 5;
const SPEED_PX_S = 240;
const NODE_RING_MS = 550;
const JUNCTION_RING_MS = 420;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

type LayoutMode = 'wide' | 'medium' | 'mobile';
type Side = 'left' | 'right' | 'top' | 'bottom';
interface Pt {
  x: number;
  y: number;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function anchor(b: Box, side: Side): Pt {
  if (side === 'left') return { x: b.x, y: b.y + b.h / 2 };
  if (side === 'right') return { x: b.x + b.w, y: b.y + b.h / 2 };
  if (side === 'top') return { x: b.x + b.w / 2, y: b.y };
  return { x: b.x + b.w / 2, y: b.y + b.h };
}

/** Smooth rounded polyline path for clean orthogonal circuit routing. */
function roundedOrthoPath(pts: Pt[], radius = 12): string {
  if (pts.length < 2) return '';
  if (pts.length === 2) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const v1x = p0.x - p1.x;
    const v1y = p0.y - p1.y;
    const v2x = p2.x - p1.x;
    const v2y = p2.y - p1.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    const r = Math.min(radius, l1 * 0.45, l2 * 0.45);
    if (r < 1) {
      d += ` L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      continue;
    }
    const ax = p1.x + (v1x / l1) * r;
    const ay = p1.y + (v1y / l1) * r;
    const bx = p1.x + (v2x / l2) * r;
    const by = p1.y + (v2y / l2) * r;
    d += ` L ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export interface WorkflowCanvasOptions {
  /** Optional width override (px) for testing breakpoints in Lab. */
  forceWidth?: number | null;
  onStateChange?: (state: { paused: boolean; mode: LayoutMode }) => void;
}

export interface WorkflowCanvasHandle {
  setForceWidth(w: number | null): void;
  setPaused(paused: boolean): void;
  isPaused(): boolean;
  setExpandAll(open: boolean): void;
  destroy(): void;
}

export function mountWorkflowCanvas(host: HTMLElement, options: WorkflowCanvasOptions = {}): WorkflowCanvasHandle {
  const wrap = document.createElement('div');
  wrap.className = 'wfc-wrap';

  const board = document.createElement('div');
  board.className = 'wfc-board';

  const canvas = document.createElement('canvas');
  canvas.className = 'wfc-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');

  // Detached SVG path sampler for uniform discrete dot placement along orthogonal rounded curves
  const svgNS = 'http://www.w3.org/2000/svg';
  const sampler = document.createElementNS(svgNS, 'path');

  const j1El = document.createElement('div');
  j1El.className = 'wfc-junction';
  j1El.setAttribute('aria-hidden', 'true');
  j1El.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';

  const j2El = document.createElement('div');
  j2El.className = 'wfc-junction is-fork';
  j2El.setAttribute('aria-hidden', 'true');
  j2El.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg>';

  const foot = document.createElement('div');
  foot.className = 'wfc-foot';
  foot.innerHTML = `
    <div class="wfc-foot-step">
      <span class="wfc-foot-tag">Brief</span>
      <span class="wfc-foot-text">Client goals, audience, and the look and tone they have in mind.</span>
    </div>
    <span class="wfc-foot-hint">Click any node for details</span>
  `;

  board.append(canvas, j1El, j2El);

  const nodeEls = new Map<NodeId, HTMLElement>();
  for (const spec of WORKFLOW_NODES) {
    const tmp = document.createElement('div');
    tmp.innerHTML = renderNodeMarkup(spec);
    const el = tmp.firstElementChild as HTMLElement;
    board.append(el);
    nodeEls.set(spec.id, el);
  }

  wrap.append(board, foot);
  host.innerHTML = '';
  host.append(wrap);

  interface EdgeGeom {
    def: EdgeDef;
    dots: Float32Array;
    count: number;
    pts: Float32Array;
    ptCount: number;
    usableLen: number;
    len: number;
  }

  const edgesGeom: EdgeGeom[] = EDGES.map((def) => ({
    def,
    dots: new Float32Array(0),
    count: 0,
    pts: new Float32Array(0),
    ptCount: 0,
    usableLen: 1,
    len: 1,
  }));
  const edgeGeomById = new Map<string, EdgeGeom>(edgesGeom.map((e) => [e.def.id, e]));

  interface EdgeWindow {
    start: number;
    dur: number;
  }
  const edgeSchedule = new Map<string, EdgeWindow>();
  const nodeArrive = new Map<NodeId, number>();
  const nodeWindow = new Map<NodeId, [number, number]>();
  let j1Arrive = 0;
  let j2Arrive = 0;
  let totalCycleMs = 8000;

  const footTag = foot.querySelector<HTMLElement>('.wfc-foot-tag')!;
  const footText = foot.querySelector<HTMLElement>('.wfc-foot-text')!;

  let forceWidth: number | null = options.forceWidth ?? null;
  let paused = false;
  let inView = true;
  let pageVisible = !document.hidden;
  let mode: LayoutMode = 'wide';
  let focusedNode: NodeId | null = null;
  let j1Pt: Pt = { x: 0, y: 0 };
  let j2Pt: Pt = { x: 0, y: 0 };
  let corridor1Y = 0;
  let corridor2Y = 0;
  let mobileSubRowTop = 0;
  const boxes = new Map<NodeId, Box>();

  const notify = () => options.onStateChange?.({ paused, mode });

  const MIN_BOARD_W = 280;
  const boardWidth = () =>
    Math.max(MIN_BOARD_W, Math.round((forceWidth ?? wrap.clientWidth) || MIN_BOARD_W));

  function measureNodeHeights(): Record<NodeId, number> {
    const heights = {} as Record<NodeId, number>;
    for (const [id, el] of nodeEls) {
      heights[id] = el.offsetHeight || 88;
    }
    return heights;
  }

  function layoutNodes() {
    const prevMode = mode;
    const availableW = boardWidth();
    mode = availableW >= 1000 ? 'wide' : availableW >= 720 ? 'medium' : 'mobile';
    wrap.dataset.mode = mode;
    const w = mode === 'mobile' ? Math.min(availableW, 440) : availableW;

    // Set card & bubble sizes first so scrollHeight reflects final line wrapping
    let mainW = 190;
    let subD = 110;
    let padX = 24;
    let gapX = 36;
    let forkGap = 56;
    let routeW = 150;
    const leftGutter = mode === 'wide' ? 28 : 24;
    const rightGutter = mode === 'wide' ? 28 : 26;

    if (mode === 'wide') {
      gapX = Math.max(28, Math.min(54, Math.round((w - leftGutter - rightGutter) * 0.036)));
      forkGap = Math.max(54, gapX + 18);
      mainW = Math.max(176, Math.floor((w - leftGutter - rightGutter - gapX * 2 - forkGap) / 4));
      subD = Math.min(118, Math.max(106, Math.round(mainW * 0.44)));
    } else if (mode === 'medium') {
      gapX = Math.max(24, Math.min(40, Math.round((w - leftGutter - rightGutter) * 0.045)));
      mainW = Math.max(180, Math.floor((w - leftGutter - rightGutter - gapX * 2) / 3));
      subD = 104;
    } else {
      padX = w >= 360 ? 20 : 16;
      mainW = Math.max(248, w - padX * 2);
      subD = w >= 360 ? 94 : 80;
      routeW = Math.floor((mainW - 12) / 2);
    }

    for (const [id, el] of nodeEls) {
      const spec = NODE_MAP.get(id)!;
      if (spec.kind === 'sub') {
        el.style.width = `${subD}px`;
        el.style.height = `${subD}px`;
      } else if (mode === 'mobile' && (id === 'sent-to-dev' || id === 'ship')) {
        el.style.width = `${routeW}px`;
        el.style.height = '';
      } else {
        el.style.width = `${mainW}px`;
        el.style.height = '';
      }
    }

    const h = measureNodeHeights();
    const padTop = mode === 'mobile' ? 24 : 28;
    const padBottom = mode === 'mobile' ? 24 : 28;

    if (mode === 'wide') {
      const row1Gap = Math.floor((w - leftGutter - rightGutter - mainW * 4) / 3);
      const row1Ids: NodeId[] = ['brief', 'direction', 'system', 'prototype'];
      const row1H = Math.max(...row1Ids.map((id) => h[id]));
      row1Ids.forEach((id, i) => {
        boxes.set(id, { x: leftGutter + i * (mainW + row1Gap), y: padTop, w: mainW, h: h[id] });
      });

      const dirBox = boxes.get('direction')!;
      const dirCenterX = Math.round(dirBox.x + dirBox.w / 2);
      const subGap = 24;
      const subRowW = subD * 3 + subGap * 2;
      const subStartX = Math.round(Math.max(leftGutter, Math.min(w - rightGutter - subRowW, dirCenterX - subRowW / 2)));
      const subTop = padTop + row1H + 62;
      (['context', 'assets', 'motion'] as NodeId[]).forEach((id, i) => {
        boxes.set(id, { x: subStartX + i * (subD + subGap), y: subTop, w: subD, h: subD });
      });

      j1Pt = { x: dirCenterX, y: padTop + row1H + 28 };
      corridor1Y = subTop + subD + 30;

      const row2Top = corridor1Y + 30;
      const routeX = w - rightGutter - mainW;
      const routeGapY = 16;
      const devY = row2Top;
      const shipY = devY + h['sent-to-dev'] + routeGapY;
      boxes.set('sent-to-dev', { x: routeX, y: devY, w: mainW, h: h['sent-to-dev'] });
      boxes.set('ship', { x: routeX, y: shipY, w: mainW, h: h.ship });

      const stackH = h['sent-to-dev'] + routeGapY + h.ship;
      const row2CenterY = row2Top + stackH / 2;
      const row2SpineIds: NodeId[] = ['review', 'fix', 'final-approval'];
      row2SpineIds.forEach((id, i) => {
        boxes.set(id, {
          x: leftGutter + i * (mainW + gapX),
          y: Math.max(row2Top, Math.round(row2CenterY - h[id] / 2)),
          w: mainW,
          h: h[id],
        });
      });

      const appBox = boxes.get('final-approval')!;
      j2Pt = {
        x: Math.round((appBox.x + appBox.w + routeX) / 2),
        y: Math.round(appBox.y + appBox.h / 2),
      };

      const maxRow2Bottom = Math.max(shipY + h.ship, ...row2SpineIds.map((id) => boxes.get(id)!.y + h[id]));
      board.style.height = `${Math.ceil(maxRow2Bottom + padBottom)}px`;
    } else if (mode === 'medium') {
      const colX = (i: number) => leftGutter + i * (mainW + gapX);
      const row1Ids: NodeId[] = ['brief', 'direction', 'system'];
      const row1H = Math.max(...row1Ids.map((id) => h[id]));
      row1Ids.forEach((id, i) => {
        boxes.set(id, { x: colX(i), y: padTop, w: mainW, h: h[id] });
      });

      const dirBox = boxes.get('direction')!;
      const dirCenterX = Math.round(dirBox.x + dirBox.w / 2);
      const subGap = 24;
      const subRowW = subD * 3 + subGap * 2;
      const subStartX = Math.round(Math.max(leftGutter, Math.min(w - rightGutter - subRowW, dirCenterX - subRowW / 2)));
      const subTop = padTop + row1H + 60;
      (['context', 'assets', 'motion'] as NodeId[]).forEach((id, i) => {
        boxes.set(id, { x: subStartX + i * (subD + subGap), y: subTop, w: subD, h: subD });
      });

      j1Pt = { x: dirCenterX, y: padTop + row1H + 28 };
      corridor1Y = subTop + subD + 28;

      const row2Top = corridor1Y + 28;
      const row2Ids: NodeId[] = ['prototype', 'review', 'fix'];
      const row2H = Math.max(...row2Ids.map((id) => h[id]));
      row2Ids.forEach((id, i) => {
        boxes.set(id, { x: colX(i), y: row2Top, w: mainW, h: h[id] });
      });

      corridor2Y = row2Top + row2H + 28;

      const row3Top = corridor2Y + 28;
      const routeX = colX(2);
      const routeGapY = 16;
      const devY = row3Top;
      const shipY = devY + h['sent-to-dev'] + routeGapY;
      boxes.set('sent-to-dev', { x: routeX, y: devY, w: mainW, h: h['sent-to-dev'] });
      boxes.set('ship', { x: routeX, y: shipY, w: mainW, h: h.ship });

      const stackH = h['sent-to-dev'] + routeGapY + h.ship;
      const appY = Math.max(row3Top, Math.round(row3Top + stackH / 2 - h['final-approval'] / 2));
      boxes.set('final-approval', { x: colX(0), y: appY, w: mainW, h: h['final-approval'] });

      j2Pt = {
        x: Math.round((colX(0) + mainW + routeX) / 2),
        y: Math.round(appY + h['final-approval'] / 2),
      };

      const maxRow3Bottom = Math.max(shipY + h.ship, appY + h['final-approval']);
      board.style.height = `${Math.ceil(maxRow3Bottom + padBottom)}px`;
    } else {
      const startX = Math.round((w - mainW) / 2);
      let y = padTop;
      const gapY = 28;

      const place = (id: NodeId, x: number, width: number, height: number) => {
        boxes.set(id, { x, y, w: width, h: height });
        y += height;
      };

      place('brief', startX, mainW, h.brief);
      y += gapY;
      place('direction', startX, mainW, h.direction);
      const dirBottom = y;

      const subGap = w >= 360 ? 14 : 10;
      const subRowW = subD * 3 + subGap * 2;
      const subStartX = startX + mainW - subRowW;
      const subTop = dirBottom + 56;
      mobileSubRowTop = subTop;
      (['context', 'assets', 'motion'] as NodeId[]).forEach((id, i) => {
        boxes.set(id, { x: subStartX + i * (subD + subGap), y: subTop, w: subD, h: subD });
      });

      j1Pt = { x: Math.round(subStartX + subRowW / 2), y: dirBottom + 24 };
      y = subTop + subD + 28;

      place('system', startX, mainW, h.system);
      y += gapY;
      place('prototype', startX, mainW, h.prototype);
      y += gapY;
      place('review', startX, mainW, h.review);
      y += gapY;
      place('fix', startX, mainW, h.fix);
      y += gapY;
      place('final-approval', startX, mainW, h['final-approval']);

      j2Pt = { x: Math.round(startX + mainW / 2), y: y + 24 };
      const routeTop = y + 54;
      boxes.set('sent-to-dev', { x: startX, y: routeTop, w: routeW, h: h['sent-to-dev'] });
      boxes.set('ship', { x: startX + mainW - routeW, y: routeTop, w: routeW, h: h.ship });

      const bottomY = routeTop + Math.max(h['sent-to-dev'], h.ship);
      board.style.height = `${Math.ceil(bottomY + padBottom)}px`;
    }

    for (const [id, b] of boxes) {
      const el = nodeEls.get(id)!;
      el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0)`;
    }

    recomputeJunctionsAndPaths(w, parseFloat(board.style.height) || 360);
    if (mode !== prevMode) notify();
  }

  let canvasW = 300;
  let canvasH = 300;
  let dpr = 1;

  function buildSchedule() {
    const durOf = (id: string) => {
      const len = edgeGeomById.get(id)?.len ?? 60;
      return Math.max(280, Math.min(920, (len / SPEED_PX_S) * 1000));
    };

    const dBriefDir = durOf('brief-dir');
    const dDirSys = durOf('dir-sys');
    const dSysPro = durOf('sys-pro');
    const dProRev = durOf('pro-rev');
    const dRevFix = durOf('rev-fix');
    const dFixApp = durOf('fix-app');
    const dAppJ2 = durOf('app-j2');
    const dJ2Dev = durOf('j2-dev');
    const dJ2Ship = durOf('j2-ship');

    const dDirJ1 = durOf('dir-j1');
    const dJ1Ctx = durOf('j1-ctx');
    const dJ1Ast = durOf('j1-ast');
    const dJ1Mot = durOf('j1-mot');

    const tBrief = 0;
    const sBriefDir = tBrief + 240;
    const tDir = sBriefDir + dBriefDir;

    // Simultaneous split from Direction -> System (main spine) AND Direction -> j1 -> sub-process bubbles
    const sSplit = tDir + 240;

    const tSys = sSplit + dDirSys;
    const sSysPro = tSys + 240;
    const tPro = sSysPro + dSysPro;
    const sProRev = tPro + 240;
    const tRev = sProRev + dProRev;
    const sRevFix = tRev + 240;
    const tFix = sRevFix + dRevFix;
    const sFixApp = tFix + 240;
    const tApp = sFixApp + dFixApp;
    const sAppJ2 = tApp + 240;

    j2Arrive = sAppJ2 + dAppJ2;
    const tDev = j2Arrive + dJ2Dev;
    const tShip = j2Arrive + dJ2Ship;

    j1Arrive = sSplit + dDirJ1;
    const sJ1Ctx = j1Arrive;
    const sJ1Ast = j1Arrive + 75;
    const sJ1Mot = j1Arrive + 150;
    const tCtx = sJ1Ctx + dJ1Ctx;
    const tAst = sJ1Ast + dJ1Ast;
    const tMot = sJ1Mot + dJ1Mot;

    totalCycleMs = Math.max(tDev + 900, tShip + 900, tMot + 700);

    edgeSchedule.set('brief-dir', { start: sBriefDir, dur: dBriefDir });
    edgeSchedule.set('dir-sys', { start: sSplit, dur: dDirSys });
    edgeSchedule.set('sys-pro', { start: sSysPro, dur: dSysPro });
    edgeSchedule.set('pro-rev', { start: sProRev, dur: dProRev });
    edgeSchedule.set('rev-fix', { start: sRevFix, dur: dRevFix });
    edgeSchedule.set('fix-app', { start: sFixApp, dur: dFixApp });
    edgeSchedule.set('app-j2', { start: sAppJ2, dur: dAppJ2 });
    edgeSchedule.set('j2-dev', { start: j2Arrive, dur: dJ2Dev });
    edgeSchedule.set('j2-ship', { start: j2Arrive, dur: dJ2Ship });

    edgeSchedule.set('dir-j1', { start: sSplit, dur: dDirJ1 });
    edgeSchedule.set('j1-ctx', { start: sJ1Ctx, dur: dJ1Ctx });
    edgeSchedule.set('j1-ast', { start: sJ1Ast, dur: dJ1Ast });
    edgeSchedule.set('j1-mot', { start: sJ1Mot, dur: dJ1Mot });

    nodeArrive.set('brief', tBrief);
    nodeArrive.set('direction', tDir);
    nodeArrive.set('context', tCtx);
    nodeArrive.set('assets', tAst);
    nodeArrive.set('motion', tMot);
    nodeArrive.set('system', tSys);
    nodeArrive.set('prototype', tPro);
    nodeArrive.set('review', tRev);
    nodeArrive.set('fix', tFix);
    nodeArrive.set('final-approval', tApp);
    nodeArrive.set('sent-to-dev', tDev);
    nodeArrive.set('ship', tShip);

    nodeWindow.set('brief', [tBrief, sBriefDir + 120]);
    nodeWindow.set('direction', [tDir, sSplit + 120]);
    nodeWindow.set('context', [tCtx, tCtx + 620]);
    nodeWindow.set('assets', [tAst, tAst + 620]);
    nodeWindow.set('motion', [tMot, tMot + 620]);
    nodeWindow.set('system', [tSys, sSysPro + 120]);
    nodeWindow.set('prototype', [tPro, sProRev + 120]);
    nodeWindow.set('review', [tRev, sRevFix + 120]);
    nodeWindow.set('fix', [tFix, sFixApp + 120]);
    nodeWindow.set('final-approval', [tApp, sAppJ2 + 120]);
    nodeWindow.set('sent-to-dev', [tDev, totalCycleMs]);
    nodeWindow.set('ship', [tShip, totalCycleMs]);
  }

  function recomputeJunctionsAndPaths(boardW: number, boardH: number) {
    j1El.style.transform = `translate3d(${j1Pt.x}px, ${j1Pt.y}px, 0)`;
    j2El.style.transform = `translate3d(${j2Pt.x}px, ${j2Pt.y}px, 0)`;

    canvasW = Math.max(1, board.clientWidth || boardW);
    canvasH = Math.max(1, board.clientHeight || boardH);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const pxW = Math.round(canvasW * dpr);
    const pxH = Math.round(canvasH * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    for (const edge of edgesGeom) {
      const { d } = buildEdgeGeometry(edge.def);
      sampler.setAttribute('d', d);
      const total = sampler.getTotalLength() || 1;
      edge.len = total;

      const trimStart = edge.def.from === 'j1' || edge.def.from === 'j2' ? 14 : total < 44 ? Math.min(5, total * 0.14) : 6;
      const trimEnd = edge.def.to === 'j1' || edge.def.to === 'j2' ? 14 : total < 44 ? Math.min(5, total * 0.14) : 6;
      const usable = Math.max(0, total - trimStart - trimEnd);
      edge.usableLen = usable;

      if (edge.def.kind === 'main') {
        if (usable <= 2) {
          const mid = sampler.getPointAtLength(total * 0.5);
          edge.dots = new Float32Array([mid.x, mid.y]);
          edge.count = 1;
        } else {
          const count = Math.max(3, Math.floor(usable / DOT_SPACING) + 1);
          const dots = new Float32Array(count * 2);
          for (let i = 0; i < count; i++) {
            const dist = trimStart + (usable * i) / (count - 1);
            const pt = sampler.getPointAtLength(dist);
            dots[i * 2] = pt.x;
            dots[i * 2 + 1] = pt.y;
          }
          edge.dots = dots;
          edge.count = count;
        }
        edge.pts = new Float32Array(0);
        edge.ptCount = 0;
      } else {
        const ptCount = Math.max(2, Math.floor(usable / SUB_SAMPLE_STEP) + 1);
        const pts = new Float32Array(ptCount * 2);
        for (let i = 0; i < ptCount; i++) {
          const dist = ptCount === 1 ? total * 0.5 : trimStart + (usable * i) / (ptCount - 1);
          const pt = sampler.getPointAtLength(dist);
          pts[i * 2] = pt.x;
          pts[i * 2 + 1] = pt.y;
        }
        edge.pts = pts;
        edge.ptCount = ptCount;
        edge.dots = new Float32Array(0);
        edge.count = 0;
      }
    }

    buildSchedule();
    if (paused || motion.reduced()) {
      drawCanvas(-1);
    }
  }

  function buildEdgeGeometry(def: EdgeDef): { d: string; p1: Pt; p2: Pt } {
    // Crisp orthogonal circuit paths
    if (mode === 'wide' || mode === 'medium') {
      if (def.from === 'direction' && def.to === 'j1') {
        const p1 = anchor(boxes.get('direction')!, 'bottom');
        return { d: roundedOrthoPath([p1, j1Pt], 10), p1, p2: j1Pt };
      }
      if (def.from === 'j1' && (def.to === 'context' || def.to === 'assets' || def.to === 'motion')) {
        const p2 = anchor(boxes.get(def.to)!, 'top');
        const midY = Math.round((j1Pt.y + p2.y) / 2);
        return {
          d: roundedOrthoPath([j1Pt, { x: j1Pt.x, y: midY }, { x: p2.x, y: midY }, p2], 12),
          p1: j1Pt,
          p2,
        };
      }
      if (
        (mode === 'wide' && def.id === 'pro-rev') ||
        (mode === 'medium' && (def.id === 'sys-pro' || def.id === 'fix-app'))
      ) {
        const p1 = anchor(boxes.get(def.from as NodeId)!, 'right');
        const p2 = anchor(boxes.get(def.to as NodeId)!, 'left');
        const rightRail = boardWidth() - 12;
        const leftRail = 12;
        const cy = Math.round(def.id === 'fix-app' ? corridor2Y : corridor1Y);
        return {
          d: roundedOrthoPath(
            [p1, { x: rightRail, y: p1.y }, { x: rightRail, y: cy }, { x: leftRail, y: cy }, { x: leftRail, y: p2.y }, p2],
            14,
          ),
          p1,
          p2,
        };
      }
      if (def.from === 'final-approval' && def.to === 'j2') {
        const p1 = anchor(boxes.get('final-approval')!, 'right');
        return { d: roundedOrthoPath([p1, j2Pt], 10), p1, p2: j2Pt };
      }
      if (def.from === 'j2' && (def.to === 'sent-to-dev' || def.to === 'ship')) {
        const devBox = boxes.get('sent-to-dev')!;
        const p2 = anchor(boxes.get(def.to)!, 'left');
        const midX = Math.round((j2Pt.x + devBox.x) / 2);
        return {
          d: roundedOrthoPath([j2Pt, { x: midX, y: j2Pt.y }, { x: midX, y: p2.y }, p2], 12),
          p1: j2Pt,
          p2,
        };
      }
      const a = boxes.get(def.from as NodeId)!;
      const b = boxes.get(def.to as NodeId)!;
      const p1 = anchor(a, 'right');
      const p2 = anchor(b, 'left');
      const midX = Math.round((p1.x + p2.x) / 2);
      return {
        d: roundedOrthoPath([p1, { x: midX, y: p1.y }, { x: midX, y: p2.y }, p2], 10),
        p1,
        p2,
      };
    }

    // Mobile vertical mode: dedicated left dotted lane for Direction -> System; dashed fork on right for bubbles; 2-route bottom fork
    if (def.from === 'direction' && def.to === 'system') {
      const dir = boxes.get('direction')!;
      const sys = boxes.get('system')!;
      const laneX = Math.round(dir.x + (mobileSubRowTop > 0 && dir.w <= 290 ? 12 : 14));
      const p1 = { x: laneX, y: dir.y + dir.h };
      const p2 = { x: laneX, y: sys.y };
      return { d: roundedOrthoPath([p1, p2], 10), p1, p2 };
    }
    if (def.from === 'direction' && def.to === 'j1') {
      const dir = boxes.get('direction')!;
      const p1 = { x: j1Pt.x, y: dir.y + dir.h };
      return { d: roundedOrthoPath([p1, j1Pt], 10), p1, p2: j1Pt };
    }
    if (def.from === 'j1' && (def.to === 'context' || def.to === 'assets' || def.to === 'motion')) {
      const p2 = anchor(boxes.get(def.to)!, 'top');
      const midY = Math.round((j1Pt.y + p2.y) / 2);
      return {
        d: roundedOrthoPath([j1Pt, { x: j1Pt.x, y: midY }, { x: p2.x, y: midY }, p2], 12),
        p1: j1Pt,
        p2,
      };
    }
    if (def.from === 'final-approval' && def.to === 'j2') {
      const p1 = anchor(boxes.get('final-approval')!, 'bottom');
      return { d: roundedOrthoPath([p1, j2Pt], 10), p1, p2: j2Pt };
    }
    if (def.from === 'j2' && (def.to === 'sent-to-dev' || def.to === 'ship')) {
      const p2 = anchor(boxes.get(def.to)!, 'top');
      const midY = Math.round((j2Pt.y + p2.y) / 2);
      return {
        d: roundedOrthoPath([j2Pt, { x: j2Pt.x, y: midY }, { x: p2.x, y: midY }, p2], 12),
        p1: j2Pt,
        p2,
      };
    }
    const a = boxes.get(def.from as NodeId)!;
    const b = boxes.get(def.to as NodeId)!;
    const p1 = anchor(a, 'bottom');
    const p2 = anchor(b, 'top');
    return { d: roundedOrthoPath([p1, p2], 10), p1, p2 };
  }

  // ---- Animation & pulse loop ---------------------------------------------------------------------------------------

  let raf = 0;
  let startTs = 0;
  let activeFootId: NodeId = 'brief';

  function updateFoot(id: NodeId) {
    if (id === activeFootId) return;
    activeFootId = id;
    const spec = NODE_MAP.get(id)!;
    footTag.textContent = spec.title;
    footText.textContent = spec.description;
  }

  function drawCanvas(elapsed: number) {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvasW, canvasH);

    // 1A. Main spine: batch-draw resting discrete OpenBot-style dots
    ctx.fillStyle = 'rgba(236, 232, 223, 0.22)';
    ctx.beginPath();
    for (const edge of edgesGeom) {
      if (edge.def.kind !== 'main') continue;
      const { dots, count } = edge;
      for (let i = 0; i < count; i++) {
        const x = dots[i * 2];
        const y = dots[i * 2 + 1];
        ctx.moveTo(x + BASE_DOT_R, y);
        ctx.arc(x, y, BASE_DOT_R, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    // 1B. Sub-process branch: delicate dashed hairline to differentiate from main spine
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(228, 207, 159, 0.24)';
    ctx.beginPath();
    for (const edge of edgesGeom) {
      if (edge.def.kind !== 'sub' || edge.ptCount < 2) continue;
      ctx.moveTo(edge.pts[0], edge.pts[1]);
      for (let i = 1; i < edge.ptCount; i++) {
        ctx.lineTo(edge.pts[i * 2], edge.pts[i * 2 + 1]);
      }
    }
    ctx.stroke();
    ctx.restore();

    if (elapsed < 0) return;

    // 2. Active pulses (main = discrete bead wave; sub = smooth luminous fine trail + spark)
    for (const edge of edgesGeom) {
      const win = edgeSchedule.get(edge.def.id);
      if (!win) continue;

      if (edge.def.kind === 'main') {
        if (edge.count === 0) continue;
        const s = (elapsed - win.start) / win.dur;
        if (s < 0 || s > 1 + PULSE_TAIL / edge.count) continue;

        const head = s * (edge.count - 1);
        for (let k = 0; k <= PULSE_TAIL; k++) {
          const idx = Math.floor(head) - k;
          if (idx < 0 || idx >= edge.count) continue;
          const h = Math.max(0, Math.min(1, 1 - (head - idx) / (PULSE_TAIL + 1)));
          if (h <= 0.01) continue;

          const x = edge.dots[idx * 2];
          const y = edge.dots[idx * 2 + 1];
          const dotR = BASE_DOT_R * (1 + 0.65 * h);

          if (h > 0.35) {
            ctx.fillStyle = `rgba(228, 207, 159, ${(0.2 * h).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, dotR * 2.0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = `rgba(228, 207, 159, ${h.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, dotR, 0, Math.PI * 2);
          ctx.fill();

          if (k === 0) {
            ctx.fillStyle = `rgba(255, 253, 245, ${h.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, BASE_DOT_R * 0.72, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        if (edge.ptCount < 2) continue;
        const s = (elapsed - win.start) / win.dur;
        if (s < 0 || s > 1) continue;

        const headIdxF = s * (edge.ptCount - 1);
        const tailSpanPts = Math.max(2, Math.round(26 / SUB_SAMPLE_STEP));
        const startIdx = Math.max(0, Math.floor(headIdxF - tailSpanPts));
        const endIdx = Math.min(edge.ptCount - 1, Math.floor(headIdxF));
        const frac = headIdxF - endIdx;
        const hx =
          endIdx < edge.ptCount - 1
            ? edge.pts[endIdx * 2] + (edge.pts[(endIdx + 1) * 2] - edge.pts[endIdx * 2]) * frac
            : edge.pts[endIdx * 2];
        const hy =
          endIdx < edge.ptCount - 1
            ? edge.pts[endIdx * 2 + 1] + (edge.pts[(endIdx + 1) * 2 + 1] - edge.pts[endIdx * 2 + 1]) * frac
            : edge.pts[endIdx * 2 + 1];

        const tx = edge.pts[startIdx * 2];
        const ty = edge.pts[startIdx * 2 + 1];
        const grad = ctx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, 'rgba(228, 207, 159, 0.08)');
        grad.addColorStop(1, 'rgba(228, 207, 159, 0.88)');

        ctx.save();
        ctx.setLineDash([]);
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        for (let i = startIdx + 1; i <= endIdx; i++) {
          ctx.lineTo(edge.pts[i * 2], edge.pts[i * 2 + 1]);
        }
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.fillStyle = 'rgba(228, 207, 159, 0.92)';
        ctx.beginPath();
        ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 253, 245, 0.95)';
        ctx.beginPath();
        ctx.arc(hx, hy, 1.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. easeOutCubic arrival ring pulses on nodes and junction
    for (const [id, tArrive] of nodeArrive) {
      const dt = elapsed - tArrive;
      if (dt < 0 || dt > NODE_RING_MS) continue;
      const b = boxes.get(id);
      if (!b) continue;
      const n = dt / NODE_RING_MS;
      const expand = 11 * easeOutCubic(n);
      const alpha = (id === 'ship' ? 0.5 : 0.45) * (1 - n);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle =
        id === 'ship'
          ? `rgba(126, 226, 168, ${alpha.toFixed(3)})`
          : `rgba(228, 207, 159, ${alpha.toFixed(3)})`;
      if (NODE_MAP.get(id)?.kind === 'sub') {
        ctx.beginPath();
        ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + expand, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        roundRectPath(ctx, b.x - expand, b.y - expand, b.w + expand * 2, b.h + expand * 2, 14 + expand * 0.5);
        ctx.stroke();
      }
    }

    const dtJ1 = elapsed - j1Arrive;
    if (dtJ1 >= 0 && dtJ1 <= JUNCTION_RING_MS) {
      const n = dtJ1 / JUNCTION_RING_MS;
      const r = 12 + 13 * easeOutCubic(n);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = `rgba(228, 207, 159, ${(0.5 * (1 - n)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(j1Pt.x, j1Pt.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const dtJ2 = elapsed - j2Arrive;
    if (dtJ2 >= 0 && dtJ2 <= JUNCTION_RING_MS) {
      const n = dtJ2 / JUNCTION_RING_MS;
      const r = 12 + 13 * easeOutCubic(n);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = `rgba(228, 207, 159, ${(0.5 * (1 - n)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(j2Pt.x, j2Pt.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function renderFrame(ts: number) {
    if (!startTs) startTs = ts;
    const reduced = motion.reduced();

    if (reduced || paused) {
      drawCanvas(-1);
      j1El.classList.remove('is-lit');
      j2El.classList.remove('is-lit');
      const target = focusedNode ?? 'brief';
      for (const [id, el] of nodeEls) el.classList.toggle('is-active', id === target);
      updateFoot(target);
      raf = 0;
      return;
    }

    const elapsed = (ts - startTs) % totalCycleMs;
    drawCanvas(elapsed);

    j1El.classList.toggle('is-lit', elapsed >= j1Arrive && elapsed <= j1Arrive + JUNCTION_RING_MS);
    j2El.classList.toggle('is-lit', elapsed >= j2Arrive && elapsed <= j2Arrive + JUNCTION_RING_MS);

    for (const [id, el] of nodeEls) {
      const [w0, w1] = nodeWindow.get(id) ?? [0, 0];
      const lit = focusedNode === id || (elapsed >= w0 && elapsed <= w1);
      el.classList.toggle('is-active', lit);
    }

    let currentFoot: NodeId | null = focusedNode;
    if (!currentFoot) {
      for (const id of MAIN_NODES) {
        const [w0, w1] = nodeWindow.get(id) ?? [0, 0];
        if (elapsed >= w0 && elapsed <= w1) currentFoot = id;
      }
    }
    if (currentFoot) updateFoot(currentFoot);

    raf = requestAnimationFrame(renderFrame);
  }

  function ensureLoop() {
    if (!inView || !pageVisible) {
      cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    if (!raf && !paused && !motion.reduced()) {
      raf = requestAnimationFrame(renderFrame);
    } else if ((paused || motion.reduced()) && !raf) {
      renderFrame(performance.now());
    }
  }

  // ---- Click-to-expand --------------------------------------------------------------------------------------------

  function toggleNode(id: NodeId) {
    const spec = NODE_MAP.get(id)!;
    if (spec.kind === 'sub') {
      focusedNode = focusedNode === id ? null : id;
      updateFoot(id);
      sfx.play('detent', { rate: 1.04, volume: 0.45 });
      return;
    }
    const el = nodeEls.get(id)!;
    const nextOpen = !el.classList.contains('is-open');
    el.classList.toggle('is-open', nextOpen);
    el.setAttribute('aria-expanded', String(nextOpen));
    focusedNode = nextOpen ? id : null;
    updateFoot(id);
    sfx.play('detent', { rate: nextOpen ? 1.08 : 0.94, volume: 0.55 });
    // Re-run layout immediately + after transition settles
    layoutNodes();
    window.setTimeout(layoutNodes, 250);
  }

  const off = new AbortController();
  const sig = { signal: off.signal };

  for (const [id, el] of nodeEls) {
    el.addEventListener('click', () => toggleNode(id), sig);

    el.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleNode(id);
        }
      },
      sig,
    );
  }

  let lastSig = '';
  let roRaf = 0;
  const syncLayout = () => {
    const w = boardWidth();
    let hSum = 0;
    for (const [, el] of nodeEls) hSum += el.offsetHeight;
    const nextSig = `${w}:${hSum}`;
    if (nextSig !== lastSig) {
      lastSig = nextSig;
      layoutNodes();
    }
  };
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(roRaf);
    roRaf = requestAnimationFrame(syncLayout);
  });
  ro.observe(wrap);
  window.addEventListener('resize', syncLayout, sig);

  const io = new IntersectionObserver(
    (entries) => {
      const nextInView = entries.some((e) => e.isIntersecting);
      if (nextInView === inView) return;
      inView = nextInView;
      if (inView) {
        layoutNodes();
        ensureLoop();
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { threshold: 0.01 },
  );
  io.observe(wrap);

  document.addEventListener(
    'visibilitychange',
    () => {
      pageVisible = !document.hidden;
      if (!pageVisible) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        ensureLoop();
      }
    },
    sig,
  );

  const unsubMotion = motion.subscribe(() => {
    if (motion.reduced()) {
      cancelAnimationFrame(raf);
      raf = 0;
      renderFrame(performance.now());
    } else {
      ensureLoop();
    }
  });

  void document.fonts?.ready.then(() => layoutNodes());
  layoutNodes();
  ensureLoop();
  notify();

  return {
    setForceWidth(w) {
      forceWidth = w;
      layoutNodes();
      notify();
    },
    setPaused(next) {
      paused = next;
      if (paused) {
        cancelAnimationFrame(raf);
        raf = 0;
        renderFrame(performance.now());
      } else {
        ensureLoop();
      }
      notify();
    },
    isPaused: () => paused,
    setExpandAll(open) {
      for (const [id, el] of nodeEls) {
        if (NODE_MAP.get(id)?.kind === 'sub') continue;
        el.classList.toggle('is-open', open);
        el.setAttribute('aria-expanded', String(open));
      }
      layoutNodes();
      window.setTimeout(layoutNodes, 250);
    },
    destroy() {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(roRaf);
      off.abort();
      ro.disconnect();
      io.disconnect();
      unsubMotion();
    },
  };
}
