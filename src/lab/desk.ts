// The home page (docs/revamp-2027.md): the live device lying on a maker's desk, in the light of the
// real hour in Kuala Lumpur. What never moves is baked by Blender (room light, the lamp's glow, the desk's materials
// in the sun) and projected back onto the props' bare shapes; the sun is live: its direction, colour, the blinds it
// falls through, every shadow it casts, the rays in the air, and the same pattern on the HTML screen.
// Units: W (the device's body width = 1).
import '@fontsource/apfel-grotezk/400.css';
import '@fontsource/apfel-grotezk/700.css';
import '@fontsource-variable/geist';
import '@fontsource-variable/jetbrains-mono';
import '../styles/site.css';
import gsap from 'gsap';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { contact, emailAddress, mailtoHref, whatsappDisplay, whatsappHref } from '../content/contact';
import { archiveWorks, isArchive } from '../content/portfolio';
import { KNOB } from '../device/sideParts';
import { loadBakedEnvironment } from '../device/studioEnvironment';
import { BODY } from '../device/walletRefine';
import { motion } from '../motion';
import { createStage } from '../scene/stage';
import { copyText } from '../ui/clipboard';
import { BADGE, cardCorners, createBadge, litCorners, rowCorners } from './deskBadge';
import { BAKED_SUN, BULB, deskTime, layCable, layDevice, layoutFor, lift, lightAt, paintWindow, placeDesk, PLACES, plateCamera, RANGE, SUN_ANGLE, sunPosition, threeKeys, VIEW, WATCH, type Light } from './deskLayout';
import { buildDesk } from './deskProps';
import { BOX, createCarts } from './deskCarts';
import { createPlan, printPlan } from './deskPlan';
import { createDeskScreen, isEvent, isWork, TABS, type Tab } from './deskScreen';
import { sound } from './deskSound';
import { createWatchFace, SPLIT, STOP } from './deskWatchFace';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
// A little more contrast and colour than three's plain AgX, for everything drawn here.
const agx = 'color = agxDefaultContrastApprox( color );';
if (!THREE.ShaderChunk.tonemapping_pars_fragment.includes(agx)) throw new Error('three changed its AgX code');
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(agx, `${agx}
	color = pow( max( color, 0.0 ), vec3( 1.2 ) );
	color = max( mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), color, 1.14 ), 0.0 );`);
const layout = layoutFor(innerWidth / innerHeight);
// Everything below is built for one arrangement. When the window changes to the other (a phone turned over, a window dragged
// narrow) the page goes dark, as when it loads, and starts again at the same place with the right one.
let relayout = 0;
addEventListener('resize', () => {
  clearTimeout(relayout);
  const fits = layoutFor(innerWidth / innerHeight) === layout;
  document.body.classList.toggle('relayout', !fits);
  if (!fits) relayout = window.setTimeout(() => location.reload(), 250);
});
// Unpacked off the main thread: as ordinary images they'd hold the page up at first use, the lamp's in the middle of a move.
const plates = new THREE.ImageBitmapLoader().setPath('/media/desk/').setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const plate = (name: string, set = `${layout}-`) =>
  plates.loadAsync(`${set}${name}.webp`).then((bitmap) => {
    const t = new THREE.Texture(bitmap);
    t.flipY = false; // done in unpacking
    t.needsUpdate = true;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });
const [env, room, sunlit, sheetRoom, art, badgeFront, badgeBack] = await Promise.all([loadBakedEnvironment(), plate('room'), plate('sun'), plate('sheet-room'), printPlan(layout), plate('front', 'badge-'), plate('back', 'badge-'), document.fonts.load('700 40px "Apfel Grotezk"').catch(() => {})]);
// Built in steps, with a breath between them, so the page answers while it gets ready. What is on it meanwhile is a picture (index.html).
const breathe = () => new Promise<void>((r) => setTimeout(r));
await breathe();
const desk = buildDesk(layout, false);
placeDesk(desk);
await breathe();
let built!: () => void;
const stage = await (async () => {
  try {
    return createStage($<HTMLCanvasElement>('#webgl'), $('#css3d'), env, { built: new Promise((r) => (built = r)) });
  } catch (e) { // No 3D here, nor for search engines: the site before 2027 takes over at this same address. Its List view needs none.
    history.replaceState(null, '', location.hash.replace('#works/', '#/work/').replace('#events/', '#/stage/') || location.pathname);
    const page = await (await fetch('/classic.html')).text();
    document.open();
    document.write(page);
    document.close();
    throw e; // nothing below can run
  }
})();
delete stage.wallet.runtime.meshes['back-plate']; // it lies on its back: without this the stage skips the stickers there, which hold the page up for a second
const { scene, renderer, camera, rig, wallet, screen, cable } = stage;

// ---------------------------------------------------------------- the device at rest on the pad
stage.follow(false);
stage.calm(true);
cable.setPaused(true); // the swinging cable is for a hanging device; this one lies on the desk
await breathe();
threeKeys(wallet.runtime);
layDevice(rig, desk);
const lead = layCable(wallet.cableAnchor, desk, layout);
scene.add(lead);
screen.setMode('hello');

