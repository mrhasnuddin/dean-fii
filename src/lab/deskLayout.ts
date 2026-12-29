// The 2027 desk (docs/revamp-2027.md): everything the page and the Blender bake must agree on. Blender bakes what
// never moves (materials, soft room light, the lamp's glow) into pictures seen from PLATE's camera; the page
// projects them back onto the same shapes and adds the live parts: the sun, its shadows and the device. They only
// line up while both use these numbers, so after changing any of them run scripts/desk/run.sh again.
// Units: W (the device's body width = 1). Desk space: x right, y away from you, z up off the desk.
import * as THREE from 'three';
import { BODY, type WalletRuntime } from '../device/walletRefine';

export type Layout = 'wide' | 'tall';
/** Phones and portrait tablets get their own arrangement and their own picture. */
export const layoutFor = (aspect: number): Layout => (aspect < 0.9 ? 'tall' : 'wide');

type Place = [x: number, y: number, turn: number, scale: number];
export type PropName = 'badge' | 'box' | 'watch' | 'pencil' | 'lamp' | 'plan';
export const PLACES: Record<Layout, Record<PropName, Place>> = {
  wide: {
    badge: [-1.42, -0.28, 0.2, 0.94], box: [1.15, -0.57, -0.1, 1], watch: [-0.92, 0.57, -0.12, 0.95],
    pencil: [-2.04, -1.48, -0.98, 1], lamp: [1.45, 0.62, -0.61, 1],
    plan: [0.86, 1.1, 0.13, 1],
  },
  tall: { // on a phone things run off its edges, so that what shows of each is big enough for a thumb (see VIEW)
    badge: [-0.5, -1.14, 0.3, 0.7], box: [0.45, -1.23, -0.07, 0.74], watch: [-0.1, 1.15, -0.2, 0.64],
    pencil: [1.02, 0.12, -0.1, 1], lamp: [0.53, 1.37, -0.1, 1.12],
    plan: [-0.77, 1.62, 0.1, 1],
  },
};
/** How far the lanyard's clip has swung from the badge's own axis. */
export const CLIP_TURN: Record<Layout, number> = { wide: -0.28, tall: 0.1 };
/** The lanyard's strap, both ways from the clip: one side runs on, the other flops over. They meet at the back, so it is one
    closed loop, as the real one is, and no window shape can show a cut end. */
export const STRAPS: Record<Layout, [number, number][][]> = {
  wide: [
    [[-1.45, 0.8], [-1.41, 1.0], [-1.46, 1.5], [-1.62, 2.05], [-1.96, 2.5], [-2.36, 2.62]],
    [[-1.5, 0.76], [-1.62, 0.87], [-1.78, 0.8], [-1.87, 0.6], [-1.94, 0.36], [-2.24, 0.08], [-2.58, 0.13], [-2.76, 0.46], [-2.84, 1.0], [-2.85, 1.7], [-2.72, 2.34], [-2.36, 2.62]],
  ],
  tall: [
    [[-0.8, -0.46], [-0.92, -0.4], [-1.15, -0.36], [-1.5, -0.36], [-1.98, -0.36], [-2.5, -0.55], [-2.7, -1.05]],
    [[-0.84, -0.5], [-0.96, -0.54], [-1.1, -0.7], [-1.2, -0.92], [-1.35, -1.14], [-1.6, -1.4], [-1.9, -1.62], [-2.4, -1.6], [-2.7, -1.05]],
  ],
};

/** The camera each picture is rendered from. The page's own camera may differ a little; the picture is projected onto the desk. */
export const PLATE: Record<Layout, { y: number; dist: number; fov: number; aspect: number; px: [number, number] }> = {
  wide: { y: -0.227, dist: 4.241, fov: 40.6, aspect: 1.891, px: [3360, 1777] }, // taller than a wide window needs, for 4:3 ones
  tall: { y: -0.12, dist: 5.6, fov: 35.6, aspect: 0.7, px: [1310, 1872] },
};
/** How a tall window frames the desk: the device never wider than this share of it, between a strip of the desk above it and one
    below (W) that hold a thumb-sized part of everything that can be pressed. A longer window shows more of both. */
export const VIEW = { share: 0.655, above: 0.47, device: 1.36, below: 0.47, middle: -0.1 } as const;
export function plateCamera(layout: Layout) {
  const p = PLATE[layout];
  const c = new THREE.PerspectiveCamera(p.fov, p.aspect, 0.1, 40);
  c.position.set(0, p.y, p.dist);
  c.updateMatrixWorld();
  return c;
}

export const TILT = -0.52; // seen from the front edge of the desk, about 30° off straight down
export const MAT_TOP = 0.026;
/** A plain desk pad, about 970 x 430 mm: its middle, turn and size. On a wide window its front edge must stay clear of the line at
    the foot of the page: past -1.08 it runs behind it. */
