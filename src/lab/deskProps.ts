// The props on the 2027 desk, built in code once and used twice: Blender gets them with their printed artwork
// (lab/desk-export.html) and gives each surface a real shader by its material's name (scripts/desk/render.py); the
// page gets the bare shapes (`art: false`) to put the baked pictures on, and for the sun's shadows.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { D_PATH, STAR_PATH } from '../brand/logo';
import { roundedRectShape } from '../device/shapes';
import { badgeBody } from './deskBadge';
import { BOX, cartHome, cartOutline } from './deskCarts';
import { CLIP_TURN, ground, lift, MAT_TOP, PAD, PLACES, STRAPS, WATCH, type Layout, type PropName } from './deskLayout';

export function buildDesk(layout: Layout, art: boolean): THREE.Group {
const fine = (n: number) => (art ? n : Math.max(8, Math.round(n / 3))); // curve segments
function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  if (!art) return new THREE.Texture();
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const std = (name: string, o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ name, ...o });
const desk = new THREE.Group();
function add(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent: THREE.Object3D = desk) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const put = (g: THREE.Object3D, name: PropName, up = 0) => {
  const [x, y, turn, scale] = PLACES[layout][name];
  g.name = name;
  g.position.set(x, y, lift(layout, name) + up);
  g.rotation.z = turn;
  g.scale.setScalar(scale);
  desk.add(g);
};
function prop(name: PropName, up = 0) {
  const g = new THREE.Group();
  put(g, name, up);
  return g;
}
function logo(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.fill(new Path2D(D_PATH));
  c.fill(new Path2D(STAR_PATH));
  c.restore();
}
const lathe = (pts: [number, number][], seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const SANS = '"Apfel Grotezk", system-ui, sans-serif';
const brass = std('brass', { color: '#d9bd82', metalness: 1, roughness: 0.3, envMapIntensity: 1.4 });
const graphite = std('graphite', { color: '#24252a', roughness: 0.55 });

// ---------------------------------------------------------------- desk top and desk pad
add(new THREE.PlaneGeometry(18, 14), std('wood', { color: '#6b452a' }), 0, 0, 0).name = 'desk-top';
{
  const { x, y, turn, w, h } = PAD[layout];
  const weave = paint(4096, 1820, (c) => { // only its shades: a stitched edge around plain cloth
    c.fillStyle = '#e2e2e2';
    c.fillRect(0, 0, 4096, 1820);
    for (const [ink, dash] of [['#8a8a8a', []], ['#fff', [6, 5]]] as const) {
      c.strokeStyle = ink;
      c.lineWidth = 20;
      c.setLineDash([...dash]);
      c.beginPath();
      c.roundRect(12, 12, 4072, 1796, 88);
      c.stroke();
    }
  });
  const top = new THREE.ShapeGeometry(roundedRectShape(w, h, 0.1), fine(36));
  const uv = top.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
  const print = add(top, std('mat-print', { map: weave }), x, y, MAT_TOP);
  const edge = add(new THREE.ExtrudeGeometry(roundedRectShape(w, h, 0.1), { depth: MAT_TOP - 0.001, bevelEnabled: false, curveSegments: fine(36) }), std('mat-edge', { color: '#17181a' }), x, y, 0);
  print.rotation.z = edge.rotation.z = turn;
}

// ---------------------------------------------------------------- the lanyard; the card on it is live (deskBadge.ts)
const badge = prop('badge');
if (art) {
  const card = badgeBody(std('badge-core', { color: '#20294f' }));
  card.name = 'badge-card';
  card.position.z = 0.001;
  badge.add(card);
}
const gunmetal = std('gunmetal', { color: '#3a3b41', metalness: 1, roughness: 0.35 });
// The clip hangs loose in the slot, so it lies at its own angle to the badge.
const swing = new THREE.Group();
swing.position.y = 0.476;
swing.rotation.z = CLIP_TURN[layout];
const clip = new THREE.Group();
clip.position.y = -0.476;
badge.add(swing.add(clip));
const wire = (pts: [number, number, number][], r: number, closed: boolean, seg: number) =>
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), fine(seg), r, fine(24), closed), gunmetal, 0, 0, 0, clip);
wire([[0, 0.7, 0.068], [-0.046, 0.655, 0.068], [-0.056, 0.58, 0.066], [-0.04, 0.512, 0.06], [0, 0.476, 0.018], [0.036, 0.512, 0.06], [0.044, 0.58, 0.066], [0.038, 0.65, 0.068]], 0.0125, true, 120); // the hook, down through the slot
add(new RoundedBoxGeometry(0.02, 0.07, 0.022, 3, 0.008), gunmetal, 0.062, 0.6, 0.068, clip); // its thumb catch
add(lathe([[0, 0], [0.02, 0], [0.03, 0.01], [0.03, 0.03], [0.02, 0.036], [0.02, 0.044], [0.028, 0.05], [0.028, 0.066], [0.018, 0.076], [0, 0.076]], fine(72)), gunmetal, 0, 0.695, 0.068, clip); // the swivel
wire(roundedRectShape(0.21, 0.085, 0.03).getPoints(6).slice(0, -1).map((p) => [p.x, p.y + 0.81, 0.068]), 0.0115, true, 160);
add(new RoundedBoxGeometry(0.176, 0.075, 0.04, 3, 0.01), gunmetal, 0, 0.93, 0.068, clip); // the crimp that holds both ends of the strap
add(lathe([[0, 0.007], [0.012, 0.006], [0.017, 0], [0, 0]], fine(60)).rotateX(Math.PI / 2), gunmetal, 0, 0.93, 0.088, clip);
/** Webbing lying on the desk. It can't bend sideways, so where the path curves it rises onto its edge, as a real strap does. */
function ribbon(pts: THREE.Vector3[], width: number, material: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const len = curve.getLength();
  const n = fine(Math.round(150 * len));
  const P = curve.getSpacedPoints(n);
  const T = P.map((_, i) => P[Math.min(i + 1, n)].clone().sub(P[Math.max(i - 1, 0)]).setZ(0).normalize());
  let bend = T.map((_, i) => {
    const [a, b] = [T[Math.max(i - 1, 0)], T[Math.min(i + 1, n)]];
    return ((a.x * b.y - a.y * b.x) * n) / (2 * len);
  });
  const near = Math.round((0.07 / len) * n);
  for (let k = 0; k < 3; k++) bend = bend.map((_, i) => { let s = 0; for (let j = -near; j <= near; j++) s += bend[Math.min(n, Math.max(0, i + j))]; return s / (2 * near + 1); });
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= n; i++) {
    const tip = Math.atan(bend[i] * width * 2.4);
    const left = new THREE.Vector3(-T[i].y, T[i].x, 0);
    const s = left.clone().multiplyScalar(Math.cos(tip)).addScaledVector(up, Math.sin(tip)).multiplyScalar(width / 2);
    const f = up.clone().multiplyScalar(Math.cos(tip)).addScaledVector(left, -Math.sin(tip)).multiplyScalar(0.0045);
    const at = (a: number, b: number) => P[i].clone().addScaledVector(up, Math.abs(Math.sin(tip)) * width * 0.5).addScaledVector(s, a).addScaledVector(f, b);
    const u = (i / n) * len * 1.5;
    for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) { // top, edge, underside, edge
      pos.push(...at(a, b), ...at(c, d));
      uv.push(u, (a + 1) / 2, u, (c + 1) / 2);
    }
    if (i < n) for (let k = 0; k < 8; k += 2) {
      const a = i * 8 + k;
      idx.push(a, a + 8, a + 1, a + 1, a + 8, a + 9);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  add(g, material).name = 'strap';
}
const strap = paint(512, 96, (c) => {
  c.fillStyle = '#2546e8'; c.fillRect(0, 0, 512, 96);
  c.fillStyle = '#1a35bd'; c.fillRect(0, 0, 512, 7); c.fillRect(0, 89, 512, 7);
  c.fillStyle = '#fff'; c.font = `700 44px ${SANS}`; c.fillText('Dean Studio', 90, 63);
  logo(c, 26, 24, 48);
});
strap.wrapS = THREE.RepeatWrapping;
const strapMat = std('strap', { map: strap, side: THREE.DoubleSide });
desk.updateMatrixWorld(true);
STRAPS[layout].forEach((path, n) => {
  const held = [0.79, 0.86, 0.93, 1.0].map((y) => clip.localToWorld(new THREE.Vector3(0, y, 0.068 + n * 0.011))); // both ends leave the crimp together
  ribbon([...held, ...path.map(([x, y], i) => new THREE.Vector3(x, y, ground(layout, x, y) + 0.008 + n * 0.011 + (i ? 0 : 0.016)))], 0.15 * badge.scale.x, strapMat);
});