// ---------------------------------------------------------------- light
const phone = matchMedia('(pointer: coarse)').matches; // half the detail where nothing can be seen of it
const gobo = new THREE.CanvasTexture(paintWindow(1024));
const sun = new THREE.SpotLight('#fff', Math.PI, 0, SUN_ANGLE, 0.2, 0);
sun.map = gobo;
sun.castShadow = true;
sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
sun.shadow.camera.near = 4;
sun.shadow.camera.far = 13;
sun.shadow.bias = phone ? -0.001 : -0.0005; // with half the detail, twice the room, or edges shade themselves in stripes
sun.shadow.normalBias = phone ? 0.02 : 0.01;
sun.shadow.radius = 2.5;
desk.localToWorld(sun.target.position.set(0.1, -0.1, 0));
const bulb = new THREE.SpotLight('#ffc88c', 0, 0, BULB.angle, 1, 2); // the lamp, for the device only: the desk has it baked
bulb.position.set(...BULB.at);
bulb.target.position.set(...BULB.to);
const fill = new THREE.HemisphereLight('#fff', '#4a4238', 1);
scene.add(sun, sun.target, bulb, bulb.target, fill);
for (const o of [...scene.children]) if (o instanceof THREE.DirectionalLight) o.removeFromParent(); // the studio's lights
// The badge: a live screen.
const badge = new THREE.Group();
const { group: card, screen: page } = createBadge(badgeFront, badgeBack, layout === 'wide' ? 42 : 30);
{
  const [x, y, turn, k] = PLACES[layout].badge;
  badge.position.set(x, y, lift(layout, 'badge') + (BADGE.t / 2 + 0.001) * k);
  badge.rotation.z = turn;
  badge.scale.setScalar(k);
  desk.add(badge.add(card));
}
// The archive's six cartridges, live over their baked box.
const crate = desk.getObjectByName('box')!;
const carts = createCarts(scene, crate, wallet.memorySlot, () => { renderer.shadowMap.needsUpdate = true; });
const wrist = desk.getObjectByName('watch-head')!; // the watch without its strap
const shiny: [THREE.MeshStandardMaterial, number][] = [];
const metals = new Set<THREE.MeshStandardMaterial>(); // the watch's
wrist.traverse((o) => { if (o instanceof THREE.Mesh) metals.add(o.material); });
for (const live of [wallet.root, card, lead, wrist, ...carts.groups]) live.traverse((o) => {
  if (!(o instanceof THREE.Mesh)) return;
  o.castShadow = o.receiveShadow = true;
  for (const m of [o.material].flat()) if (m instanceof THREE.MeshStandardMaterial && !shiny.some(([s]) => s === m)) {
    m.envMap ??= scene.environment; // or three ignores its envMapIntensity
    shiny.push([m, m.envMapIntensity]);
  }
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // only the sun and the cartridges move: redraw shadows when they do

// ---------------------------------------------------------------- the desk: bare shapes wearing the baked pictures
const cam = plateCamera(layout);
const noShadow = new THREE.DepthTexture(1, 1); // until the first frame has drawn the real one
noShadow.compareFunction = THREE.LessEqualCompare;
noShadow.needsUpdate = true;
// How far the baked pictures could see, so that a spot some object hid from them doesn't wear that object's picture.
const depth = [phone ? 1024 : 2048, Math.round((phone ? 1024 : 2048) / cam.aspect)] as const;
const seen = new THREE.WebGLRenderTarget(...depth, { depthTexture: new THREE.DepthTexture(...depth, THREE.FloatType) });
/** The three lit screens: device, badge, watch. In the dark each one spills light on what lies around it. */
const glow = {
  glowAt: { value: [0, 1, 2].map(() => new THREE.Matrix4()) }, // from the world to the screen's own plane
  glowBox: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, // half width, half height, corner, reach
  glowCol: { value: [0, 1, 2].map(() => new THREE.Color(0, 0, 0)) },
  dark: { value: 0 },
};
const EDGE = 'float edge(vec2 p, vec4 b) { vec2 d = abs(p) - b.xy + b.z; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - b.z; }';
const deskMat = new THREE.ShaderMaterial({
  uniforms: {
    room: { value: room }, sunlit: { value: sunlit }, lamp: { value: null }, gobo: { value: gobo }, shadow: { value: noShadow },
    seen: { value: seen.depthTexture }, eye: { value: cam.position }, reach: { value: new THREE.Vector2(cam.near, cam.far) },
    plate: { value: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }, light: { value: sun.shadow.matrix },
    sunAt: { value: new THREE.Vector3() }, bakedAt: { value: sunPosition(desk, BAKED_SUN.az, BAKED_SUN.el) },
    sunCol: { value: new THREE.Color() }, skyCol: { value: new THREE.Color() }, lampOn: { value: 0 }, ...glow,
  },
  vertexShader: `uniform mat4 plate, light; varying vec4 vPlate, vLight; varying vec3 vPos, vNor;
    #ifdef SHEET
      uniform float curl; varying vec2 vUv;
    #endif
    void main() {
      vPos = position; vNor = normal; // already in world space
      #ifdef SHEET // the process sheet moves, and never lies quite flat
        vec3 wave = curl * vec3(.021 * cos(position.x * 3. + position.y * 2.), .014 * cos(position.x * 3. + position.y * 2.), .007 + .007 * sin(position.x * 3. + position.y * 2.));
        vPos = (modelMatrix * vec4(position.xy, wave.z, 1.)).xyz; vNor = normalize(mat3(modelMatrix) * vec3(-wave.xy, 1.)); vUv = uv;
      #endif
      vPlate = plate * vec4(vPos, 1.); vLight = light * vec4(vPos + vNor * .008, 1.);
      gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.);
    }`,
  fragmentShader: `uniform sampler2D room, sunlit, lamp, gobo; uniform highp sampler2D seen; uniform highp sampler2DShadow shadow;
    uniform mat4 plate; uniform vec3 eye; uniform vec2 reach;
    uniform vec3 sunAt, bakedAt, sunCol, skyCol, glowCol[3]; uniform mat4 glowAt[3]; uniform vec4 glowBox[3]; uniform float lampOn, dark;
    varying vec4 vPlate, vLight; varying vec3 vPos, vNor;
    ${EDGE}
    #ifdef SHEET
      uniform sampler2D art; uniform vec3 litSun, litShade; uniform vec2 lifted; varying vec2 vUv;
    #endif
    bool hidden(vec4 p) {
      float z = textureLod(seen, p.xy / p.w * .5 + .5, 0.).r * 2. - 1.;
      return p.w > 2. * reach.x * reach.y / (reach.x + reach.y - z * (reach.y - reach.x)) + .012;
    }
    void main() {
      vec4 at = vPlate;
      vec2 dx = dFdx(at.xy / at.w) * .5, dy = dFdy(at.xy / at.w) * .5; // by hand: the walk below jumps from pixel to pixel
      vec3 n = normalize(vNor), away = vPos - eye;
      away = normalize(away - n * dot(away, n) + 1e-5); // along the surface, away from the plate camera
      #ifndef SHEET
      if (hidden(at) || hidden(plate * vec4(vPos - away * .005, 1.))) { // hidden, or on the soft edge of it: walk out to where the picture sees this surface again
        float near = 0., far = .008;
        for (int i = 0; i < 14 && hidden(plate * vec4(vPos + away * far, 1.)); i++) { near = far; far *= 1.35; }
        if (far < .5) {
          for (int i = 0; i < 5; i++) { float mid = (near + far) * .5; if (hidden(plate * vec4(vPos + away * mid, 1.))) near = mid; else far = mid; }
          at = plate * vec4(vPos + away * (far + .006 + abs(mod(far + .014, .028) - .014)), 1.); // and repeat the strip just past the edge
        }
      }
      vec3 ink = vec3(1.);
      #else // its pictures are of the light on white paper, behind everything too
      vec3 ink = texture2D(art, vUv).rgb / .8;
      #endif
      vec2 uv = at.xy / at.w * .5 + .5;
      vec3 soft = textureGrad(room, uv, dx, dy).rgb * ink;
      vec3 c = soft * (skyCol + sunCol * .07); // the sun also brightens the room a little
      if (lampOn > .002) c += textureGrad(lamp, uv, dx, dy).rgb * ink * lampOn;
      vec3 l = vLight.xyz / vLight.w;
      float up = dot(n, normalize(sunAt - vPos));
      float open = texture2D(gobo, l.xy).r * smoothstep(.5, .44, distance(l.xy, vec2(.5)));
      if (up > 0. && open > .004) {
        float s = 0.;
        for (int i = 0; i < 12; i++) { // a soft-edged shadow: 12 taps on a spiral, each already smoothed by the GPU
          float r = sqrt((float(i) + .5) / 12.) * 3.4 / 2048., a = float(i) * 2.39996;
          s += texture(shadow, vec3(l.xy + r * vec2(cos(a), sin(a)), l.z - .0006));
        }
        // The picture was lit from bakedAt; correct it for where the sun is now.
        #ifdef SHEET
          vec3 bare = ink * .86; // what Blender's sun gives white paper, over the range the pictures are stored in
        #else
          vec3 bare = textureGrad(sunlit, uv, dx, dy).rgb;
        #endif
        c += bare * sunCol * open * (s / 12.) * min(up / max(dot(n, normalize(bakedAt - vPos)), .22), 1.8);
      }
      if (dark > .002) for (int i = 0; i < 3; i++) {
        vec3 q = (glowAt[i] * vec4(vPos, 1.)).xyz, to = vec3(clamp(q.xy, -glowBox[i].xy, glowBox[i].xy) - q.xy, -q.z);
        float facing = dot(mat3(glowAt[i]) * n, to / max(length(to), .02)) * .5 + .5;
        c += soft * glowCol[i] * facing * exp(-length(vec2(max(edge(q.xy, glowBox[i]), 0.), q.z * .5)) / glowBox[i].w);
      }
      vec2 off = max(abs(uv - .5) - .49, 0.);
      gl_FragColor = vec4(c * ${RANGE.toFixed(2)} * exp(-length(off) * 9.), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #ifdef SHEET // off the desk it takes on the light of the HTML sheet (lightSheet below), or it would show the shade under the lamp in mid-air
        vec3 lit = mix(vec3(1.), max(texture2D(gobo, l.xy).r * litSun, litShade), lifted.y);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, sRGBTransferOETF(texture2D(art, vUv)).rgb * lit, lifted.x);
      #endif
    }`,
});
const sheetMat = new THREE.ShaderMaterial({
  defines: { SHEET: '' }, vertexShader: deskMat.vertexShader, fragmentShader: deskMat.fragmentShader,
  uniforms: { ...deskMat.uniforms, room: { value: sheetRoom }, lamp: { value: null }, art: { value: art }, curl: { value: 1 }, litSun: { value: new THREE.Color() }, litShade: { value: new THREE.Color() }, lifted: { value: new THREE.Vector2() } },
});
await breathe();
const plan = createPlan(layout, desk, sheetMat);
scene.add(plan.mesh);
badge.updateWorldMatrix(true, true);
scene.attach(badge);
const flat: THREE.BufferGeometry[] = [];
const solid: THREE.BufferGeometry[] = [];
const worn: THREE.BufferGeometry[] = []; // the watch's head: live, but in the baked pictures too, so it counts for what they could see
desk.updateMatrixWorld(true);
const touch = ['power', 'half', 'up', 'down'].map((k) => desk.getObjectByName(`lamp-${k}`) as THREE.Mesh); // the lamp's buttons, live
const touchAt = touch.map(({ position: p, parent }, i) => { // each one's share of the strip they sit on
  const [l, r] = [i ? -0.07 : -0.12, i < 3 ? 0.07 : 0.12];
  return [[l, -0.12], [r, -0.12], [r, 0.14], [l, 0.14]].map(([x, y]) => parent!.localToWorld(new THREE.Vector3(p.x + x, p.y + y, p.z)));
});
desk.traverse((o) => {
  if (!(o instanceof THREE.Mesh) || touch.includes(o)) return;
  const g = o.geometry.index ? o.geometry.clone() : o.geometry.clone().setIndex([...Array(o.geometry.attributes.position.count).keys()]);
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  let up: THREE.Object3D | null = o;
  while (up && up !== wrist) up = up.parent;
  (up ? worn : /^(desk-top|mat)/.test(o.material.name || '') || o.name === 'desk-top' ? flat : solid).push(g.applyMatrix4(o.matrixWorld));
});
const inks = touch.map((o) => {
  scene.attach(o);
  return (o.material = new THREE.MeshBasicMaterial());
});
const shapes = [flat, solid].map((set) => new THREE.Mesh(mergeGeometries(set), deskMat));
shapes[1].castShadow = true;
{
  const hull = new THREE.Scene().add(...shapes, new THREE.Mesh(mergeGeometries(worn)));
  hull.overrideMaterial = new THREE.MeshBasicMaterial();
  renderer.setRenderTarget(seen);
  renderer.render(hull, cam);
  // The shadows' shaders, which the stage's own compile leaves out: started here, or they'd hold up the first frame.
  const casts = new THREE.Group().add(...[THREE.BackSide, THREE.DoubleSide].map((side) => new THREE.Mesh(shapes[0].geometry, new THREE.MeshDepthMaterial({ side }))));
  void renderer.compileAsync(casts, sun.shadow.camera, scene);
  renderer.setRenderTarget(null);
}
scene.add(...shapes);
scene.attach(wrist);

// ---------------------------------------------------------------- the watch's face
await breathe();
const watchFace = createWatchFace();
let watchLit: THREE.MeshBasicMaterial;
let hundredths: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
const watchAt: THREE.Vector3[] = [];
{
  // Added over the baked black glass, so the glass keeps its reflections.
  const face = new THREE.Mesh(new THREE.CircleGeometry(WATCH.face.r, 64), watchLit = new THREE.MeshBasicMaterial({ map: watchFace.texture, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  wrist.add(face);
  const u = WATCH.face.r / 256; // the picture's units
  hundredths = new THREE.Mesh(new THREE.PlaneGeometry(SPLIT.w * u, SPLIT.h * u), watchLit.clone());
  hundredths.material.map = watchFace.split;
  hundredths.position.set((SPLIT.x + SPLIT.w / 2 - 256) * u, (256 - SPLIT.y - SPLIT.h / 2) * u, 0.0002);
  hundredths.visible = false;
  face.add(hundredths);
  face.position.z = WATCH.face.z;
  face.updateWorldMatrix(true, false);
  watchAt.push(...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => face.localToWorld(new THREE.Vector3(x * WATCH.face.r, y * WATCH.face.r, 0))));
}
let stopping = false; // the stopwatch is on the face, not the time
let [counted, since] = [0, 0]; // ms up to its last stop, and when it was started again (0: it stands still)
const elapsed = () => counted + (since && performance.now() - since);
// Selangor's weather (Shah Alam, its capital), from MET Norway's open data (CC BY 4.0: credit "MET Norway" on the site, see the plan).
let weather = '';
async function askWeather() {
  try {
    const reply = await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=3.07&lon=101.52', { signal: AbortSignal.timeout(8000) });
    const hours: { time: string; data: { instant: { details: { air_temperature: number } }; next_1_hours: { summary: { symbol_code: string } } } }[] = (await reply.json()).properties.timeseries;
    const { data } = hours.filter((h) => Date.parse(h.time) <= Date.now()).pop() ?? hours[0];
    const code = data.next_1_hours.summary.symbol_code;
    const sky = ([[/thunder/, 'Stormy'], [/rain/, 'Rainy'], [/fog/, 'Foggy'], [/cloudy/, 'Cloudy'], [/clear|fair/, 'Clear']] as const).find(([is]) => is.test(code))?.[1] ?? '';
    weather = `${Math.round(data.instant.details.air_temperature)}°C  ${sky}`;
  } catch {
    weather = ''; // no old readings
  }
  faceShown = '';
}
// Selangor's prayer times, from JAKIM's own e-Solat service (zone SGR01: Shah Alam, Petaling, Gombak, Sepang), with Dean's names for them. Never worked out here.
const PRAYERS = [['fajr', 'Subuh'], ['dhuhr', 'Zohor'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']] as const;
let prayers: { name: string; at: number; time: string }[] = []; // today's, then tomorrow's; `at` in hours from today's midnight
let prayersFor = '';
const klDay = (ahead: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(Date.now() + ahead * 864e5);
async function askPrayers() {
  const today = klDay(0);
  if (prayersFor === today) return;
  const ask = async (day: string): Promise<Record<string, string>[]> => {
    const body = new URLSearchParams({ datestart: day, dateend: day }); // one day at a time: JAKIM can't answer across New Year
    const reply = await fetch('https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&zone=SGR01&period=duration', { method: 'POST', body, signal: AbortSignal.timeout(8000) });
    return (await reply.json()).prayerTime;
  };
  try {
    const days = (await Promise.all([ask(today), ask(klDay(1))])).flat();
    prayers = days.flatMap((d, i) => PRAYERS.map(([key, name]) => {
      const [time, h, m] = /^(\d\d):(\d\d)/.exec(d[key])!;
      return { name, at: 24 * i + +h + +m / 60, time };
    }));
    prayersFor = today;
    faceShown = '';
  } catch { /* asked again in five minutes; until then the line stays off the watch */ }
}
let faceShown = '';
let csShown = -1;
/** Redraws the watch when its minute, its colon or its readings change. */
function runWatch() {
  if (stopping) {
    const ms = elapsed();
    const now = `${Math.floor(ms / 1000)} ${!!since} ${!!ms}`;
    if (faceShown !== now) watchFace.drawStop(ms, !!since);
    faceShown = now;
    const cs = Math.floor(ms / 10);
    if (csShown !== cs) watchFace.drawSplit(ms);
    csShown = cs;
    hundredths.material.color.copy(watchLit.color);
    return;
  }
  const real = deskTime();
  const time = clock(picked ?? real.hour);
  const colon = motion.reduced() || Date.now() % 1000 < 500;
  if (faceShown === time + colon) return;
  faceShown = time + colon;
  const next = prayersFor === klDay(0) ? prayers.find((p) => p.at >= Math.floor((picked ?? real.hour) * 60 + 1e-6) / 60 - 1e-6) : undefined;
  watchFace.draw(time, colon, `Selangor  ${weather}`.trim(), next && `${next.name}  ${next.time}`);
}
const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
const clock = (h: number) => `${two(h % 24)}:${two((h % 1) * 60 + 1e-6)}`;

// ---------------------------------------------------------------- the rays in the air, and dust in them
const rays = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { sunAt: { value: new THREE.Vector2() }, from: { value: new THREE.Vector2() }, aspect: { value: 1 }, tint: { value: new THREE.Color() }, time: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform vec2 sunAt, from; uniform vec3 tint; uniform float aspect, time; varying vec2 at;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() {
        // Parallel beams seem to fan out of the sun's vanishing point, so they are bands of its angle.
        vec2 p = at * vec2(aspect, 1.), q = p - sunAt;
        float a = atan(dot(q, vec2(-from.y, from.x)), dot(q, -from)) * length(sunAt) * 3.1;
        float beam = smoothstep(.36, .8, .62 * n(vec2(a, time * .05)) + .38 * n(vec2(a * 2.9 + 7., 9. - time * .035)));
        float along = dot(p, from);
        float haze = .75 + .5 * n(p * 1.3 - from * time * .03);
        gl_FragColor = vec4(tint * (beam + .12) * smoothstep(-1.3, 1.7, along) * haze + (h(gl_FragCoord.xy) - .5) / 255., 1.);
      }`,
  }),
);
rays.frustumCulled = false;
rays.renderOrder = 9;
scene.add(rays);
const speck = document.createElement('canvas');
speck.width = speck.height = 32;
{
  const c = speck.getContext('2d')!;
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#fff');
  g.addColorStop(1, '#fff0');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
}
const dust = new THREE.Points(
  new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 210 }, (_, i) => ((Math.sin(i * 91.7) * 43758.5) % 1) * [2.2, 1.4, 0.7][i % 3] + [0, -0.1, 0.9][i % 3]), 3)),
  new THREE.PointsMaterial({ map: new THREE.CanvasTexture(speck), size: 0.02, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
);
scene.add(dust);
const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: dust.material.map, color: '#ffc673', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
halo.position.z = 0.001;
touch[0].add(halo); // the power button's glow on the lamp's base

// ---------------------------------------------------------------- the same light on the HTML screen
const [overlay, planLight] = [0, 1].map(() => {
  const cv = document.createElement('canvas');
  cv.className = 'screen-light';
  cv.width = cv.height = 512;
  return cv;
});
planLight.className = 'sheet-light';
planLight.height = Math.round((planLight.width = Math.round(plan.w / (layout === 'wide' ? 10 : 5))) * plan.h / plan.w);
plan.paper.append(planLight);
const screenObj = wallet.screenSocket.children.find((o) => (o as { isCSS3DObject?: boolean }).isCSS3DObject)!;
const S = new THREE.Matrix4();
const H = new THREE.Matrix3();
const at = new THREE.Vector3();
/** Page px to window-texture px is a homography; its inverse, as a CSS matrix3d, lays the pattern on a w x h page. `inPx`: the page's px, from its middle, to the world. */
function placeLight(cv: HTMLElement, inPx: THREE.Matrix4, width: number, height: number) {
  S.multiplyMatrices(sun.shadow.matrix, inPx);
  const e = S.elements;
  const row = (r: number) => [e[r], -e[4 + r], e[12 + r] - (width / 2) * e[r] + (height / 2) * e[4 + r]];
  const [u, v, w] = [row(0), row(1), row(3)];
  H.set(...(u.map((k) => k * 512) as [number, number, number]), ...(w.map((k, i) => (k - v[i]) * 512) as [number, number, number]), ...(w as [number, number, number])).invert();
  const m = H.elements.map((k) => k / H.elements[8]);
  const css = `matrix3d(${m[0]},${m[1]},0,${m[2]},${m[3]},${m[4]},0,${m[5]},0,0,1,0,${m[6]},${m[7]},0,1)`;
  if (cv.style.transform !== css) cv.style.transform = css;
}
/** The same light on the sheet, worked out point by point at the sheet's own size: laying the big pattern on it leaves notches along its edges. */
const pattern = (() => { // read once, here: reading a canvas back later would stop the page
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }).getContext('2d', { willReadFrequently: true })!;
  c.drawImage(gobo.image as HTMLCanvasElement, 0, 0, 512, 512);
  const { data } = c.getImageData(0, 0, 512, 512);
  const open = new Float32Array(512 * 512);
  for (let i = 0; i < open.length; i++) open[i] = data[i * 4] / 255;
  return open;
})();
const sheetLight = new ImageData(planLight.width, planLight.height);
let sheetWas = '';
function lightSheet() {
  const e = S.multiplyMatrices(sun.shadow.matrix, plan.inPx()).elements;
  const { litSun: { value: lit }, litShade: { value: shade } } = sheetMat.uniforms;
  const now = `${e} ${lit.getHex()} ${shade.getHex()}`;
  if (now === sheetWas) return;
  sheetWas = now;
  const { width, height, data } = sheetLight;
  const texel = (k: number) => Math.min(Math.max(k * 512 - 0.5, 0), 510.999);
  for (let i = 0, row = 0; row < height; row++) {
    const y = (0.5 - (row + 0.5) / height) * plan.h;
    for (let col = 0; col < width; col++, i += 4) {
      const x = ((col + 0.5) / width - 0.5) * plan.w;
      const w = e[3] * x + e[7] * y + e[15];
      const u = texel((e[0] * x + e[4] * y + e[12]) / w);
      const v = texel(1 - (e[1] * x + e[5] * y + e[13]) / w);
      const [p, a, b] = [(v | 0) * 512 + (u | 0), u % 1, v % 1];
      const open = (pattern[p] * (1 - a) + pattern[p + 1] * a) * (1 - b) + (pattern[p + 512] * (1 - a) + pattern[p + 513] * a) * b;
      data[i] = 255 * Math.max(open * lit.r, shade.r);
      data[i + 1] = 255 * Math.max(open * lit.g, shade.g);
      data[i + 2] = 255 * Math.max(open * lit.b, shade.b);
      data[i + 3] = 255;
    }
  }
  planLight.getContext('2d')!.putImageData(sheetLight, 0, 0);
}
/** How paper looks in a given light, as a CSS colour to multiply by. The screen lights itself a little, so it can always be read. */
const paper = (c: THREE.Color, floor: number) => {
  const top = Math.max(c.r, c.g, c.b, 1e-4);
  const v = Math.max(1 - Math.exp(-2.4 * top), floor);
  const ch = (k: number) => Math.round(255 * Math.min(1, v * (0.45 + 0.55 * (k / top) ** 0.6)));
  return `rgb(${ch(c.r)},${ch(c.g)},${ch(c.b)})`;
};

// ---------------------------------------------------------------- the screens' own light, in the dark
const onCard = (p: THREE.Vector3[]) => p.map((v) => card.localToWorld(v));
const cardAt = onCard(cardCorners());
const airs = ([
  [[[-180, 240], [180, 240], [180, -240], [-180, -240]].map(([x, y]) => screenObj.localToWorld(new THREE.Vector3(x, y, 0))), 0.02, 0.42],
  [onCard(litCorners()), 0.03, 0.26],
  [watchAt, WATCH.face.r * PLACES[layout].watch[3], 0.15],
] as const).map(([[a, b, c, d], corner, reach], i) => {
  const [x, y] = [b.clone().sub(a), a.clone().sub(d)];
  const box = glow.glowBox.value[i].set(x.length() / 2, y.length() / 2, corner, reach);
  const frame = new THREE.Matrix4().makeBasis(x.normalize(), y.normalize(), x.clone().cross(y)).setPosition(a.clone().add(c).multiplyScalar(0.5));
  glow.glowAt.value[i].copy(frame).invert();
  // A faint halo over everything near the screen, as an eye or a lens sees it.
  const air = new THREE.Mesh(new THREE.PlaneGeometry(2 * (box.x + 3 * reach), 2 * (box.y + 3 * reach)), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { box: { value: box }, col: { value: glow.glowCol.value[i] } },
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec4 box; uniform vec3 col; varying vec2 at; ${EDGE}
      void main() {
        float d = edge(at, box), k = max(d, 0.) / box.w;
        gl_FragColor = vec4(col * .05 * exp(-k * 3.) * smoothstep(3., 1.5, k) * smoothstep(-.004, .004, d), 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
      }`,
  }));
  air.matrixAutoUpdate = false;
  air.matrix.copy(frame);
  air.renderOrder = 8;
  scene.add(air);
  return air;
});
const GLOWS = [new THREE.Color(0.36, 0.28, 0.19), new THREE.Color(0.15, 0.18, 0.34), new THREE.Color(0.035, 0.05, 0.01)];
const BLACK_PAGE = new THREE.Color(0.08, 0.08, 0.085); // the badge's second page gives little light
const cardLight = new THREE.Color();
function paintGlow() {
  page.power.value.copy(cardLight).multiplyScalar(1 + 0.5 * page.page.value); // white text on black can take more
  GLOWS.forEach((c, i) => {
    const out = glow.glowCol.value[i].copy(c);
    if (i === 1) out.lerp(BLACK_PAGE, page.page.value);
    out.multiplyScalar(glow.dark.value);
  });
  for (const a of airs) a.visible = glow.dark.value > 0.002;
}

// ---------------------------------------------------------------- the badge's two pages
const turnCard = $('#turn');
const reach = $('#reach'); // clear buttons over the second page's rows: email copies, the other two open
const rows = [...reach.children] as HTMLElement[];
const said = $('#reach b');
Object.assign(rows[1], { href: whatsappHref(), ariaLabel: `WhatsApp ${whatsappDisplay()}` });
Object.assign(rows[2], { href: contact.linkedin.url, ariaLabel: `LinkedIn ${contact.linkedin.label}` });
for (const [name, href] of [['linkedin', contact.linkedin.url], ['whatsapp', whatsappHref()], ['email', mailtoHref()]]) $<HTMLAnchorElement>(`[data-social=${name}]`).href = href;
let side = 0; // 0 front, 1 back
function changePage() {
  side = 1 - side;
  turnCard.setAttribute('aria-pressed', String(!!side));
  reach.hidden = true;
  said.textContent = '';
  gsap.to(page.page, { value: side, duration: motion.reduced() ? 0 : 1.25, ease: 'sine.inOut', overwrite: true, onComplete: () => { reach.hidden = !side; } });
}
/** Where it lies on the desk the badge is too small to read, or cut off: then the first press moves in on it, and the next turns it. */
let tight = layout === 'tall';
function isTight() {
  const p = cardAt.map((v) => at.copy(v).project(camera).toArray()).map(([x, y]) => [((x + 1) / 2) * innerWidth, ((1 - y) / 2) * innerHeight]);
  return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) < 230 || p.some(([x, y]) => x < 0 || y > innerHeight);
}
turnCard.addEventListener('click', () => (view === 'desk' && tight ? go('badge') : changePage()));
rows[0].addEventListener('click', async () => {
  said.textContent = (await copyText(emailAddress())) ? 'Copied' : emailAddress();
});
/** Lay a clear button over a part of the desk, cut to its angle. */
function cover(el: HTMLElement, corners: THREE.Vector3[]) {
  const p = corners.map((v) => {
    at.copy(v);
    at.project(camera);
    return [((at.x + 1) / 2) * innerWidth, ((1 - at.y) / 2) * innerHeight];
  });
  const [x, y] = [0, 1].map((k) => Math.min(...p.map((q) => q[k])));
  const [w, h] = [Math.max(...p.map((q) => q[0])) - x, Math.max(...p.map((q) => q[1])) - y];
  const css = `translate:${x.toFixed(1)}px ${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;clip-path:polygon(${p.map((q) => `${(q[0] - x).toFixed(1)}px ${(q[1] - y).toFixed(1)}px`).join()})`;
  if (el.dataset.at !== css) el.style.cssText = el.dataset.at = css;
}
const rowsAt = rows.map((_, i) => onCard(rowCorners(i)));

// ---------------------------------------------------------------- the lamp: on by itself after sunset, unless switched
let choice: boolean | null = null;
let lampOn = 0; // how much light it gives now, eased: 1 is what Blender baked
let lampWanted = false;
const HALF = 2; // looks half as bright as 4
let bright = 4; // 1 to 5
let before = bright; // what the half-light button goes back to
const amount = () => (bright / 4) ** 2; // squared, so the steps look even
const keys = [...$('#lamp').children] as HTMLElement[];
const press = [
  () => { choice = !lampWanted; },
  () => {
    if (lampWanted && bright === HALF) bright = before;
    else {
      if (bright !== HALF) before = bright;
      bright = HALF;
      choice = true;
    }
  },
  () => { if (lampWanted) bright = Math.min(5, bright + 1); else choice = true; },
  () => { if (lampWanted) bright = Math.max(1, bright - 1); },
];
keys.forEach((b, i) => b.addEventListener('click', () => {
  press[i]();
  relight();
  sound.play('beep');
}));
const canHover = matchMedia('(hover: hover)');
let heat = ''; // which button is under the pointer (1) or pressed (2)
function paintKeys() {
  const on = Math.min(1, lampOn * 16);
  inks.forEach((m, i) => {
    const lead = i === 0 || (i === 1 && lampWanted && bright === HALF);
    m.color.set('#c9ced8').multiplyScalar(THREE.MathUtils.clamp(level, 0.3, 0.8) * (i ? 0.75 : 1));
    m.color.lerp(new THREE.Color('#ffd28a').multiplyScalar(lead ? 1.7 : 0.5), on).multiplyScalar([1, 1.5, 2.2][+heat[i] || 0]);
  });
  halo.material.opacity = 0.55 * on;
}
let lampPlate: Promise<void> | null = null;
const needLampPlate = () => (lampPlate ??= Promise.all([plate('lamp'), plate('sheet-lamp')]).then(([desk, sheet]) => {
  deskMat.uniforms.lamp.value = desk;
  sheetMat.uniforms.lamp.value = sheet;
}));

// ---------------------------------------------------------------- now, or an hour picked with the dev server's slider
const slider = $<HTMLInputElement>('#hour');
$('.scrub').hidden = !import.meta.env.DEV;
const asked = new URLSearchParams(location.search).get('t');
let picked: number | null = asked === null ? null : +asked;
let light: Light;
let wasNight: boolean | null = null;
function relight() {
  const real = deskTime();
  const hour = picked ?? real.hour;
  light = lightAt(hour, real.rise, real.set);
  if (wasNight !== null && wasNight !== light.night) choice = null; // each dusk and dawn, the lamp minds itself again
  wasNight = light.night;
  lampWanted = choice ?? light.night;
  if (lampWanted) void needLampPlate();
  keys[0].setAttribute('aria-pressed', String(lampWanted));
  keys[1].setAttribute('aria-pressed', String(lampWanted && bright === HALF));

  sunPosition(desk, light.az, light.el, sun.position);
  sun.color.copy(light.sun);
  sun.updateMatrixWorld();
  sun.shadow.updateMatrices(sun);
  renderer.shadowMap.needsUpdate = true;
  const u = deskMat.uniforms;
  u.sunAt.value.copy(sun.position);
  u.sunCol.value.copy(light.sun);
  u.skyCol.value.copy(light.sky);
  runWatch();
  slider.value = String(hour);
  $('#at').textContent = clock(hour);
  $('#now').setAttribute('aria-pressed', String(picked === null));
  paintLamp();
}
let level = 1; // how light the room is, about
const closeUp = { badge: 0, watch: 0 }; // how far in the view is on these: up close they are as bright as by day
/** Everything that depends on both the hour and how far on the lamp is. */
function paintLamp() {
  deskMat.uniforms.lampOn.value = deskMat.uniforms.lamp.value ? lampOn : 0;
  bulb.intensity = 26 * lampOn;
  fill.color.copy(light.sky);
  fill.intensity = 2.2;
  level = Math.max(light.sky.r, light.sky.g, light.sky.b) + 0.22 * Math.max(light.sun.r, light.sun.g) + 0.2 * lampOn;
  for (const [m, base] of shiny) m.envMapIntensity = base * THREE.MathUtils.clamp(level * 1.1, 0.16, 1);
  for (const m of metals) m.envMapIntensity = THREE.MathUtils.lerp(m.envMapIntensity, 1, closeUp.watch); // or its crown could not be seen at night
  paintKeys();
  // Like phones, the screens follow the room. In the dark the device turns its front light up and leads; the badge and
  // the watch turn down, and go warmer, as behind a blue-light filter.
  const dark = (glow.dark.value = 1 - THREE.MathUtils.smoothstep(level + 0.25 * lampOn, 0.05, 0.7));
  const down = Math.sqrt(dark);
  cardLight.setRGB(1, 0.96 - 0.05 * down, 0.9 - 0.14 * down).multiplyScalar(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.62, 0.32, down), 0.8, closeUp.badge));
  watchLit.color.setScalar(THREE.MathUtils.lerp(0.85, 0.4, down * (1 - closeUp.watch)));
  rays.material.uniforms.tint.value.copy(light.sun).multiplyScalar(0.075 * light.rays);
  dust.material.color.copy(light.sun).multiplyScalar(0.5 * light.rays);
  const shade = light.sky.clone().add(new THREE.Color('#ffc88c').multiplyScalar(0.42 * lampOn)).add(new THREE.Color('#ffe9cd').multiplyScalar(THREE.MathUtils.lerp(0.12, 1.1, dark)));
  const c = overlay.getContext('2d')!;
  c.globalCompositeOperation = 'source-over';
  c.drawImage(gobo.image as HTMLCanvasElement, 0, 0, 512, 512);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = paper(shade.clone().add(light.sun), 0.5);
  c.fillRect(0, 0, 512, 512);
  c.globalCompositeOperation = 'lighten';
  c.fillStyle = paper(shade, 0.5);
  c.fillRect(0, 0, 512, 512);
  sheetMat.uniforms.litSun.value.setStyle(paper(shade.clone().add(light.sun), 0.5), THREE.LinearSRGBColorSpace); // as CSS has them, unconverted
  sheetMat.uniforms.litShade.value.setStyle(paper(shade, 0.5), THREE.LinearSRGBColorSpace);
}
slider.addEventListener('input', () => {
  picked = +slider.value;
  relight();
});
$('#now').addEventListener('click', () => {
  picked = null;
  relight();
});
relight();
lampOn = lampWanted ? amount() : 0;
if (lampWanted) await needLampPlate();
paintLamp();
setInterval(() => picked === null && !document.hidden && relight(), 10_000);
void askWeather();
void askPrayers();
setInterval(askPrayers, 5 * 60_000); // asks JAKIM once a day, or again after a failure
setInterval(() => !document.hidden && void askWeather(), 30 * 60_000);
if (!lampWanted) setTimeout(needLampPlate, 4000); // ready before anyone reaches for the switch