export const PAD: Record<Layout, { x: number; y: number; turn: number; w: number; h: number }> = {
  wide: { x: 0, y: 0.02, turn: 0.012, w: 4.41, h: 1.96 },
  tall: { x: 0, y: 0.124, turn: 0.012, w: 4.41, h: 1.96 },
};
/** What lies clear of the pad. Everything else is on it, if only by a corner. */
const ON_WOOD: Record<Layout, PropName[]> = { wide: ['pencil'], tall: ['box'] };
export const lift = (layout: Layout, name: PropName) => (ON_WOOD[layout].includes(name) ? 0 : MAT_TOP);
/** How high something soft lies at (x, y): on the pad, or on the wood beside it. */
export const ground = (layout: Layout, x: number, y: number) =>
  Math.abs(x - PAD[layout].x) < PAD[layout].w / 2 && Math.abs(y - PAD[layout].y) < PAD[layout].h / 2 ? MAT_TOP : 0;
const DEVICE = { x: 0, y: 0.03, turn: -0.15 };
export function placeDesk(desk: THREE.Object3D) {
  desk.position.set(0, -0.13, 0.08);
  desk.rotation.x = TILT;
  desk.updateMatrixWorld(true);
}
/** Lay the device on its back on the pad. `rig` is the device's outermost group, body centred on its origin. */
export function layDevice(rig: THREE.Object3D, desk: THREE.Object3D) {
  rig.position.copy(desk.localToWorld(new THREE.Vector3(DEVICE.x, DEVICE.y, MAT_TOP + BODY.t / 2 + 0.0078)));
  rig.quaternion.copy(desk.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), DEVICE.turn));
  rig.scale.setScalar(1);
  rig.updateMatrixWorld(true);
}
/** The desk's device has three keys: the fourth is gone (its page is the paper sheet), and the others stand in the middle. */
export function threeKeys({ nodes, meshes }: WalletRuntime) {
  nodes['tab-04'].visible = false;
  for (let i = 1; i < 4; i++) nodes[`tab-0${i}`].position.x = (i - 2) * 0.165;
  meshes['tabs'].scale.x *= 0.455 / 0.62;
}
/** The process sheet lies this high: on the pad. */
export const SHEET_Z = MAT_TOP + 0.006;
/** The USB-C cable at rest: out of the plug, over the pad's edge and off the near edge of the frame. World space. */
export function layCable(anchor: THREE.Object3D, desk: THREE.Object3D, layout: Layout) {
  anchor.updateWorldMatrix(true, false);
  const top = desk.worldToLocal(anchor.getWorldPosition(new THREE.Vector3()));
  const out = anchor.localToWorld(new THREE.Vector3(0, -1, 0));
  desk.worldToLocal(out).sub(top).normalize();
  const p = (dx: number, dy: number, z = ground(layout, top.x + dx, top.y + dy) + 0.017) => new THREE.Vector3(top.x + dx, top.y + dy, z);
  const pts = [top.clone(), top.clone().addScaledVector(out, 0.05), p(out.x * 0.16, -0.15, MAT_TOP + 0.05), p(-0.035, -0.29), ...(layout === 'wide' ? [p(0.0, -0.5), p(0.09, -0.8)] : [p(0.03, -0.5), p(0.1, -0.8)]), p(0.1, -1.3), p(0, -2)];
  const curve = new THREE.CatmullRomCurve3(pts.map((v) => desk.localToWorld(v)), false, 'centripetal');
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.0155, 12), new THREE.MeshStandardMaterial({ name: 'cable', color: '#928b74', roughness: 0.42 }));
  mesh.name = 'desk-cable';
  return mesh;
}

/** The watch, a round Xiaomi Watch S3: the case's radius, its screen (W, in the watch's own space), and the angle its crown is at. */
export const WATCH = { r: 0.285, face: { r: 0.222, z: 0.136 }, crown: 0.56 } as const;

// ---------------------------------------------------------------- light
/** Where the sun stands, from the desk: `az` from the desk's right going anticlockwise, `el` above the desk top. Degrees. */
const SUN_DIST = 8.2;
export function sunPosition(desk: THREE.Object3D, az: number, el: number, out = new THREE.Vector3()) {
  const [a, e] = [THREE.MathUtils.degToRad(az), THREE.MathUtils.degToRad(el)];
  return desk.localToWorld(out.set(Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)).multiplyScalar(SUN_DIST));
}
export const SUN_ANGLE = 0.42; // half the window's cone
/** The sun Blender lights the desk with, unshaded. The page corrects it for where the sun really is. */
export const BAKED_SUN = { az: 138, el: 36 };
export const BULB = { at: [1.75, 1.75, 2.2], to: [0.1, -0.25, 0], angle: 1.0 } as const;
/** Baked pictures store light up to this value (paper in full sun is about 1). */
export const RANGE = 1.6;

