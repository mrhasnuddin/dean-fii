// The process on the 2027 desk (docs/revamp-2027.md): a drawing on the sheet of paper under the lamp. Asked for, the sheet
// slides out from under the lamp, comes up to face you, and its steps can be pressed. On the desk it is a 3D sheet, so the
// device and the lamp can lie on it; once it is clear of them, the same drawing takes over as sharp HTML. Both are drawn from
// one list of shapes, in Dean's hand (deskHand.ts). The words are Dean's own (portfolio.ts).
import './deskPlan.css';
import gsap from 'gsap';
import * as THREE from 'three';
import { profile, type WorkflowCopy } from '../content/portfolio';
import { motion } from '../motion';
import { dice, doodle, doodleSize, signature, trace, write } from './deskHand';
import { PLACES, SHEET_Z, type Layout } from './deskLayout';

const [INK, PAPER, BLUE] = ['#1b1a18', '#efe9db', '#2243b6']; // Dean signs in blue
type Pt = [x: number, y: number];
type Shape = { d: string; line?: number; dash?: string; box?: true; ink?: string }; // a line of that width, dashed or not, or a shape filled in

/** The two arrangements: the sheet's size in drawing px and in W, the pen's widths, and where each step stands (centre; w and h, or a radius). */
const SHEETS = {
  wide: {
    px: [1200, 820], w: 1.5, names: 27, small: 22.5, logos: 1.12, turn: 34, round: 20, shake: 2.6, gap: 8,
    pen: { box: 2.9, line: 2.4, text: 2.5, small: 2.1, note: 1.9 }, dash: '11 9 8 8 13 9 9 10',
    at: {
      brief: [183, 128, 206, 112], direction: [461, 128, 206, 112], system: [739, 128, 206, 112], prototype: [1017, 128, 206, 112],
      context: [290, 318, 70], assets: [461, 318, 70], motion: [632, 318, 70],
      review: [183, 536, 206, 112], fix: [461, 536, 206, 112], 'final-approval': [739, 536, 206, 112], 'sent-to-dev': [1017, 487, 206, 80], ship: [1017, 587, 206, 80],
    } as Record<string, number[]>,
    block: 660, title: [80, 750, 50], note: [350, 708, 31, 23, 600], cell: 306, sign: [992, 672, 1.5], date: [1010, 803, 27],
  },
  tall: {
    px: [360, 698], w: 0.8, names: 18.5, small: 15.5, logos: 0.76, turn: 14, round: 12, shake: 1.5, gap: 4.5,
    pen: { box: 1.9, line: 1.6, text: 1.75, small: 1.5, note: 1.35 }, dash: '6.5 5.5 5 5 7.5 5.5 5.5 6',
    at: {
      brief: [92, 88, 148, 58], direction: [268, 88, 148, 58], context: [68, 190, 46], assets: [180, 190, 46], motion: [292, 190, 46],
      system: [92, 293, 148, 58], prototype: [268, 293, 148, 58], review: [92, 385, 148, 58], fix: [268, 385, 148, 58],
      'final-approval': [92, 489, 148, 58], 'sent-to-dev': [268, 465, 148, 44], ship: [268, 517, 148, 44],
    } as Record<string, number[]>,
    block: 554, title: [20, 42, 27], note: [20, 580, 19, 15.5, 318], cell: 0, sign: [267, 630, 0.68], date: [277, 690, 13],
  },
} as const;

const slug = (s: string) => s.toLowerCase().replaceAll(' ', '-');
const steps = (profile.workflow as WorkflowCopy).steps.flatMap((s) => [s, ...(s.subs ?? [])]).map((s) => ({ id: slug(s.title), title: s.title, text: s.text }));
const TOOLS: Record<string, string[]> = {
  context: ['mobbin', 'pinterest'], assets: ['figma', 'photoshop', 'gemini'], motion: ['gsap', 'motion'],
  system: ['claude', 'codex', 'gemini'], prototype: ['vercel', 'github', 'netlify', 'cloudflare'],
};
/** The line that leads into each step comes from this one. */
const FROM: Record<string, string> = {
  direction: 'brief', context: 'direction', assets: 'direction', motion: 'direction', system: 'direction', prototype: 'system',
  review: 'prototype', fix: 'review', 'final-approval': 'fix', 'sent-to-dev': 'final-approval', ship: 'final-approval',
};