// ---------------------------------------------------------------- moving in on the device or the archive's box, or picking up the sheet
// The address says where you are: #works, #events and #about are the device's keys, #works/kairma a project, #archive the
// box of cartridges, #process the paper sheet, #badge and #watch those two, #404 and #blocks a game on the device, nothing the desk. A path this site doesn't have leads to the game. So the browser's own Back button works, and any page can be linked to. An archived project's cartridge is in the
// device exactly while the address is that project's.
const glass = createDeskScreen();
screen.el.append(glass.el);
const enter = $('#enter');
const soft = $('#soft');
const label = (name: string) => $(`[data-spot=${name}]`);
const archiveLabel = label('archive');
const shelf = $('#carts');
const stopwatch = $('#stopwatch');
const menu = $('#menu');
const links = archiveWorks.map((p) => {
  const a = document.createElement('a');
  a.className = 'hit';
  a.href = `#works/${p.id}`;
  a.ariaLabel = `${p.title}, ${p.category}`;
  shelf.lastElementChild!.before(a);
  return a;
});
const near = { device: 0, box: 0, plan: 0, badge: 0, watch: 0 }; // 0 at the desk, 1 square on to it
let view: 'desk' | keyof typeof near = 'desk';
let from = ''; // where Back leads out of the box: the desk, or the list it was opened from
let trip: gsap.core.Timeline | null = null;
let reading: gsap.core.Tween | null = null;
let started = false;
const zoomed = () => document.body.classList.contains('zoomed');
const go = (hash: string) => {
  if (hash) {
    location.hash = hash;
  } else if (location.hash || location.href.endsWith('#')) {
    history.pushState(null, '', `${location.pathname}${location.search}`);
    route();
  }
};
const BEFORE: Record<string, string> = { work: 'works', stage: 'events', about: 'about', tools: 'about', contact: 'badge' };
let routedHref = '';
function route() {
  if (!/^\/(index\.html)?$/.test(location.pathname)) history.replaceState(null, '', `/${location.search}${location.hash || '#404'}`);
  const [, old, item = ''] = location.hash.match(/^#\/(work|stage|about|tools|contact)(\/[\w-]+)?$/) ?? []; // a link to the site before 2027
  if (old) history.replaceState(null, '', BEFORE[old] ? `#${BEFORE[old]}${item}` : location.pathname);
  if (!location.hash && location.href.endsWith('#')) history.replaceState(null, '', `${location.pathname}${location.search}`);
  if (started && location.href === routedHref) return;
  routedHref = location.href;
  if (old === 'contact' && !side) changePage();
  const [, tab, id = ''] = location.hash.match(/^#(works|events|about)(?:\/([\w-]+))?$/) ?? [];
  const to = location.hash === '#404' ? 'lost' : location.hash === '#blocks' ? 'blocks' : !tab ? 'rest' : (tab === 'works' && isWork(id)) || (tab === 'events' && isEvent(id)) ? id : tab;
  const [was, calm] = [view, motion.reduced()];
  view = location.hash === '#archive' ? 'box' : location.hash === '#process' ? 'plan' : location.hash === '#badge' ? 'badge' : location.hash === '#watch' ? 'watch' : to !== 'rest' ? 'device' : 'desk';
  const moves = view !== was;
  if (moves && view === 'box' && !isArchive(glass.shown())) from = glass.shown() === 'works' ? 'works' : '';
  document.body.classList.toggle('zoomed', view !== 'desk');
  document.body.dataset.view = view;
  for (const a of menu.querySelectorAll('a')) a.toggleAttribute('aria-current', location.hash.split('/')[0] === a.hash);
  glass.el.inert = view !== 'device';
  shelf.inert = view !== 'box';
  $('#plan').inert = view !== 'plan';
  const small = view === 'badge' || view === 'watch';
  $('#close').inert = !small;
  stopwatch.hidden = view !== 'watch' || !stopping;
  if (tab) pressTab(tab as Tab);
  if (side && (view === 'desk' ? was === 'badge' : view !== 'badge')) changePage(); // the badge goes back to its front
  const cart = isArchive(to) ? to : null;
  const plugs = started && !calm && moves && cart !== null; // seen going in, so the screen and the camera wait for it
  carts.dock(cart, moves ? 0.25 : 0, !started);
  reading?.kill();
  const read = (hold: number) => {
    glass.show(to, hold);
    if (view === 'device') glass.el.querySelector<HTMLElement>('.ds-page, .ds-row.on, .ds-game')?.focus({ preventScroll: true });
  };
  if (plugs) reading = gsap.delayedCall(1.4, read, [260]); // on the cartridge's own clock, so a slow machine keeps them together
  else read(moves && !calm ? 430 : 0);
  if (moves && view === 'box') links[Math.max(0, archiveWorks.findIndex((p) => p.id === last))].focus({ preventScroll: true });
  if (moves && (view === 'plan' || small)) label(small ? 'out' : 'leave').focus({ preventScroll: true });
  if (moves && view === 'desk') (was === 'badge' ? turnCard : was === 'watch' ? $('#watch') : label(was === 'box' ? 'archive' : was === 'plan' ? 'process' : tabNow === 'about' ? 'about' : 'works')).focus({ preventScroll: true });
  if (cart) last = cart;
  if (moves) {
    trip?.kill();
    const go = (key: keyof typeof near, at: number) => trip!.to(near, { [key]: view === key ? 1 : 0, duration: calm ? 0 : key === 'plan' ? 1.3 : 1.1, ease: key === 'plan' ? 'power2.inOut' : 'power3.inOut' }, calm ? 0 : at);
    trip = gsap.timeline();
    go('device', plugs ? 1.15 : 0);
    go('box', view === 'box' && was === 'device' ? 0.3 : 0);
    for (const key of ['plan', 'badge', 'watch'] as const) go(key, 0);
    if (!calm && (view === 'plan' || was === 'plan')) trip.add(() => sound.play('paper'), view === 'plan' ? 0.08 : 0.62); // while it is on the desk: first on the way up, last on the way back
  }
  started = true;
}
let last = ''; // the cartridge used last
let tabNow: Tab = 'works'; // the device rests with its first key down
addEventListener('hashchange', route);
addEventListener('popstate', route);
for (const [b, to] of [[enter, 'works'], [label('works'), 'works'], [label('about'), 'about'], [$('#unbox'), 'archive'], [archiveLabel, 'archive'], [$('#unroll'), 'process'], [label('process'), 'process'], [$('#watch'), 'watch']] as const) b.addEventListener('click', () => go(to));
const menuOpen = () => menu.matches(':popover-open');
menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) menu.hidePopover(); });
document.addEventListener('click', (e) => {
  if (!(e.target as Element).closest('[data-contact]')) return;
  menu.hidePopover();
  if (view !== 'badge' && (tight || zoomed())) go(tight ? 'badge' : ''); // the badge is on the desk
  if (!side) changePage(); // its second page
});
const back = () => go(view === 'box' ? from : view !== 'device' ? '' : carts.docked() ? 'archive' : isWork(glass.shown()) ? 'works' : isEvent(glass.shown()) ? 'events' : '');
for (const name of ['back', 'leave', 'out']) label(name).addEventListener('click', back);
addEventListener('keydown', (e) => {
  if (!zoomed() || menuOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') {
    back();
  } else if (view === 'box') {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
    const next = step && links[links.indexOf(document.activeElement as HTMLAnchorElement) + step];
    if (!next) return;
    e.preventDefault();
    next.focus();
  } else if (view === 'plan') {
    if (plan.key(e.key)) e.preventDefault();
  } else if (view === 'device' && glass.key(e.key, e.repeat)) e.preventDefault();
});
// The device's own keys: the three tabs, back, and the coin (open, or the next page).
const finger = new THREE.Raycaster();
const { meshes, nodes } = wallet.runtime;
const DEVICE_KEYS: Record<string, () => void> = {
  'tab-01': () => go('works'), 'tab-02': () => go('events'), 'tab-03': () => go('about'), 'key-back': back,
  'key-confirm': () => glass.el.querySelector<HTMLElement>('.ds-open')?.click(),
  'volume-knob': turnKnob,
};
/** The gold knob on its side: an easter egg, from the desk too. */
const knobKey = $('#knob');
function turnKnob() {
  if (!motion.reduced()) gsap.to(meshes['volume-knob'].rotation, { y: '+=0.9', duration: 0.45, ease: 'power2.out' });
  go('blocks');
}
knobKey.addEventListener('click', turnKnob);
const metal = wallet.root.userData.materials as { champagne: THREE.Material; polymer: THREE.Material };
/** The open tab's key stays down, and is the champagne one. */
function pressTab(tab: Tab) {
  if (tab === tabNow) return;
  tabNow = tab;
  TABS.forEach((name, i) => {
    const id = `tab-0${i + 1}`;
    meshes[id].material = name === tab ? metal.champagne : metal.polymer;
    gsap.to(nodes[id].position, { y: name === tab ? 0.0015 : 0.0135, duration: motion.reduced() ? 0 : 0.16, ease: 'power2.out' });
  });
}
const keyAt = (e: MouseEvent) => {
  if (view !== 'device') return undefined;
  finger.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  return finger.intersectObjects(Object.keys(DEVICE_KEYS).map((id) => meshes[id]), true).map(({ object }) => Object.keys(DEVICE_KEYS).find((id) => meshes[id] === object || meshes[id].getObjectById(object.id)))[0];
};
let body = [0, 0, 0, 0]; // the outline on the page of what the view moved in on: left, top, right, bottom
const onBody = (e: MouseEvent) => e.clientX > body[0] && e.clientX < body[2] && e.clientY > body[1] && e.clientY < body[3];
soft.addEventListener('pointermove', (e) => { soft.style.cursor = keyAt(e) || !onBody(e) ? 'pointer' : ''; });
let closing = false; // this press only closes the menu
soft.addEventListener('pointerdown', () => { closing = menuOpen(); }, true);
soft.addEventListener('click', (e) => {
  if (closing) return;
  const id = keyAt(e);
  if (!id) return void (onBody(e) || go(''));
  const node = nodes[id];
  const rest = (node.userData.rest ??= node.position.z) as number;
  if (!motion.reduced() && id.startsWith('key')) gsap.timeline().to(node.position, { z: rest - 0.004, duration: 0.06, ease: 'power2.out' }).to(node.position, { z: rest, duration: 0.16, ease: 'power3.out' }); // a tab stays down
  DEVICE_KEYS[id]();
});