const TZ = 'Asia/Kuala_Lumpur';
const [LAT, LON] = [3.14, 101.69];
const CLOCK = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }); // made once: the watch asks every frame
/** Dean's clock: hours as a fraction, and today's sunrise and sunset in Kuala Lumpur (within a couple of minutes). */
export function deskTime(now = new Date()) {
  const p = Object.fromEntries(CLOCK.formatToParts(now).map((x) => [x.type, +x.value]));
  const n = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 864e5);
  const rad = Math.PI / 180;
  const b = (360 / 365) * (n - 81) * rad;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minutes
  const noon = 12 + 8 - LON / 15 - eot / 60;
  const dec = 23.45 * Math.sin((360 / 365) * (284 + n) * rad) * rad;
  const half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * Math.sin(dec)) / (Math.cos(LAT * rad) * Math.cos(dec))) / rad / 15;
  return { hour: p.hour + p.minute / 60 + p.second / 3600, rise: noon - half, set: noon + half };
}

export interface Light {
  az: number; el: number;
  /** Direct light through the window (sun, or the moon at night), linear. */
  sun: THREE.Color;
  /** Soft light of the sky and the room, linear. */
  sky: THREE.Color;
  /** How visible the rays are in the air. */
  rays: number;
  night: boolean;
}
const col = (h: string, k: number) => new THREE.Color(h).multiplyScalar(k);
/** The light at an hour of the day. The window faces the light all day, so the sun crosses it from left to right. */
export function lightAt(hour: number, rise: number, set: number): Light {
  const { smoothstep: ss, lerp, clamp } = THREE.MathUtils;
  const t = clamp((hour - rise) / (set - rise), 0, 1);
  const high = Math.sin(Math.PI * t); // 0 on the horizon, 1 at noon
  const up = Math.min(ss(hour, rise - 0.05, rise + 0.7), 1 - ss(hour, set - 0.7, set + 0.05));
  const dusk = Math.min(ss(hour, rise - 0.9, rise + 0.5), 1 - ss(hour, set - 0.5, set + 0.9)); // the sky is bright a while longer
  const night = hour < rise - 0.1 || hour > set + 0.1;
  if (up <= 0) return { az: 128, el: 40, sun: col('#7f9fe8', 0.15 * (1 - dusk)), sky: col('#4a639c', 0.09).add(col('#8b86bd', 0.26 * dusk)), rays: 0, night };
  const warm = col('#ff9a48', 1).lerp(col('#ffc88e', 1), ss(high, 0.05, 0.4)).lerp(col('#fff0da', 1), ss(high, 0.4, 0.95));
  return {
    az: lerp(168, 106, t), el: lerp(19, 50, high ** 0.8),
    sun: warm.multiplyScalar(up * lerp(1.9, 1.05, high)),
    sky: col('#4a639c', 0.09).add(col('#a9a3cf', 0.24 * dusk).lerp(col('#cfe0f6', 0.62), ss(high, 0.1, 0.8) * dusk)),
    rays: up * lerp(1, 0.4, high), night,
  };
}
/** The window as the light sees it: blinds, the frame, and a palm on the sill. White lets light through. */
export function paintWindow(size: number) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const k = size / 1024;
  c.fillStyle = '#000';
  c.fillRect(0, 0, size, size);
  c.save();
  c.translate(size / 2, size / 2);
  c.scale(k, k);
  c.rotate(-0.2);
  c.filter = `blur(${2.5 * k}px)`;
  c.fillStyle = '#fff';
  for (let i = -8; i < 9; i++) for (const x of [-405, 22]) c.fillRect(x, i * 47, 383, 28);
  c.fillStyle = '#000';
  // Palm fronds: a curved stem with tapering leaflets, blurrier the further they hang from the glass.
  const frond = (x: number, y: number, turn: number, len: number, blur: number, a: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.filter = `blur(${blur * k}px)`;
    c.globalAlpha = a;
    for (let i = 0; i < 17; i++) {
      const t = i / 16;
      const px = t * len;
      const py = -0.0011 * px * px;
      for (const s of [-1, 1]) {
        c.save();
        c.translate(px, py);
        c.rotate(s * (1.15 - 0.75 * t) - 0.35 * t);
        const l = len * 0.42 * Math.sin(Math.PI * (0.16 + 0.8 * t));
        c.beginPath();
        c.moveTo(0, -3);
        c.quadraticCurveTo(l * 0.5, -11, l, 0);
        c.quadraticCurveTo(l * 0.5, 9, 0, 3);
        c.fill();
        c.restore();
      }
    }
    c.restore();
  };
  frond(-420, 330, -0.75, 330, 5, 0.92);
  frond(-430, 370, -0.2, 300, 9, 0.8);
  frond(410, -330, 2.5, 300, 8, 0.7);
  c.restore();
  return cv;
}