// ---------------------------------------------------------------- the archive's box; the cartridges in it are live (deskCarts.ts)
const crate = prop('box');
{
  const { w, h, wall, front, tall, foam } = BOX;
  const walnut = std('walnut', { color: '#5b3a22' });
  // Each board's length is its own x, so the grain follows it.
  const board = (len: number, deep: number, x: number, y: number, turn = 0) => {
    add(new RoundedBoxGeometry(len, deep, tall, fine(9), 0.007), walnut, x, y, tall / 2, crate).rotation.z = turn;
  };
  board(w, wall, 0, (h - wall) / 2);
  board(w, front, 0, (front - h) / 2);
  for (const s of [-1, 1]) board(foam.h, wall, (s * (w - wall)) / 2, foam.y, Math.PI / 2);
  // Tool foam in two layers: black on top, tan under it, so a missing cartridge leaves its shape behind.
  const top = new THREE.Shape(roundedRectShape(foam.w, foam.h, 0.004).getPoints(4));
  for (let i = 0; i < 6; i++) {
    const { x, y } = cartHome(i);
    top.holes.push(new THREE.Path(cartOutline(0.007, 0.036).getPoints(fine(36)).map((p) => new THREE.Vector2(p.x + x, p.y + y - foam.y)).reverse()));
  }
  add(new THREE.ExtrudeGeometry(top, { depth: foam.top - foam.floor, bevelEnabled: false }), std('foam', { color: '#1b1c1f' }), 0, foam.y, foam.floor, crate);
  add(new THREE.PlaneGeometry(foam.w, foam.h), std('foam-under', { color: '#d9772b' }), 0, foam.y, foam.floor, crate);
  const plate = paint(1024, 200, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 200);
    c.fillStyle = '#000'; c.font = `700 118px ${SANS}`; c.textAlign = 'center'; c.fillText('Archive', 512, 140);
  }, false);
  add(new THREE.PlaneGeometry(0.256, 0.05), std('box-plate', { map: plate }), 0, (front - h) / 2, tall + 0.0012, crate);
  for (const s of [-1, 1]) add(lathe([[0, 0.003], [0.005, 0.0026], [0.0066, 0], [0, 0]], fine(48)).rotateX(Math.PI / 2), brass, s * 0.144, (front - h) / 2, tall, crate); // its two pins
}