const rounded = (pts: Pt[], r: number) => pts.map(([x, y], i) => {
  const [a, b] = [pts[i - 1], pts[i + 1]];
  if (!a || !b) return `${a ? 'L' : 'M'}${x} ${y}`;
  const to = ([px, py]: Pt) => { const l = Math.hypot(px - x, py - y), k = Math.min(r, l / 2) / l; return `${x + (px - x) * k} ${y + (py - y) * k}`; };
  return `L${to(a)}Q${x} ${y} ${to(b)}`;
}).join('');
const rect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;

function draw(layout: Layout) {
  const s = SHEETS[layout];
  const [W, H] = s.px;
  const wideOne = layout === 'wide';
  const half = (id: string) => { const [, , w, h] = s.at[id]; return h ? [w / 2, h / 2] : [w, w]; };
  const routes: Record<string, string> = {};
  const under: Shape[] = [];
  Object.entries(FROM).forEach(([id, from], i) => {
    const roll = dice(300 + i);
    const [[ax, ay], [bx, by]] = [s.at[from], s.at[id]];
    const [[aw, ah], [bw, bh]] = [half(from), half(id)];
    const g = s.gap;
    let clean: string;
    if (s.at[id].length === 3) { // three arrows fan out to the circles
      const x = ax + (wideOne ? { context: -46, assets: 0, motion: 46 } : { context: -58, assets: -46, motion: 24 })[id]!;
      const y = ay + ah + g;
      clean = `M${x} ${y}Q${bx + (x - bx) * 0.1} ${y + (by - bh - y) * 0.2} ${bx} ${by - bh - g}`;
    } else if (bx > ax && Math.abs(ay - by) < ah + bh) { // on to the right; the last step forks in two
      const y = ay + Math.sign(by - ay) * ah * 0.25;
      clean = `M${ax + aw + g} ${y}Q${ax + aw + (bx - bw - ax - aw) * 0.35} ${by} ${bx - bw - g} ${by}`;
    } else { // round to the start of the next row
      const out = !wideOne && id === 'system' ? 238 : ax; // between two of the circles, not through one
      const mid = by - bh - (wideOne ? 52 : id === 'final-approval' ? 30 : 17);
      clean = rounded([[out, ay + ah + g], [out, mid], [bx, mid], [bx, by - bh - g]], s.turn);
    }
    routes[id] = trace(clean, roll, s.shake * 0.8, { step: wideOne ? 9 : 5 });
    under.push({ d: routes[id], line: s.pen.line, dash: s.dash });
    const end = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    end.setAttribute('d', routes[id]);
    const [tip, back] = [end.getPointAtLength(1e5), end.getPointAtLength(end.getTotalLength() - s.gap * 2)];
    const way = Math.atan2(tip.y - back.y, tip.x - back.x);
    const barb = (turn: number, long: number) => `${tip.x - Math.cos(way + turn) * long} ${tip.y - Math.sin(way + turn) * long}`;
    under.push({ d: `M${barb(0.52 + roll(0.12), s.gap * 1.9)}L${tip.x} ${tip.y}L${barb(-0.52 + roll(0.12), s.gap * 1.9)}`, line: s.pen.line });
  });
  const groups = steps.map(({ id, title }, i) => {
    const roll = dice(40 + i);
    const [x, y, w, h] = s.at[id];
    const shape = h ? rect(x - w / 2, y - h / 2, w, h, s.round) : `M${x - w} ${y}a${w} ${w} 0 1 1 ${2 * w} 0a${w} ${w} 0 1 1 ${-2 * w} 0z`;
    const [size, pen] = h ? [s.names, s.pen.text] : [s.small, s.pen.small];
    const row = TOOLS[id] ?? [];
    const k = s.logos * (h ? 1 : 0.94);
    const gap = 9 * s.logos;
    const lines = [write(title, x + (id === 'review' ? size * 0.75 : 0), y + size * (row.length ? -0.18 : 0.34), size, roll, { middle: true })];
    const fills: string[] = [];
    const put = (name: string, left: number, middle: number, scale: number) => {
      const { line, fill } = doodle(name, left, middle - (doodleSize(name)[1] * scale) / 2, scale, roll);
      lines.push(line);
      fills.push(fill);
    };
    if (id === 'review') put('dean', x - size * 2.9, y, size / 20); // the eye check is Dean's own
    let left = x - (row.reduce((n, name) => n + doodleSize(name)[0] * k, 0) + gap * (row.length - 1)) / 2;
    for (const name of row) {
      put(name, left, y + size * 0.86, k);
      left += doodleSize(name)[0] * k + gap;
    }
    return [
      { d: trace(shape, roll, s.shake, { past: s.gap * 2.6 }), line: s.pen.box, box: true },
      { d: lines.join(''), line: pen },
      { d: fills.join('') },
    ].filter((o) => o.d) as Shape[];
  });
  const roll = dice(7);
  const [tx, ty, size] = s.title;
  const rule = (d: string) => ({ d: trace(d, roll, s.shake * 0.7, { step: 14 }), line: s.pen.line });
  const sheet: Shape[] = [
    rule(`M${s.gap * 4.5} ${s.block}H${W - s.gap * 4.5}`),
    ...(s.cell ? [rule(`M${s.cell} ${s.block + 22}V${H - 34}`)] : []),
    { d: write('Process', tx, ty, size, roll), line: s.pen.box * 1.15 },
    { d: signature(s.sign[0], s.sign[1], s.sign[2]), line: s.sign[2] * 2.95, ink: BLUE },
    { d: write('2026-2027', s.date[0], s.date[1], s.date[2], roll, { tilt: -0.15 }), line: s.pen.small, ink: BLUE },
  ];
  /** What a step says, in the space at the foot of the sheet. */
  const note = (i: number): Shape[] => {
    const own = dice(900 + i);
    const [nx, ny, big, small, within] = s.note;
    return [
      { d: write(steps[i].title, nx, ny, big, own), line: s.pen.text },
      { d: write(steps[i].text, nx, ny + small * 1.75, small, own, { within, lead: small * 1.42 }), line: s.pen.note },
    ];
  };
  return { s, W, H, routes, under: [...sheet, ...under], groups, note };
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const svg = (o: Shape) => `<path d="${o.d}" class="${o.box ? 'box' : o.line ? 'line' : 'solid'}"${o.line ? ` stroke-width="${o.line.toFixed(2)}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.ink ? ` style="${o.line ? 'stroke' : 'fill'}:${o.ink}"` : ''}/>`;

let drawn: ReturnType<typeof draw> | null = null;
/** The sheet on the desk and the one you read are one drawing, and a page has one arrangement: it is drawn once. */
const drawing = (layout: Layout) => (drawn ??= draw(layout));

/** The same drawing as a texture, for the sheet lying on the desk. */
export function printPlan(layout: Layout) {
  const [plan, width] = [drawing(layout), layout === 'wide' ? 1500 : 900];
  const k = width / plan.W;
  const cv = Object.assign(document.createElement('canvas'), { width, height: Math.round(plan.H * k) });
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  c.fillStyle = PAPER;
  c.fillRect(0, 0, plan.W, plan.H);
  c.lineCap = c.lineJoin = 'round';
  for (const o of [...plan.under, ...plan.groups.flat(), ...plan.note(0)]) {
    c.fillStyle = c.strokeStyle = o.ink ?? INK;
    c.lineWidth = (o.line ?? 1) * 1.5; // seen this small, thin lines turn grey
    c.setLineDash(o.dash?.split(' ').map(Number) ?? []);
    if (o.line) c.stroke(new Path2D(o.d));
    else c.fill(new Path2D(o.d));
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Where the sheet stops when it is clear of the lamp, before it comes up: x, y and turn, in desk space. */
const CLEAR: Record<Layout, [number, number, number]> = { wide: [0.3, 1.46, 0.04], tall: [-0.7, 1.74, 0.05] };

/** `desk` must be in its place. `material` shades the sheet while it lies there (desk.ts). */
export function createPlan(layout: Layout, desk: THREE.Object3D, material: THREE.ShaderMaterial) {
  const plan = drawing(layout);
  const { s, W, H } = plan;
  const px = s.w / W; // W per drawing px
  const el = document.querySelector<HTMLElement>('#plan')!;
  const face = document.createElement('div');
  face.className = `plan plan-${layout}`;
  face.style.cssText = `width:${W}px;height:${H}px;--paper:${PAPER};color:${INK}`;
  face.innerHTML = `<div class="paper"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${plan.under.map(svg).join('')}${plan.groups.map((g) => `<g class="step">${g.map(svg).join('')}</g>`).join('')}<g class="note"></g><circle class="run" r="${s.gap * 0.8}" opacity="0"/></svg></div>
    ${steps.map(({ id, title, text }) => { const [x, y, w, h = w * 2] = s.at[id]; const wide = s.at[id].length === 3 ? w * 2 : w; return `<button type="button" aria-label="${esc(`${title}: ${text}`)}" style="left:${x - wide / 2}px;top:${y - h / 2}px;width:${wide}px;height:${h}px;border-radius:${s.at[id].length === 3 ? '50%' : `${s.round}px`}"></button>`; }).join('')}`;
  el.prepend(face);
  const [groups, buttons] = [[...face.querySelectorAll('.step')], [...face.querySelectorAll('button')]];
  const [note, run] = [face.querySelector<SVGGElement>('.note')!, face.querySelector<SVGCircleElement>('.run')!];

  // The steps. Left alone, a dot runs along the lines and each step tells itself in turn; touching one stops that.
  let now = -1;
  let idle = true;
  let tour: gsap.core.Timeline | null = null;
  function select(i: number) {
    if (i === now) return;
    now = i;
    groups.forEach((g, k) => g.classList.toggle('on', k === i));
    buttons.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    note.innerHTML = plan.note(i).map(svg).join('');
  }
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  function stop() {
    tour?.kill();
    tour = null;
    run.setAttribute('opacity', '0');
  }
  function next() {
    const i = (now + 1) % steps.length;
    const route = plan.routes[steps[i].id];
    tour = gsap.timeline({ onComplete: next }).to({}, { duration: 3 });
    if (route) {
      line.setAttribute('d', route);
      const [length, at] = [line.getTotalLength(), { k: 0 }];
      tour.to(at, { k: 1, duration: Math.min(1.5, 0.35 + length / (W * 0.7)), ease: 'sine.inOut', onStart: () => run.setAttribute('opacity', '1'), onUpdate: () => {
        const p = line.getPointAtLength(at.k * length);
        run.setAttribute('cx', String(p.x));
        run.setAttribute('cy', String(p.y));
      } }).add(() => run.setAttribute('opacity', '0'));
    }
    tour.add(() => select(i));
  }
  const pick = (i: number) => {
    idle = false;
    stop();
    select(i);
  };
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) pick(i); });
    b.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) pick(i); }); // moved by a hand, not by the sheet arriving under it
  });
  select(0);

  // The sheet in 3D: lying on the desk, sliding out, coming up.
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, H * px, 20, 20), material);
  const edge = new THREE.Vector4(s.w / 2, (H * px) / 2, 0.002, 0.03);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(s.w + 0.3, H * px + 0.3), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { box: { value: edge }, much: { value: 1 } },
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec4 box; uniform float much; varying vec2 at; void main() { vec2 d = abs(at) - box.xy; float o = length(max(d, 0.)) + min(max(d.x, d.y), 0.); gl_FragColor = vec4(0., 0., 0., much * .5 * exp(-max(o, 0.) / box.w) * smoothstep(-.02, 0., o)); }',
  }));
  shadow.position.z = -0.003;
  mesh.add(shadow);
  mesh.name = 'plan';
  const turned = (a: number) => desk.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a));
  const on = (x: number, y: number, z = SHEET_Z) => desk.localToWorld(new THREE.Vector3(x, y, z));
  const [hx, hy, ha] = PLACES[layout].plan;
  const [cx, cy, ca] = CLEAR[layout];
  const [home, clear, homeQ, clearQ] = [on(hx, hy), on(cx, cy), turned(ha), turned(ca)];
  mesh.position.copy(home), mesh.quaternion.copy(homeQ); // from the start: the tap area over it is measured before the first frame
  const [end, at, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
  const [aside, off] = [clear.clone().sub(home).normalize(), on(0, 0, 1).sub(on(0, 0, 0))]; // the way it slides, and straight off the desk
  const slide = home.distanceTo(clear);
  let was = -1;
  /** Puts the sheet k of the way from the desk to the reader, and lays the HTML drawing over it once it is clear. */
  function pose(k: number, camera: THREE.PerspectiveCamera, vw: number, vh: number) {
    if (!k && !was) return;
    if (!k) {
      stop();
      idle = true;
    }
    was = k;
    const tan = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const far = Math.max((H * px) / (0.81 * tan), s.w / (0.94 * camera.aspect * tan));
    end.set(0, 0, -far).applyQuaternion(camera.quaternion).add(camera.position);
    let bend = 1;
    let up = 0; // from lying clear on the desk to facing you
    if (!k) mesh.position.copy(home), mesh.quaternion.copy(homeQ);
    else {
      // Flat along the desk until nothing lies on it, then up in one curve that sets off the way it was sliding.
      const lift = new THREE.CubicBezierCurve3(clear, clear.clone().addScaledVector(aside, 0.12).addScaledVector(off, 0.12), clear.clone().lerp(end, 0.55).addScaledVector(off, 0.3), end);
      const out = slide / (slide + lift.getLength()); // the share of the way that is the slide
      up = Math.max(0, (k - out) / (1 - out));
      if (k < out) mesh.position.lerpVectors(home, clear, k / out);
      else lift.getPointAt(up, mesh.position);
      if (k < out) mesh.quaternion.slerpQuaternions(homeQ, clearQ, THREE.MathUtils.smoothstep(k / out, 0, 1));
      else mesh.quaternion.slerpQuaternions(clearQ, camera.quaternion, THREE.MathUtils.smoothstep(up, 0, 0.9));
      const lean = Math.abs(off.dot(at.set(0, 1, 0).applyQuaternion(mesh.quaternion))) * H * px / 2 + Math.abs(off.dot(at.set(1, 0, 0).applyQuaternion(mesh.quaternion))) * s.w / 2;
      const low = off.dot(at.copy(mesh.position).sub(clear)) - lean; // its lowest corner never goes into the desk
      if (low < 0) mesh.position.addScaledVector(off, -low);
      if (k === 1) mesh.position.copy(end);
      bend = 1 - THREE.MathUtils.smoothstep(k, 0, out);
    }
    mesh.updateMatrixWorld(true);
    material.uniforms.lifted.value.set(THREE.MathUtils.smoothstep(k, 0.08, 0.18), 1 - 0.6 * k); // how far it is lit as the flat drawing is, and how strongly that is lit (desk.ts)
    material.uniforms.curl.value = bend; // flat before the flat drawing takes over
    shadow.material.uniforms.much.value = 1 - THREE.MathUtils.smoothstep(k, 0.21, 0.27);
    const shown = THREE.MathUtils.smoothstep(k, 0.21, 0.27); // by now it is above the watch and the lamp, and not yet over the device's screen, which is HTML too
    mesh.visible = shown < 1;
    face.style.opacity = String(shown);
    face.style.visibility = shown ? 'visible' : 'hidden';
    if (!shown) return;
    const e = m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld).elements;
    const col = (x: number, y: number, one: number) => { // the image of (x, y, one) in drawing px, in page px before dividing
      const [lx, ly] = [(x - (W / 2) * one) * px, ((H / 2) * one - y) * px];
      const [X, Y, Z] = [0, 1, 3].map((r) => e[r] * lx + e[4 + r] * ly + e[12 + r] * one);
      return [((X + Z) / 2) * vw, ((Z - Y) / 2) * vh, Z];
    };
    const [a, b, c] = [col(1, 0, 0), col(0, 1, 0), col(0, 0, 1)];
    const n = c[2];
    face.style.transform = k === 1
      ? `translate(${(c[0] / n).toFixed(2)}px, ${(c[1] / n).toFixed(2)}px) scale(${(a[0] / n).toFixed(5)})`
      : `matrix3d(${[a[0], a[1], 0, a[2], b[0], b[1], 0, b[2], 0, 0, n, 0, c[0], c[1], 0, n].map((v) => v / n).join()})`;
    if (k === 1 && idle && !tour && !motion.reduced()) next();
  }
  return {
    paper: face.querySelector('.paper')!, mesh, pose,
    w: W, h: H,
    /** The sheet's matrix in drawing px from its middle: what the window's light is laid on. */
    inPx: () => new THREE.Matrix4().copy(mesh.matrixWorld).scale(new THREE.Vector3(px, px, px)),
    corners: () => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => mesh.localToWorld(new THREE.Vector3((x * s.w) / 2, (y * H * px) / 2, 0))),
    /** An arrow key: the next step or the one before. */
    key(name: string) {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[name];
      if (!step) return false;
      const i = (now + step + steps.length) % steps.length;
      pick(i);
      buttons[i].focus({ preventScroll: true });
      return true;
    },
  };
}