// The watch: its crown changes the time for a stopwatch and back, from the desk too, and the stopwatch has two buttons on
// the glass. Only those stop it or put it back: it runs on behind the time, and wherever the view goes.
const crownKey = $('#crown');
const [resetKey, runKey] = [...stopwatch.children] as HTMLElement[];
const crown = wrist.getObjectByName('watch-crown')!;
function showStop(on: boolean) {
  stopping = hundredths.visible = on;
  crownKey.setAttribute('aria-pressed', String(on));
  stopwatch.hidden = view !== 'watch' || !on;
  faceShown = '';
}
showStop(false);
crownKey.addEventListener('click', () => {
  showStop(!stopping);
  const [x, y] = [-0.009 * Math.cos(WATCH.crown), -0.009 * Math.sin(WATCH.crown)];
  if (!motion.reduced()) gsap.timeline().to(crown.position, { x, y, duration: 0.06, ease: 'power2.out' }).to(crown.position, { x: 0, y: 0, duration: 0.18, ease: 'power3.out' });
});
runKey.addEventListener('click', () => {
  [counted, since] = [elapsed(), since ? 0 : performance.now()];
  runKey.ariaLabel = since ? 'Stop' : 'Start';
});
resetKey.addEventListener('click', () => { [counted, since] = [0, since && performance.now()]; });