// ---------------------------------------------------------------- the watch: the page draws its head live, as the view moves in on it (desk.ts)
const watch = prop('watch');
// It rests on its own closed strap, as in Dean's photo: twelve o'clock up, the loop behind it.
const head = new THREE.Group();
head.name = 'watch-head'; // desk.ts hangs the live face on it
head.position.z = 0.16;
head.rotation.x = 0.36;
watch.add(head);
const pvd = std('watch-bezel', { color: '#62646c', metalness: 1, roughness: 0.26, envMapIntensity: 0.8 }); // the head's are for the page, which shows it live; render.py has its own
// Bottom to top, so the faces point out: underside, side, polished chamfer, then the flat. No numbers or marks on it: Dean wants it clean.
add(lathe([[0, 0.024], [0.2, 0.024], [0.258, 0.04], [0.282, 0.066], [0.285, 0.094], [0.2835, 0.1], [0.279, 0.104], [0.279, 0.109], [0.2835, 0.112], [0.2825, 0.117], [0.264, 0.1335], [0.262, 0.1345], [0.2, 0.1345]], 192).rotateX(Math.PI / 2), pvd, 0, 0, 0, head);
const ring = add(new THREE.RingGeometry(WATCH.face.r, 0.262, 192), std('watch-ring', { color: '#36373c', metalness: 1, roughness: 0.3, envMapIntensity: 0.8 }), 0, 0, 0.1352, head);
ring.name = 'watch-ring';
add(new THREE.CircleGeometry(WATCH.face.r + 0.001, 144), std('watch-glass', { color: '#050506' }), 0, 0, 0.1349, head);
// Four short lugs, running from the case to the strap.
for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
  const horn = new THREE.Shape(([[0.245, 0.12], [0.215, 0.222], [0.19, 0.292], [0.176, 0.32], [0.166, 0.326], [0.144, 0.326], [0.14, 0.32], [0.143, 0.296], [0.158, 0.25], [0.15, 0.12]] as const).map(([x, y]) => new THREE.Vector2(x * sx, y * sy)));
  add(new THREE.ExtrudeGeometry(horn, { depth: 0.048, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelOffset: -0.008, bevelSegments: 5 }), pvd, 0, 0, 0.03, head);
}
// The knurled crown at two o'clock and the slim button at four.
const caseSide = (angle: number) => {
  const g = new THREE.Group();
  g.position.set(0, 0, 0.078);
  g.rotation.set(0, 0, angle);
  head.add(g);
  return g;
};
const gear = new THREE.Shape(Array.from({ length: 128 }, (_, i) => {
  const r = i % 4 < 2 ? 0.0385 : 0.0355;
  return new THREE.Vector2(r * Math.cos((i * Math.PI) / 64), r * Math.sin((i * Math.PI) / 64));
}));
const two = caseSide(WATCH.crown);
two.name = 'watch-crown';
add(new THREE.CylinderGeometry(0.02, 0.024, 0.04, 48).rotateZ(-Math.PI / 2), pvd, 0.29, 0, 0, two);
add(new THREE.ExtrudeGeometry(gear, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelOffset: -0.005, bevelSegments: 2 }).rotateY(Math.PI / 2), pvd, 0.296, 0, 0, two);
const four = caseSide(-0.5);
add(new RoundedBoxGeometry(0.02, 0.15, 0.03, 3, 0.009), pvd, 0.281, 0, 0, four);
// The strap, to Xiaomi's sizes: 22 mm at the case, 20 mm further on, long side 124 mm, short side 89.6 mm with its buckle.
// Side view, (along the desk, height). The long side runs under the case to the buckle, then back over the short one.
const MM = WATCH.r / 23.5; // the case is 47 mm across
const [LONG, SHORT, HOLE] = [124 * MM, 82 * MM, 61 * MM]; // buckled at the fifth hole
const THICK = 0.026;
const V = (y: number, z: number) => new THREE.Vector2(y, z);
const lug = (y: number) => V(y, 0.06).rotateAround(V(0, 0), head.rotation.x).add(V(0, head.position.z));
const spline = (pts: THREE.Vector2[]) => Object.assign(new THREE.SplineCurve(pts), { arcLengthDivisions: 1000 });
/** Where the strap is, d along it, and which way its outside faces (side 1: to the left of travel). */
const at = (path: THREE.SplineCurve, d: number, side: 1 | -1) => {
  const u = Math.min(1, d / path.getLength());
  const t = path.getTangentAt(u);
  return { p: path.getPointAt(u), n: V(-t.y * side, t.x * side) };
};
const [six, twelve] = [lug(-WATCH.r), lug(WATCH.r)];
const floor = six.x + 0.06;
const under = new THREE.CubicBezierCurve(six, V(six.x - 0.06, six.y - 0.045), V(floor - 0.11, 0.014), V(floor, 0.014));
const clasp = floor + HOLE - under.getLength();
const loop = (reach: number) => {
  const far = V(reach, 0.16);
  const up = new THREE.CubicBezierCurve(twelve, V(twelve.x + (reach - twelve.x) * 0.55, twelve.y + 0.05), V(reach, 0.26), far);
  const back = new THREE.CubicBezierCurve(far, V(reach, 0.075), V(reach - (reach - clasp) * 0.4, 0.041), V(clasp, 0.041));
  return spline([...up.getPoints(40), ...back.getPoints(40).slice(1)]);
};
let [near, away] = [clasp + 0.05, clasp + 1]; // how far back the loop reaches, from the strap's length
for (let i = 0; i < 24; i++) {
  const mid = (near + away) / 2;
  if (loop(mid).getLength() < SHORT) near = mid;
  else away = mid;
}
const short = loop(near);
const over = Array.from({ length: 60 }, (_, i) => {
  const { p, n } = at(short, SHORT * (1 - i / 62), 1);
  return p.addScaledVector(n, THICK + 0.003);
});
const long = spline([...under.getPoints(24), ...[0.25, 0.5, 0.75].map((k) => V(floor + (over[0].x - floor) * k, 0.014)), ...over]);
console.assert(long.getLength() > LONG, 'the strap runs out of path');

