// Takes the pictures the page shows while the live desk gets ready: node scripts/desk/still.mjs [tall|wide] (dev server on, ffmpeg with libwebp).
// Run it again after anything on the desk changes. Seen from one spot, without the watch's readings, which would be wrong by then.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const winget = join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Packages');
const pack = existsSync(winget) && readdirSync(winget).find((d) => d.startsWith('Gyan.FFmpeg'));
const ffmpeg = process.env.FFMPEG ?? (pack ? join(winget, pack, readdirSync(join(winget, pack)).find((d) => d.startsWith('ffmpeg')), 'bin/ffmpeg.exe') : 'ffmpeg');
const [W, H] = [1250, 1800]; // the tall picture's page; the wide one's is 1920 x 1075
const VIEWS = {
  tall: { page: [W, H], w: 2.5, h: 3.6, y: -0.12, dist: 5.2, out: 900 }, // as in index.html
  wide: { page: [1920, 1075], w: 5, h: 2.8, y: -0.2273, dist: 4.241, out: 1920 },
};
const work = '.cache/desk/still';
mkdirSync(work, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'still-'));
const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=d3d11', '--enable-gpu', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const portFile = join(profile, 'DevToolsActivePort');
while (!existsSync(portFile)) await sleep(100);
await sleep(200);
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let n = 0;
const waiting = new Map();
ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m.result ?? m.error); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
try {
  for (const name of process.argv[2] ? [process.argv[2]] : ['tall', 'wide']) {
    const v = VIEWS[name];
    await send('Emulation.setDeviceMetricsOverride', { width: v.page[0], height: v.page[1], deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'http://localhost:5180/?t=8' });
    while (!(await run("!!window.lab && document.body.classList.contains('ready')"))) await sleep(200);
    await sleep(4500); // the lamp's picture too
    await run(`{
      document.head.append(Object.assign(document.createElement('style'), { textContent: 'body > :not(.stage), #plan, #soft, .film { display: none !important; }' }));
      const { camera, scene } = lab.stage;
      const update = Object.getPrototypeOf(camera).updateMatrixWorld;
      camera.updateMatrixWorld = function (f) { this.clearViewOffset(); this.position.set(0, ${v.y}, ${v.dist}); this.fov = ${(2 * Math.atan(v.h / 2 / v.dist) * 180) / Math.PI}; this.aspect = ${v.w / v.h}; this.updateProjectionMatrix(); update.call(this, f); };
      scene.traverse((o) => { if (o.geometry?.type === 'CircleGeometry' && o.material.blending === 2) o.visible = false; }); // the watch's readings
      1 }`);
    for (const hour of [8, 10, 12, 14, 16, 18, 'night']) {
      await run(`{ const s = document.querySelector('#hour'); s.value = ${hour === 'night' ? 21 : hour}; s.dispatchEvent(new Event('input', { bubbles: true })); 1 }`);
      await sleep(1100);
      const png = `${work}/${name}-${hour}.png`;
      writeFileSync(png, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
      execFileSync(ffmpeg, ['-v', 'error', '-y', '-i', png, '-vf', `scale=${v.out}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', '72', '-compression_level', '6', '-preset', 'photo', `public/media/desk/still-${name}-${hour}.webp`]);
    }
    console.log(name, 'done');
  }
} finally {
  ws.close();
  chrome.kill();
  await sleep(400);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
