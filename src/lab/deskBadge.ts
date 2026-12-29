// Dean's badge on the lanyard: a small screen with two pages, on the 2027 desk. The pages are drawn here once and saved
// as two pictures by lab/desk-export.html; the page only loads those. Units: W (the device's body width = 1).
import * as THREE from 'three';
import { D_PATH, STAR_PATH } from '../brand/logo';
import { contact, emailAddress, whatsappDisplay } from '../content/contact';
import { roundedRectShape } from '../device/shapes';

export const BADGE = { w: 0.76, h: 1.1, r: 0.062, t: 0.04, slot: { w: 0.17, h: 0.044, y: 0.478 } } as const;
const W = 1024;
const H = Math.round((W * BADGE.h) / BADGE.w);
/** The lit part of the glass, the first page's panel, and the second page's: one row per way to reach him. In the picture's px. */
const LIT = { x: 36, y: 160, w: W - 72, h: H - 196, r: 48 };
const PANEL = { x: 56, y: 1010, w: W - 112, h: H - 1010 - 56, r: 30 };
const REACH = { x: 56, y: 760, w: W - 112, h: H - 760 - 56 };
const ROW = REACH.h / 3;

const SANS = '"Apfel Grotezk", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", monospace';
// https://0xdean.dev, version 2-M. Rows of 25 modules, as hex.
const QR = '1fc557f 104bf41 175b35d 175025d 175f95d 105ce41 1fd557f 0013b00 17ca67c 1daf1a2 05cb20b 1a34541 19480f7 1701c0a 16d8efb 13a9971 14e55f4 0014318 1fcb157 105a518 17523f5 1755cdf 175ce0d 1041bf9 1fd54ff'.split(' ');

type Ctx = CanvasRenderingContext2D;
const mark = (c: Ctx, x: number, y: number, size: number) => {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.fill(new Path2D(D_PATH));
  c.fill(new Path2D(STAR_PATH));
  c.restore();
};
const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
const text = (c: Ctx, s: string, x: number, y: number, font: string, fill: string) => {
  c.font = font;
  c.fillStyle = fill;
  c.fillText(s, x, y);
};
const fillBox = (c: Ctx, b: { x: number; y: number; w: number; h: number; r: number }, fill: string | CanvasGradient) => {
  box(c, b.x, b.y, b.w, b.h, b.r);
  c.fillStyle = fill;
  c.fill();
};
const blueOn = (c: Ctx, x: number, y: number, w: number, h: number, from: string, to: string) => {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
};
/** Which of the two pages is showing. */
const pages = (c: Ctx, on: number) => [0, 1].forEach((i) => fillBox(c, { x: 484 + i * 22 + (i > on ? 26 : 0), y: 216, w: i === on ? 38 : 12, h: 12, r: 6 }, i === on ? '#fff' : '#ffffff66'));
const sheet = () => {
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  return cv.getContext('2d', { willReadFrequently: true })!;
};
/** The drifting dots show where this is white, fainter where it is grey. It travels in the picture's transparency: opaque is no dots, half is dots. */
function dotsWhere(c: Ctx, hide: (m: Ctx) => void, strength = '#fff') {
  const m = sheet();
  fillBox(m, LIT, strength);
  m.filter = 'blur(9px)';
  m.fillStyle = m.strokeStyle = '#000';
  hide(m);
  const [to, from] = [c.getImageData(0, 0, W, H), m.getImageData(0, 0, W, H).data];
  for (let i = 0; i < from.length; i += 4) to.data[i + 3] = 255 - (from[i] * from[i + 3]) / 510;
  c.putImageData(to, 0, 0);
}

// Dean in the photo, traced loosely; in sevenths of a hundred across it.
const DEAN = [148, 372, 165, 320, 200, 262, 218, 232, 240, 210, 262, 185, 268, 160, 254, 142, 238, 125, 224, 98, 230, 60, 260, 32, 300, 21, 345, 30, 372, 58, 376, 100, 368, 135, 364, 160, 388, 170, 404, 178, 398, 156, 418, 134, 442, 136, 468, 158, 480, 130, 502, 132, 506, 172, 508, 214, 520, 236, 522, 262, 540, 284, 558, 314, 552, 372];