const rubber = std('watch-strap', { color: '#0f1013', roughness: 0.6 }); // one material: render.py restyles by name
const hole = std('watch-hole', { color: '#020203', roughness: 1 });
const band = (path: THREE.SplineCurve, len: number, side: 1 | -1, tipped: boolean) => {
  const ROWS = 200;
  const round = 1 - (10 * MM) / len;
  const rows = Array.from({ length: ROWS + 1 }, (_, i) => {
    let t = i / ROWS; // 0 at the case, 1 at the end
    if (tipped && t > round) t = round + (1 - round) * Math.sin(((t - round) / (1 - round)) * (Math.PI / 2)); // rows gather where it curves
    const tip = tipped ? Math.sqrt(Math.max(0, 1 - (Math.max(0, t - round) / (1 - round)) ** 2)) : 1;
    return { ...at(path, t * len, side), width: MM * (22 - 2 * THREE.MathUtils.smoothstep(t * len, 0, 25 * MM)) * Math.max(tip, 0.14) };
  });
  const g = new THREE.BoxGeometry(1, 1, 1, 12, ROWS, 1);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const { p, n, width } = rows[Math.round((q.getY(i) + 0.5) * ROWS)];
    const u = q.getX(i);
    const h = q.getZ(i) * THICK - (q.getZ(i) > 0 ? 0.02 * u * u : 0);
    q.setXYZ(i, u * width * side, p.x + n.x * h, p.y + n.y * h);
  }
  g.computeVertexNormals();
  return add(g, rubber, 0, 0, 0, watch);
};
band(short, SHORT, 1, false).name = 'watch-strap-a';
band(long, LONG, -1, true).name = 'watch-strap-b';
for (const dir of [1, -1]) add(new RoundedBoxGeometry(18 * MM, 0.08, 0.024, 2, 0.008), rubber, 0, dir * (WATCH.r - 0.018), 0.06, head); // the narrower tongue between the lugs
/** Lays a part on the strap, h out from its middle. */
const fix = (geo: THREE.BufferGeometry, mat: THREE.Material, path: THREE.SplineCurve, d: number, side: 1 | -1, h: number) => {
  const { p, n } = at(path, d, side);
  add(geo, mat, 0, p.x + n.x * h, p.y + n.y * h, watch).rotation.x = Math.atan2(-n.x, n.y);
};
const dot = new THREE.CircleGeometry(1.15 * MM, fine(24));
for (let mm = 36; mm <= 98; mm += 6.2) fix(dot, hole, long, mm * MM, mm * MM < HOLE ? 1 : -1, THICK / 2 + 0.002);
fix(new RoundedBoxGeometry(22.5 * MM, 5 * MM, 2 * THICK + 0.02, 3, 0.008), rubber, short, 42 * MM, 1, THICK / 2 + 0.002); // the loop that holds the end down
const buckle = new THREE.Shape(roundedRectShape(24 * MM, 11 * MM, 0.035).getPoints(fine(24)));
buckle.holes.push(new THREE.Path(roundedRectShape(20.6 * MM, 6.4 * MM, 0.02).getPoints(fine(24)).reverse()));
fix(new THREE.ExtrudeGeometry(buckle, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3 }).translate(0, 0, -0.007), pvd, short, SHORT, 1, 0.008);