{ // the menu's sound switch
  const setting = $('[data-sound]');
  const say = () => { setting.setAttribute('aria-pressed', String(sound.enabled())); };
  setting.addEventListener('click', () => {
    sound.set(!sound.enabled());
    say();
  });
  say();
}

const rect = (o: THREE.Object3D, w: number, h: number, z: number) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => o.localToWorld(new THREE.Vector3((x * w) / 2, (y * h) / 2, z)));
const outline = rect(rig, BODY.w, BODY.h, BODY.t / 2);
const knobAt = (([inner, outer, half]) => [[half, inner], [half, outer], [-half, outer], [-half, inner]].map(([x, y]) => nodes['volume-knob'].localToWorld(new THREE.Vector3(x, y, KNOB.r))))(layout === 'wide' ? [-0.01, 0.11, 0.085] : [-0.04, 0.15, 0.1]); // more room for a thumb, as on the watch's crown
const boxAt = rect(crate, BOX.w, BOX.h, BOX.tall);
const sheetAt = plan.corners();
const cartsAt = links.map((_, i) => carts.corners(i));
const faceTop = WATCH.face.z;
const watchBox = rect(wrist, 0.66, 0.72, faceTop);
/** A part of the watch's face, given in its picture's units, as page corners. */
const onFace = (x: number, y: number, w: number, h: number) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => wrist.localToWorld(new THREE.Vector3((u / 256 - 1) * WATCH.face.r, (1 - v / 256) * WATCH.face.r, faceTop)));
const between = (STOP.reset + STOP.run) / 2;
const crownBox = (inner: number, outer: number, half: number) => [[inner, half], [outer, half], [outer, -half], [inner, -half]].map(([x, y]) => wrist.localToWorld(new THREE.Vector3(x, y, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), WATCH.crown).setZ(0.078)));
const crownAt = { near: crownBox(0.235, 0.365, 0.085), desk: layout === 'wide' ? crownBox(0.225, 0.375, 0.09) : crownBox(0.18, 0.43, 0.13) }; // on a phone's desk it is small: more room for a thumb
const stopAt = [
  onFace(between - 130, STOP.y - 62, 130, 124), onFace(between, STOP.y - 62, 130, 124),
];
/** What the view can move in on: its middle, which way it faces, the size to fit in the window, and its outline. */
const TARGETS = {
  box: { mid: crate.localToWorld(new THREE.Vector3(0, 0, BOX.foam.top)), square: crate.getWorldQuaternion(new THREE.Quaternion()), w: BOX.w * PLACES[layout].box[3], h: BOX.h * PLACES[layout].box[3], edge: boxAt },
  device: { mid: screenObj.getWorldPosition(new THREE.Vector3()), square: screenObj.getWorldQuaternion(new THREE.Quaternion()), w: 0.795, h: 1.06, edge: outline },
  badge: { mid: card.getWorldPosition(new THREE.Vector3()), square: card.getWorldQuaternion(new THREE.Quaternion()), w: BADGE.w * PLACES[layout].badge[3], h: BADGE.h * PLACES[layout].badge[3], edge: cardAt },
  watch: { mid: wrist.localToWorld(new THREE.Vector3(0, 0, faceTop)), square: wrist.getWorldQuaternion(new THREE.Quaternion()), w: 0.66 * PLACES[layout].watch[3], h: 0.72 * PLACES[layout].watch[3], edge: watchBox },
};
const toMid = new THREE.Vector3();
const turn = new THREE.Quaternion();
const html = $('#css3d');
/** Swings the camera around the middle of the target until it looks straight at it. The stage puts the camera back at the
    desk before every frame, so this always starts from there. Between two targets it is partly on its way to both. */