function drawFront(c: Ctx, photo: HTMLImageElement) {
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  const k = 2.2;
  const at = { x: 512 - 354 * k, y: 228 };
  const dean = (t: Ctx) => {
    t.beginPath();
    for (let i = 0; i < DEAN.length; i += 2) t.lineTo(at.x + DEAN[i] * k, at.y + DEAN[i + 1] * k);
    t.closePath();
    t.fill();
  };
  // Black and white, and the stage behind him goes dark.
  const p = sheet();
  p.filter = 'grayscale(1)';
  p.drawImage(photo, at.x, at.y, 700 * k, 700 * k);
  const only = sheet();
  only.filter = 'blur(11px)';
  only.fillStyle = '#fff';
  dean(only);
  const [px, m] = [p.getImageData(0, 0, W, H), only.getImageData(0, 0, W, H).data];
  for (let i = 0; i < m.length; i += 4) {
    const v = 255 * Math.min(1, Math.max(0, px.data[i] / 255 - 0.085) * 1.22) ** 0.94 * (m[i + 3] / 255);
    px.data[i] = v * 0.975; px.data[i + 1] = v * 0.985; px.data[i + 2] = v;
  }
  c.save();
  box(c, LIT.x, LIT.y, LIT.w, LIT.h, LIT.r);
  c.clip();
  p.putImageData(px, 0, 0);
  c.drawImage(p.canvas, 0, 0);
  c.restore();

  text(c, 'Dean Studio', 84, 240, `700 52px ${SANS}`, '#fff');
  c.fillStyle = '#7f97ff';
  mark(c, 850, 176, 100);
  pages(c, 0);

  fillBox(c, PANEL, blueOn(c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, '#3f6bff', '#2040e6'));
  text(c, 'Muhammad', 100, 1116, `700 96px ${SANS}`, '#fff');
  text(c, 'Hasnuddin', 100, 1216, `700 96px ${SANS}`, '#fff');
  c.fillStyle = '#ffffff59';
  c.fillRect(PANEL.x, 1266, PANEL.w, 3);
  c.fillRect(676, 1266, 3, PANEL.y + PANEL.h - 1266);
  text(c, 'Role', 100, 1318, `500 27px ${MONO}`, '#dbe3ff');
  text(c, 'UI/UX & Product Designer', 100, 1376, `700 42px ${SANS}`, '#fff');
  text(c, 'Site', 712, 1318, `500 27px ${MONO}`, '#dbe3ff');
  text(c, '0xdean.dev', 712, 1376, `700 42px ${SANS}`, '#fff');
  const q = { x: 744, y: 1042, s: 196 };
  fillBox(c, { x: q.x, y: q.y, w: q.s, h: q.s, r: 16 }, '#fff');
  c.fillStyle = '#0d1230';
  const d = (q.s - 28) / 25;
  QR.forEach((row, y) => {
    const bits = parseInt(row, 16).toString(2).padStart(25, '0');
    for (let x = 0; x < 25; x++) if (bits[x] === '1') c.fillRect(q.x + 14 + x * d, q.y + 14 + y * d, d + 0.4, d + 0.4);
  });
  dotsWhere(c, (t) => {
    dean(t);
    t.fillRect(LIT.x, LIT.y, LIT.w, 116);
    t.fillRect(PANEL.x - 20, PANEL.y - 6, PANEL.w + 40, H);
  });
}