// ---------------------------------------------------------------- tools
const pencil = prop('pencil', 0.0365);
add(new THREE.CylinderGeometry(0.042, 0.042, 1.15, 6), std('pencil-lacquer', { color: '#1d1e23' }), 0, 0, 0, pencil);
add(new THREE.CylinderGeometry(0.009, 0.042, 0.15, 6), std('pencil-wood', { color: '#d6ab74' }), 0, 0.65, 0, pencil);
add(new THREE.ConeGeometry(0.0095, 0.04, 10), graphite, 0, 0.745, 0, pencil);
add(new THREE.CylinderGeometry(0.044, 0.044, 0.11, 24), brass, 0, -0.62, 0, pencil);

// Lamp: a slab with touch buttons, a two-knuckle hinge and a flat leg that leaves the frame. After Dean's reference.
const lamp = prop('lamp');
const shell = std('lamp-body', { color: '#15161a', roughness: 0.45 });
const block = (w: number, d: number, r: number, z: number, h: number, b: number) =>
  add(new THREE.ExtrudeGeometry(new THREE.Shape(roundedRectShape(w - 2 * b, d - 2 * b, r - b).getPoints(fine(24))), { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: fine(9) }), shell, 0, 0, z + b, lamp);
const TOP = 0.175;
block(0.63, 0.95, 0.065, 0, 0.06, 0.004); // its foot, set back
block(0.68, 1, 0.09, 0.035, TOP - 0.035, 0.014);
const printed = std('lamp-print', { color: '#9da1ab', roughness: 0.6 });
const icon = (x: number, shape: THREE.Shape | THREE.Shape[], m: THREE.Material = printed) => add(new THREE.ShapeGeometry(shape, 24), m, x, -0.37, TOP + 0.0012, lamp);
const stroke = (pts: [number, number][], w = 0.0085) => pts.slice(1).map((b, i) => { // a line drawn as thin bars
  const [p, q] = [new THREE.Vector2(...pts[i]), new THREE.Vector2(...b)];
  const [d, o] = [q.clone().sub(p).setLength(w / 2), new THREE.Vector2()];
  p.sub(d); q.add(d); o.set(-d.y, d.x);
  return new THREE.Shape([p.clone().add(o), p.clone().sub(o), q.clone().sub(o), q.clone().add(o)]);
});
const disc = (r: number) => new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false) as THREE.Shape;
// All four work, so the page draws them live. Power is a lit disc with the sign cut out of it.
const sign = disc(0.047);
const [open, close] = [Math.PI / 2 + 0.62, Math.PI * 2.5 - 0.62];
sign.holes.push(
  new THREE.Path().absarc(0, 0, 0.0285, open, close, false).absarc(0, 0, 0.0205, close, open, true) as THREE.Path,
  new THREE.Path([[-0.004, 0.006], [-0.004, 0.034], [0.004, 0.034], [0.004, 0.006]].map((p) => new THREE.Vector2(...p))),
);
icon(-0.21, sign, std('lamp-power', { color: '#fff' })).name = 'lamp-power';
const rim = disc(0.041);
rim.holes.push(new THREE.Path().absarc(0, 0, 0.034, 0, Math.PI * 2, true) as THREE.Path);
icon(-0.07, [rim, new THREE.Shape().absarc(0, 0, 0.026, Math.PI / 2, Math.PI * 1.5, false) as THREE.Shape]).name = 'lamp-half';
icon(0.07, stroke([[-0.028, -0.013], [0, 0.015], [0.028, -0.013]])).name = 'lamp-up';
icon(0.21, stroke([[-0.028, 0.013], [0, -0.015], [0.028, 0.013]])).name = 'lamp-down';
add(new RoundedBoxGeometry(0.26, 0.15, 0.08, 4, 0.012), shell, 0, 0.2, TOP + 0.036, lamp);
const knuckle = (x: number, l: number, r: number, m: THREE.Material) =>
  add(lathe([[0, 0], [r - 0.007, 0], [r, 0.007], [r, l - 0.007], [r - 0.007, l], [0, l]], fine(72)).rotateZ(-Math.PI / 2), m, x, 0.2, TOP + 0.118, lamp);
knuckle(-0.13, 0.092, 0.058, shell);
knuckle(-0.036, 0.072, 0.0595, gunmetal);
knuckle(0.038, 0.092, 0.058, shell);
const leg = add(new RoundedBoxGeometry(0.24, 0.04, 1.75, 4, 0.01).translate(0, 0, 0.9), shell, 0, 0.2, TOP + 0.118, lamp);
leg.rotation.x = -0.1;
leg.name = 'lamp-leg';
add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.14, 0.48, 0.08], [0.17, 0.58, 0.05], [0.3, 0.72, 0.018], [0.7, 0.8, 0.018], [1.6, 0.7, 0.018]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), fine(60), 0.017, fine(15)), graphite, 0, 0, 0, lamp);

desk.name = 'desk';
return desk;
}