function approach() {
  camera.quaternion.identity();
  const tan = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  if (layout === 'wide') camera.position.z *= THREE.MathUtils.clamp(1.6 / camera.aspect, 1, 1.2); // a 4:3 window steps back, or it would lose the box and the lamp
  else { // see VIEW: between the header and the line at the foot of the page
    const [head, foot] = innerWidth > 760 ? [84, 56] : [66, 40];
    const need = VIEW.above + VIEW.device + VIEW.below;
    const px = Math.min(VIEW.share * innerWidth, (innerHeight - head - foot) / need); // per W
    const mid = head + (innerHeight - head - foot - need * px) * 0.4 + (VIEW.above + VIEW.device / 2) * px;
    camera.position.set(camera.position.x, VIEW.middle + (mid - innerHeight / 2) / px, innerHeight / px / tan);
  }
  camera.updateMatrixWorld();
  tight = isTight();
  const share = innerHeight < 560 ? 0.95 : 0.76; // of the page's height; a phone fills its width instead
  for (const name of ['box', 'device', 'badge', 'watch'] as const) {
    const k = near[name];
    if (!k) continue;
    const { mid, square, w, h } = TARGETS[name];
    const far = Math.max(h / share, w / (0.93 * camera.aspect)) / tan;
    toMid.copy(mid).sub(camera.position).applyQuaternion(turn.copy(camera.quaternion).invert());
    toMid.set(toMid.x * (1 - k), toMid.y * (1 - k), -((-toMid.z) ** (1 - k)) * far ** k);
    camera.quaternion.slerp(square, k);
    camera.position.copy(mid).sub(toMid.applyQuaternion(camera.quaternion));
  }
  camera.updateMatrixWorld();
  const lead = near.plan ? 'plan' : (['device', 'box', 'badge', 'watch'] as const).reduce((a, b) => (near[b] > near[a] ? b : a));
  if (closeUp.badge !== near.badge || closeUp.watch !== near.watch) {
    Object.assign(closeUp, { badge: near.badge, watch: near.watch });
    paintLamp();
  }
  const clear = THREE.MathUtils.smoothstep(near[lead], 0.45, 1);
  soft.style.opacity = String(clear);
  overlay.style.opacity = String(1 - 0.6 * near.device);
  planLight.style.opacity = String(1 - 0.6 * near.plan); // up close the front light is what you read by
  const haze = lead !== 'device' && clear ? `blur(${(7 * clear).toFixed(1)}px) brightness(${(1 - 0.44 * clear).toFixed(2)})` : ''; // the device's screen is HTML, above the soft layer
  if (html.style.filter !== haze) html.style.filter = haze;
  if (lead === 'plan') {
    body = [0, 0, 0, 0]; // the sheet is above all this, so whatever is pressed here is outside it
    soft.style.setProperty('--size', '0 0');
  }
  if (!near[lead] || lead === 'plan') return;
  const p = TARGETS[lead].edge.map((v) => at.copy(v).project(camera).toArray());
  body = [Math.min(...p.map(([x]) => x)) + 1, 1 - Math.max(...p.map(([, y]) => y)), Math.max(...p.map(([x]) => x)) + 1, 1 - Math.min(...p.map(([, y]) => y))].map((v, i) => (v / 2) * (i % 2 ? innerHeight : innerWidth));
  const pad = (body[2] - body[0]) * 0.17; // room for the tabs and side keys, and for the edge to fade
  soft.style.setProperty('--at', `${body[0] - pad}px ${body[1] - pad}px`);
  soft.style.setProperty('--size', `${body[2] - body[0] + 2 * pad}px ${body[3] - body[1] + 2 * pad}px`);
}