function drawBack(c: Ctx) {
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  text(c, 'Dean Studio', 84, 240, `700 52px ${SANS}`, '#fff');
  pages(c, 1);
  mark(c, 40, 318, 370);
  c.lineWidth = 6;
  c.lineCap = c.lineJoin = 'round';
  [['Email', emailAddress()], ['WhatsApp', whatsappDisplay()], ['LinkedIn', contact.linkedin.label]].forEach(([label, value], i) => {
    const y = REACH.y + i * ROW;
    c.fillStyle = '#ffffff3d';
    c.fillRect(84, y - 1, W - 168, 3);
    text(c, label, 84, y + 88, `500 38px ${MONO}`, '#b9c5f5');
    text(c, value, 84, y + 168, `700 67px ${SANS}`, '#fff');
    console.assert(c.measureText(value).width < 800, 'too long for its row:', label);
    c.save();
    c.translate(W - 108, y + 76);
    c.strokeStyle = '#b9c5f5';
    c.beginPath();
    if (i) { c.moveTo(-17, 17); c.lineTo(17, -17); c.moveTo(-10, -17); c.lineTo(17, -17); c.lineTo(17, 10); } // opens
    else { c.roundRect(-8, -8, 30, 30, 7); c.moveTo(-15, 9); c.arcTo(-22, 9, -22, 2, 7); c.lineTo(-22, -15); c.arcTo(-22, -22, -15, -22, 7); c.lineTo(2, -22); c.arcTo(9, -22, 9, -15, 7); } // copies
    c.stroke();
    c.restore();
  });
  dotsWhere(c, (t) => {
    t.fillRect(0, 0, 610, H);
    t.fillRect(0, 0, W, 270);
    t.fillRect(0, REACH.y - 60, W, H);
  }, '#606060');
}

/** Lab export only: both pages, as canvases. */
export async function paintBadge(photoUrl: string) {
  const photo = new Image();
  photo.src = photoUrl;
  await photo.decode();
  return (['front', 'back'] as const).map((side) => {
    const c = sheet();
    side === 'front' ? drawFront(c, photo) : drawBack(c);
    return { side, cv: c.canvas };
  });
}

function outline() {
  const s = new THREE.Shape(roundedRectShape(BADGE.w, BADGE.h, BADGE.r).getPoints(10));
  const { w, h, y } = BADGE.slot;
  s.holes.push(new THREE.Path(roundedRectShape(w, h, h / 2).getPoints(8).map((p) => p.add(new THREE.Vector2(0, y))).reverse()));
  return s;
}
/** The bare case, lying on z = 0. */
export function badgeBody(material: THREE.Material) {
  const bevel = 0.007;
  return new THREE.Mesh(new THREE.ExtrudeGeometry(outline(), { depth: BADGE.t - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3 }).translate(0, 0, bevel), material);
}

/**
 * The badge as a live screen: black glass that takes the room's light, and the lit page added over it.
 * `page` goes from 0 (front) to 1 (back). On the way the picture breaks into halftone dots that swell and shrink with
 * drifting clouds; the dots take on the next page's colours, then close up into it. A few of the same dots drift in the
 * dark parts of a resting page.
 */
