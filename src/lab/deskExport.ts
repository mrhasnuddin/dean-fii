// Sends the desk to Blender: for each layout one GLB (props, plus the device and its cable to shade the desk) and one
// JSON of cameras and lights. Written through the dev server's /__capture
// endpoint, which names everything .png; scripts/desk/render.py knows. See deskLayout.ts.
import '@fontsource/apfel-grotezk/400.css';
import '@fontsource/apfel-grotezk/700.css';
import '../styles/site.css';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createWallet } from '../device/wallet';
import { paintBadge } from './deskBadge';
import { BAKED_SUN, BULB, layCable, layDevice, PLATE, placeDesk, RANGE, SHEET_Z, sunPosition, threeKeys, type Layout } from './deskLayout';
import { buildDesk } from './deskProps';

const log = document.getElementById('log')!;
const send = async (name: string, data: ArrayBuffer | string) => {
  const url = await new Promise<string>((done) => {
    const r = new FileReader();
    r.onload = () => done(String(r.result));
    r.readAsDataURL(new Blob([data]));
  });
  const res = await fetch(`/__capture?name=${name}`, { method: 'POST', body: url.slice(url.indexOf(',') + 1) });
  log.textContent += `\n${name} ${res.ok ? 'ok' : res.status}`;
};
await Promise.all(['400 40px "Apfel Grotezk"', '700 40px "Apfel Grotezk"'].map((f) => document.fonts.load(f)));

for (const { side, cv } of await paintBadge('/dean%202.jpeg')) {
  await send(`desk-badge-${side}`, await new Promise<ArrayBuffer>((done) => cv.toBlob((b) => void b!.arrayBuffer().then(done))));
}
let sun: number[] = [];
for (const layout of ['wide', 'tall'] as Layout[]) {
  const scene = new THREE.Scene();
  const desk = buildDesk(layout, true);
  placeDesk(desk);
  // The process sheet is live and slides about (deskPlan.ts), so its light is baked apart: how a sheet as wide as the
  // whole back of the desk would look. render.py hides it from the other pictures.
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.2), new THREE.MeshStandardMaterial({ name: 'sheet-light', color: '#fff' }));
  sheet.name = 'sheet-light';
  sheet.position.set(0, 1.6, SHEET_Z);
  desk.add(sheet);
  const { root, cableAnchor, runtime } = createWallet();
  threeKeys(runtime);
  const device = new THREE.Group();
  device.name = 'device';
  device.add(root);
  layDevice(device, desk);
  scene.add(desk, device);
  sun = sunPosition(desk, BAKED_SUN.az, BAKED_SUN.el).toArray();
  const cable = layCable(cableAnchor, desk, layout);
  scene.add(cable);
  scene.updateMatrixWorld(true);
  // Nothing on the back may poke through the pad.
  const toDesk = desk.matrixWorld.clone().invert();
  let low = Infinity;
  const v = new THREE.Vector3();
  device.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 7) low = Math.min(low, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(toDesk).z);
  });
  log.textContent += `\n${layout}: device's lowest point ${low.toFixed(4)} W above the desk`;
  await send(`desk-${layout}`, (await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true, maxTextureSize: 4096 })) as ArrayBuffer);
}
await send('desk-scene', JSON.stringify({ plate: PLATE, sun, bulb: BULB, range: RANGE }));
log.textContent += '\ndone';
