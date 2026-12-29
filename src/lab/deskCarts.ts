// The archive on the 2027 desk (docs/revamp-2027.md): the six projects after the top five, each on its own cartridge, in
// a box on the desk. Picking one lifts it out of the foam and plugs it into the slot under the device, which then shows
// that project. The box itself is baked like the rest of the desk (deskProps.ts builds it from these sizes); the
// cartridges are live. Units: W. A cartridge's origin is its shoulder: the lead goes up (+Y) into the slot, the front is +Z.
import gsap from 'gsap';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { archiveWorks } from '../content/portfolio';
import { roundedRectShape } from '../device/shapes';
import { motion } from '../motion';
import { LOGOS } from './deskScreen';
import { sound } from './deskSound';

export const CART = { w: 0.25, head: 0.195, t: 0.045, tongue: 0.19, lead: 0.105, tongueT: 0.018 } as const;
/** The box: walnut walls around black foam cut to the cartridges, with a wider front edge for its plate. */
export const BOX = { w: 0.996, h: 0.933, wall: 0.038, front: 0.085, tall: 0.15, foam: { w: 0.92, h: 0.81, y: 0.0235, top: 0.125, floor: 0.092 } } as const;
/** Where cartridge i lies in the box: its shoulder, in the box's own space. */
export const cartHome = (i: number) => new THREE.Vector3(((i % 3) - 1) * 0.29, BOX.foam.y + (i < 3 ? 0.25 : -0.125), BOX.foam.floor + CART.t / 2 + 0.001);