export function createBadge(front: THREE.Texture, back: THREE.Texture, dotsAcross: number) {
  const group = new THREE.Group();
  const body = badgeBody(new THREE.MeshStandardMaterial({ color: '#33353c', metalness: 1, roughness: 0.38 }));
  body.position.z = -BADGE.t / 2;
  group.add(body);
  const face = new THREE.ShapeGeometry(outline(), 12);
  const p = face.attributes.position;
  for (let i = 0; i < p.count; i++) face.attributes.uv.setXY(i, p.getX(i) / BADGE.w + 0.5, p.getY(i) / BADGE.h + 0.5);
  face.scale(1 - 0.016 / BADGE.w, 1 - 0.016 / BADGE.h, 1);
  const glass = new THREE.Mesh(face, new THREE.MeshPhysicalMaterial({ color: '#030304', roughness: 0.34, specularIntensity: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.08 }));
  glass.position.z = BADGE.t / 2 + 0.0006;
  const uniforms = { front: { value: front }, back: { value: back }, page: { value: 0 }, time: { value: 0 }, power: { value: new THREE.Color(1, 1, 1) } };
  const n = dotsAcross.toFixed(1);
  const lit = new THREE.Mesh(face, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D front, back; uniform vec3 power; uniform float page, time; varying vec2 at;
      float h(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p) {
        vec3 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
        vec4 a = mix(vec4(h(i), h(i + vec3(0, 1, 0)), h(i + vec3(0, 0, 1)), h(i + vec3(0, 1, 1))), vec4(h(i + vec3(1, 0, 0)), h(i + vec3(1, 1, 0)), h(i + vec3(1, 0, 1)), h(i + 1.)), f.x);
        return mix(mix(a.x, a.y, f.y), mix(a.z, a.w, f.y), f.z);
      }
      float cloud(vec2 c, float t) { return smoothstep(.22, .8, .65 * n3(vec3(c * .16, t)) + .35 * n3(vec3(c * .37 + 9., t * 1.4))); }
      void main() {
        vec2 grid = vec2(${n}, ${n} * ${(H / W).toFixed(5)}), g = at * grid, c = floor(g), mid = (c + .5) / grid;
        float r = length(fract(g) - .5), aa = fwidth(g.x) * .75;
        float n = cloud(c, time);
        // Cells leave and arrive in patches, not all at once.
        float q = clamp(page * 1.45 - .45 * n3(vec3(c * .13, 4.)), 0., 1.);
        float whole = 1. - smoothstep(0., .36, q) + smoothstep(.64, 1., q);
        vec4 a = texture2D(front, at), b = texture2D(back, at), here = q < .5 ? a : b;
        vec3 tone = mix(textureLod(front, mid, ${Math.log2(W / dotsAcross).toFixed(2)}).rgb, textureLod(back, mid, ${Math.log2(W / dotsAcross).toFixed(2)}).rgb, smoothstep(.3, .7, q));
        float light = sqrt(max(tone.r, max(tone.g, tone.b)));
        float dotR = .05 + .1 * n + .4 * light * mix(.42, 1., n); // big where the page is bright, breathing with the clouds
        vec3 ink = mix(tone, vec3(.72, .8, 1.), .1 + .28 * n * n);
        float R = mix(dotR, .78, whole * whole);
        vec3 col = mix(ink, here.rgb, smoothstep(.25, .95, whole)) * (1. - smoothstep(R - aa, R + aa, r));
        // At rest: the drifting dots, where the page leaves room for them.
        float room = clamp((1. - here.a) * 2., 0., 1.) * whole;
        float idle = .4 * smoothstep(.25, 1., n);
        col += vec3(.36, .46, 1.) * .55 * room * (1. - smoothstep(idle - aa, idle + aa, r)) * smoothstep(0., .1, idle);
        vec2 d = abs(at * vec2(${W}., ${H}.) - vec2(${LIT.x + LIT.w / 2}., ${H - LIT.y - LIT.h / 2}.)) - vec2(${LIT.w / 2 - LIT.r}., ${LIT.h / 2 - LIT.r}.);
        float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - ${LIT.r}.;
        gl_FragColor = vec4(col * power * (1. - smoothstep(-1.5, 1.5, e)), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  lit.position.z = glass.position.z + 0.0006;
  group.add(glass, lit);
  return { group, screen: uniforms };
}
const corners = (x0: number, y0: number, x1: number, y1: number) =>
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => new THREE.Vector3((x / W - 0.5) * BADGE.w, (0.5 - y / H) * BADGE.h, BADGE.t / 2));
/** The corners of the second page's rows and of the badge itself, in its own space. */
export const rowCorners = (i: number) => corners(REACH.x, REACH.y + i * ROW, REACH.x + REACH.w, REACH.y + (i + 1) * ROW);
export const cardCorners = () => corners(0, 0, W, H);
export const litCorners = () => corners(LIT.x, LIT.y, LIT.x + LIT.w, LIT.y + LIT.h);