// ---------------------------------------------------------------- every frame
const spots: Record<string, THREE.Vector3> = {};
{
  const by = (name: 'badge' | 'box', x: number, y: number) => {
    const [px, py, turn, k] = PLACES[layout][name];
    return desk.localToWorld(new THREE.Vector3(x * k, y * k, 0.05).applyAxisAngle(new THREE.Vector3(0, 0, 1), turn).add(new THREE.Vector3(px, py, 0)));
  };
  spots.about = layout === 'wide' ? by('badge', -0.36, -0.58) : desk.localToWorld(new THREE.Vector3(-0.72, -0.64, 0.05));
  spots.archive = layout === 'wide' ? by('box', -0.46, -0.55) : desk.localToWorld(new THREE.Vector3(0.14, -0.82, 0.05));
  spots.back = by('box', -0.485, -0.52);
  spots.process = desk.localToWorld(layout === 'wide' ? new THREE.Vector3(0.62, 0.46, 0.05) : new THREE.Vector3(-0.9, 0.82, 0.05));
  spots.leave = new THREE.Vector3();
  spots.out = new THREE.Vector3();
  spots.works = rig.localToWorld(layout === 'wide' ? new THREE.Vector3(0.56, 0.12, 0) : new THREE.Vector3(0.58, -0.3, 0));
}
const spotsBar = $('#spots');
let t = 0;
stage.onFrame((dt) => {
  approach();
  plan.pose(near.plan, camera, innerWidth, innerHeight);
  label('leave').style.opacity = near.plan > 0.9 ? '' : '0'; // Back comes when the sheet has
  label('out').style.opacity = near.badge > 0.9 || near.watch > 0.9 ? '' : '0';
  document.body.classList.toggle('lifted', near.plan > 0.12);
  if (!motion.reduced()) t += dt;
  const want = lampWanted && deskMat.uniforms.lamp.value ? amount() : 0;
  if (lampOn !== want) {
    lampOn += (want - lampOn) * (1 - Math.exp(-dt / 0.07));
    if (motion.reduced() || Math.abs(want - lampOn) < 0.003) lampOn = want;
    paintLamp();
  }
  const now = keys.map((b) => (b.matches(':active') ? 2 : canHover.matches && b.matches(':hover') ? 1 : 0)).join('');
  if (now !== heat) {
    heat = now;
    paintKeys();
  }
  if (!motion.reduced()) page.time.value += dt * (0.3 + 0.9 * Math.sin(Math.PI * page.page.value)); // calm at rest, livelier while it changes
  runWatch();
  paintGlow();
  deskMat.uniforms.shadow.value = sun.shadow.map?.depthTexture ?? noShadow;
  const u = rays.material.uniforms;
  u.time.value = t;
  u.aspect.value = camera.aspect;
  at.copy(sun.position).project(camera);
  u.sunAt.value.set(at.x * camera.aspect, at.y);
  at.copy(sun.position).sub(sun.target.position);
  u.from.value.set(at.x, at.y).normalize();
  dust.position.set(Math.sin(t * 0.11) * 0.12, Math.sin(t * 0.07) * 0.1, 0);
  if (overlay.parentNode !== screen.el) screen.el.append(overlay); // a mode change redraws the screen's content
  placeLight(overlay, screenObj.matrixWorld, 360, 480);
  if (near.plan) lightSheet();
  if (view === 'desk') {
    cover(enter, outline);
    cover($('#watch'), watchBox);
    cover(crownKey, crownAt.desk);
    cover(knobKey, knobAt);
    cover($('#unroll'), sheetAt);
    cover($('#unbox'), boxAt);
  } else if (view === 'plan') spots.leave.copy(plan.corners()[3]);
  else if (view === 'box') links.forEach((a, i) => cover(a, cartsAt[i]));
  else if (view !== 'device') {
    const [upper, , , lower] = TARGETS[view].edge;
    spots.out.copy(lower).lerp(upper, -0.03); // just below the corner
    if (view === 'watch') {
      cover(crownKey, crownAt.near);
      [resetKey, runKey].forEach((b, i) => cover(b, stopAt[i]));
    }
  }
  const lit = (b: Element) => b.matches(':focus-visible, :active') || (canHover.matches && b.matches(':hover'));
  const waves = view === 'desk' && (lit($('#unbox')) || lit(archiveLabel)) ? 0.4 : 0;
  carts.peek((id) => (view === 'box' ? Number(lit(links[archiveWorks.findIndex((p) => p.id === id)])) : waves), dt);
  cover(turnCard, cardAt);
  keys.forEach((b, i) => cover(b, touchAt[i]));
  if (!reach.hidden) rows.forEach((row, i) => cover(row, rowsAt[i]));
  for (const b of document.querySelectorAll<HTMLElement>('[data-spot]')) {
    at.copy(spots[b.dataset.spot!]).project(camera);
    if (b.dataset.spot !== 'out' && (!spotsBar.contains(b) || !(near.device || near.box || near.badge || near.watch))) b.hidden = Math.abs(at.x) > 1.2 || at.y < -1 || (1 - at.y) * innerHeight < 120; // just past the side it still fits, held at the edge; else its object is out of view or behind the header; moved in on something they are all invisible, and must be able to take the focus back
    const [y, lowest] = [((1 - at.y) / 2) * innerHeight, innerHeight - b.offsetHeight - 6];
    const beside = b.dataset.spot === 'out' && y > lowest ? b.offsetWidth + 14 : 0; // no room under it: next to it
    const x = THREE.MathUtils.clamp(((at.x + 1) / 2) * innerWidth - beside, 12, innerWidth - b.offsetWidth - 12);
    const css = `translate(${x.toFixed(1)}px, ${Math.min(y, lowest).toFixed(1)}px)`;
    if (b.style.transform !== css) b.style.transform = css;
  }
});
void stage.ready.then(() => {
  document.body.classList.add('ready');
  const still = $<HTMLImageElement>('#still');
  if (view === 'desk' && !side) { // does the picture lie where the live desk does? Its left edge is 1.25 or 2.5 W from the middle
    const x = (at.set(layout === 'tall' ? -1.25 : -2.5, camera.position.y, 0).project(camera).x + 1) * innerWidth / 2;
    console.assert(Math.abs(x - still.getBoundingClientRect().left) < 1, 'the still picture is off by', x - still.getBoundingClientRect().left, 'px: see index.html');
  }
  setTimeout(() => still.remove(), 700); // the live one covers it by now
});
built();
// A phone may take the graphics back, above all from a page in the background, and with them all that was drawn on a canvas. Then start
// afresh, at the same address. Not in a page's first seconds: one that is too much for the phone would go round and round. And not
// without a connection: Chrome on Android then shows a saved copy of the page, on which nothing works.
const afresh = (): void => (navigator.onLine ? location.reload() : addEventListener('online', afresh, { once: true }));
$('#webgl').addEventListener('webglcontextrestored', () => performance.now() > 20000 && afresh());
// Left alone, only dust and the badge's screen move, slowly: a few frames a second show that, and a phone stays cool.
let doze = 0;
const wake = () => {
  stage.pace(0);
  clearTimeout(doze);
  doze = window.setTimeout(() => stage.pace(motion.reduced() ? 4 : phone ? 20 : 30), 4000); // longer than any move takes
};
for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'hashchange', 'popstate', 'resize', 'input']) addEventListener(e, wake, { capture: true, passive: true });
wake();
route();
{
  const { rise, set } = deskTime(); // near the equator the sun keeps office hours all year
  console.assert(rise > 6.9 && rise < 7.5 && set > 18.9 && set < 19.6, 'sun times are off', rise, set);
}
if (import.meta.env.DEV) Object.assign(window, { lab: { stage, sun, bulb, rays, deskMat, relight, page, glass, near, carts, plan, gsap } });