/** A cartridge seen from the front, `g` larger all round, with an optional dip at the bottom for a fingertip. */
export function cartOutline(g = 0, finger = 0): THREE.Shape {
  const [w, low, tw, tip, r, cut] = [CART.w / 2 + g, -CART.head - g, CART.tongue / 2 + g, CART.lead + g, 0.016 + g, 0.03];
  const s = new THREE.Shape().moveTo(-w + r, low) as THREE.Shape;
  if (finger) s.lineTo(-finger, low).absarc(0, low, finger, Math.PI, Math.PI * 2, false);
  s.lineTo(w - r, low).absarc(w - r, low + r, r, -Math.PI / 2, 0, false).lineTo(w, g - r).absarc(w - r, g - r, r, 0, Math.PI / 2, false);
  s.lineTo(tw, g).lineTo(tw, tip).lineTo(-tw + cut, tip).lineTo(-tw, tip - cut).lineTo(-tw, g);
  s.lineTo(-w + r, g).absarc(-w + r, g - r, r, Math.PI / 2, Math.PI, false).lineTo(-w, low + r).absarc(-w + r, low + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Each label wears its project's own colours, taken from its site and logo: field, logo (none: the logo's own), band, type. */
const LABELS: Record<string, [field: string, logo: string | null, band: string, type: string]> = {
  eni: ['#0b1326', '#ffffff', '#37a9da', '#0b1326'], opencrew: ['#c6a266', '#17130d', '#17130d', '#dcc08d'], paygo: ['#7236ea', '#ffffff', '#4d17b8', '#ffffff'],
  flowfi: ['#f4f5f8', null, '#6642ea', '#ffffff'], fortuna: ['#371a2e', '#d3b69f', '#c0a18d', '#371a2e'], nikola: ['#0c0a17', '#ffffff', '#9a63ea', '#0c0a17'],
};
const LABEL = { w: 0.216, h: 0.137, px: [768, 487] } as const;
async function paintLabel(id: string, type: string) {
  const [W, H] = LABEL.px;
  const [field, ink, band, words] = LABELS[id];
  const [file, w, h] = LOGOS[id];
  const pic = new Image();
  pic.src = `/media/logos/${file}`;
  await pic.decode();
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = cv.getContext('2d')!;
  const k = Math.min(600 / w, 180 / h);
  const mark = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
  const m = mark.getContext('2d')!;
  m.drawImage(pic, 0, 0, mark.width, mark.height);
  if (ink) {
    m.globalCompositeOperation = 'source-in';
    m.fillStyle = ink;
    m.fillRect(0, 0, mark.width, mark.height);
  }
  c.beginPath();
  c.roundRect(0, 0, W, H, 30);
  c.clip();
  c.fillStyle = field;
  c.fillRect(0, 0, W, H);
  c.drawImage(mark, (W - mark.width) / 2, 184 - mark.height / 2);
  c.fillStyle = band;
  c.fillRect(0, H - 118, W, 118);
  c.fillStyle = words;
  c.font = '600 56px "JetBrains Mono Variable", monospace';
  c.textBaseline = 'middle';
  c.fillText(type, 44, H - 57);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Desk units of `box` are its own; `slot` is the device's (+Y into the body, +Z the front). Both must be in place already. */
export function createCarts(scene: THREE.Scene, box: THREE.Object3D, slot: THREE.Object3D, changed: () => void) {
  const shell = new THREE.MeshStandardMaterial({ color: '#c9c0ad', roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: '#26272c', roughness: 0.6 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d8b66a', metalness: 1, roughness: 0.25 });
  const b = 0.005;
  const slab = (s: THREE.Shape, t: number, bevel: number) =>
    new THREE.ExtrudeGeometry(s, { depth: t - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -t / 2 + bevel);
  const head = mergeGeometries([
    slab(roundedRectShape(CART.w, CART.head, 0.016), CART.t, b).translate(0, -CART.head / 2, 0).toNonIndexed(),
    ...[0, 1, 2].map((i) => new RoundedBoxGeometry(0.15, 0.0055, 0.006, 2, 0.0025).translate(0, -0.169 - i * 0.0085, CART.t / 2).toNonIndexed()), // the grip
  ]);
  const tw = CART.tongue / 2;
  const lead = slab(new THREE.Shape([[-tw, -0.02], [tw, -0.02], [tw, CART.lead], [-tw + 0.03, CART.lead], [-tw, CART.lead - 0.03]].map(([x, y]) => new THREE.Vector2(x, y))), CART.tongueT, 0.0025);
  const pins = mergeGeometries(Array.from({ length: 7 }, (_, i) => new THREE.PlaneGeometry(0.0125, 0.046).translate(-0.06 + i * 0.0215, CART.lead - 0.034, CART.tongueT / 2 + 0.0004)));
  const face = new THREE.PlaneGeometry(LABEL.w, LABEL.h).translate(0, -0.0085 - LABEL.h / 2, CART.t / 2 + 0.0005);

  box.updateWorldMatrix(true, false);
  slot.updateWorldMatrix(true, false);
  const size = box.getWorldScale(new THREE.Vector3()).x;
  const boxQ = box.getWorldQuaternion(new THREE.Quaternion());
  const slotQ = slot.getWorldQuaternion(new THREE.Quaternion());
  const up = new THREE.Vector3(0, 0, 1).applyQuaternion(boxQ);
  const seat = slot.localToWorld(new THREE.Vector3(0, -0.001, 0));
  const mouth = slot.localToWorld(new THREE.Vector3(0, -CART.lead - 0.045, 0)); // lined up, its lead just clear of the body
  const MOUTH = 0.8; // of the way: before it the cartridge flies, after it it slides in

  const carts = archiveWorks.map((p, i) => {
    const g = new THREE.Group();
    g.name = `cart-${p.id}`;
    const label = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0, roughness: 0.8 });
    void paintLabel(p.id, p.category).then((map) => {
      Object.assign(label, { map, opacity: 1, needsUpdate: true });
    });
    g.add(new THREE.Mesh(head, shell), new THREE.Mesh(lead, dark), new THREE.Mesh(pins, gold), new THREE.Mesh(face, label));
    scene.add(g);
    const home = box.localToWorld(cartHome(i));
    const way = new THREE.CatmullRomCurve3([
      home, home.clone().addScaledVector(up, 0.2), // straight up out of the foam
      home.clone().lerp(mouth, 0.5).addScaledVector(up, 0.42).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(boxQ), -0.2),
      mouth.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(slotQ), -0.12), mouth,
    ], false, 'centripetal');
    return { id: p.id, g, home, way, at: 0, lift: 0, want: 0, run: null as gsap.core.Timeline | null };
  });
  type Cart = (typeof carts)[number];
  function pose(c: Cart) {
    const { g, at, home, way, lift } = c;
    if (at <= 0) g.position.copy(home).addScaledVector(up, lift * 0.05 * size);
    else if (at < MOUTH) way.getPointAt(at / MOUTH, g.position);
    else g.position.lerpVectors(mouth, seat, (at - MOUTH) / (1 - MOUTH));
    const turn = THREE.MathUtils.smoothstep(at / MOUTH, 0.1, 0.95);
    g.quaternion.slerpQuaternions(boxQ, slotQ, turn);
    g.scale.setScalar(THREE.MathUtils.lerp(size, 1, turn));
    changed();
  }
  carts.forEach(pose);

  let docked: string | null = null;
  /** Plugs in one project's cartridge, and sends any other one home. `wait` lets the camera get there first. */
  function dock(id: string | null, wait = 0, instant = false) {
    if (id === docked) return;
    const swap = docked !== null && id !== null;
    docked = id;
    for (const c of carts) {
      const goal = c.id === id ? 1 : 0;
      if (!goal && !c.at && !c.run) continue;
      c.run?.kill();
      c.run = null;
      if (instant || motion.reduced()) {
        c.at = goal;
        pose(c);
        continue;
      }
      const t = (c.run = gsap.timeline({ onUpdate: () => pose(c), onComplete: () => void (c.run = null) }));
      if (goal) {
        t.to(c, { at: MOUTH, duration: 0.85, ease: 'power2.inOut', delay: wait + (swap ? 0.25 : 0) })
          .add(() => sound.play('dock')) // it scrapes in, and clicks as the cartridge seats
          .to(c, { at: 0.95, duration: 0.24, ease: 'sine.inOut' })
          .to(c, { at: 1, duration: 0.05, ease: 'power2.in' });
      } else {
        if (c.at > MOUTH) t.add(() => sound.play('eject')).to(c, { at: MOUTH, duration: 0.16, ease: 'power2.out' });
        t.to(c, { at: 0, duration: 0.8, ease: 'power2.inOut' });
      }
    }
  }
  /** Every frame: a cartridge under the pointer rises a little, and all of them do when the whole box is. */
  function peek(over: (id: string) => number, dt: number) {
    for (const c of carts) {
      const want = c.at ? 0 : over(c.id);
      if (c.lift === want) continue;
      c.lift += (want - c.lift) * (1 - Math.exp(-dt / 0.06));
      if (motion.reduced() || Math.abs(want - c.lift) < 0.004) c.lift = want;
      pose(c);
    }
  }
  /** The corners of cartridge i lying in the box, for the clear button over it. */
  const corners = (i: number) => [[-1, CART.lead], [1, CART.lead], [1, -CART.head], [-1, -CART.head]].map(([x, y]) =>
    box.localToWorld(cartHome(i).add(new THREE.Vector3((x * CART.w) / 2, y, CART.t / 2))));
  return { groups: carts.map((c) => c.g), dock, peek, corners, docked: () => docked };
}
