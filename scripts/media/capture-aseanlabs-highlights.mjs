#!/usr/bin/env node
// Record high-resolution, tight-framed highlight loops from https://aseanlabs.io/
// Outputs in public/media/motion/:
//   - aseanlabs-hero.mp4, aseanlabs-hero-sm.mp4, aseanlabs-hero-poster.webp
//   - aseanlabs-cta.mp4,  aseanlabs-cta-sm.mp4,  aseanlabs-cta-poster.webp
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'media', 'motion');
const URL = 'https://aseanlabs.io/';
const W = 1440;
const H = 900;
const FPS = 30;
const CRF = '18';

const chromePath = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!chromePath) throw new Error('Chrome not found: set CHROME');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const profile = mkdtempSync(join(tmpdir(), 'al-cap-prof-'));
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--hide-scrollbars',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    `--window-size=${W},${H}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

const port = await new Promise((res, rej) => {
  let t = '';
  const timer = setTimeout(() => rej(new Error('Chrome did not start')), 20000);
  chrome.stderr.on('data', (c) => {
    t += c;
    const m = t.match(/ws:\/\/127\.0\.0\.1:(\d+)\//);
    if (m) {
      clearTimeout(timer);
      res(+m[1]);
    }
  });
  chrome.on('exit', (c) => rej(new Error(`Chrome exited: ${c}`)));
});

const tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));

let seq = 0;
const waiting = new Map();
const listeners = new Map();
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) {
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  } else {
    listeners.get(m.method)?.(m.params);
  }
};

const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++seq;
    waiting.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const on = (ev, fn) => listeners.set(ev, fn);
const evaluate = (expression) =>
  send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }).then((r) => r.result.value);

async function injectCursor(x, y) {
  await evaluate(`(() => {
    let c = document.getElementById('al-cap-cursor');
    if (!c) {
      c = document.createElement('div');
      c.id = 'al-cap-cursor';
      c.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;pointer-events:none;z-index:2147483647;transform:translate3d(${x}px,${y}px,0);transition:none;';
      c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 2.5L20 11.5L12.5 13.8L9.2 21L4 2.5Z" fill="#171914" stroke="#f4bf4b" stroke-width="1.8" stroke-linejoin="round"/></svg>';
      document.body.appendChild(c);
    }
  })()`);
}

async function setCursor(x, y, pressed = false) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await evaluate(`(() => {
    const c = document.getElementById('al-cap-cursor');
    if (c) c.style.transform = 'translate3d(' + ${x.toFixed(1)} + 'px,' + ${y.toFixed(1)} + 'px,0) scale(' + ${pressed ? 0.88 : 1} + ')';
  })()`);
}

async function glide(from, to, ms) {
  const steps = Math.max(8, Math.round(ms / 16));
  for (let i = 1; i <= steps; i++) {
    const k = easeInOut(i / steps);
    const x = from.x + (to.x - from.x) * k;
    const y = from.y + (to.y - from.y) * k;
    await setCursor(x, y);
    await sleep(ms / steps);
  }
}

async function recordClip(id, choreography) {
  const frames = [];
  on('Page.screencastFrame', (p) => {
    send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
    frames.push({ t: p.metadata.timestamp, data: p.data });
  });
  await send('Page.startScreencast', {
    format: 'png',
    maxWidth: W,
    maxHeight: H,
    everyNthFrame: 1,
  });

  await choreography();

  await send('Page.stopScreencast');
  on('Page.screencastFrame', () => {});

  if (frames.length < 5) throw new Error(`${id}: too few frames (${frames.length})`);
  const span = frames[frames.length - 1].t - frames[0].t;
  console.log(`${id}: ${frames.length} frames over ${span.toFixed(2)}s (${(frames.length / span).toFixed(1)} fps)`);

  const work = mkdtempSync(join(tmpdir(), `al-frames-${id}-`));
  try {
    const lines = [];
    frames.forEach((f, i) => {
      const file = join(work, `f${String(i).padStart(5, '0')}.png`);
      writeFileSync(file, Buffer.from(f.data, 'base64'));
      const dur = (frames[i + 1]?.t ?? f.t + 1 / FPS) - f.t;
      lines.push(`file '${file.replace(/\\/g, '/')}'`, `duration ${Math.max(0.01, dur).toFixed(5)}`);
    });
    lines.push(lines[lines.length - 2]);
    writeFileSync(join(work, 'list.txt'), lines.join('\n'));
    mkdirSync(OUT, { recursive: true });

    const base = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(work, 'list.txt'), '-an'];
    const encode = (size, dest) => {
      const r = spawnSync(
        'ffmpeg',
        [
          ...base,
          '-vf',
          `fps=${FPS},scale=${size}:flags=lanczos,format=yuv420p`,
          '-c:v',
          'libx264',
          '-profile:v',
          'high',
          '-crf',
          CRF,
          '-preset',
          'slow',
          '-movflags',
          '+faststart',
          dest,
        ],
        { stdio: 'inherit' },
      );
      if (r.status) throw new Error(`ffmpeg failed for ${dest}`);
    };

    encode(`${W}:${H}`, join(OUT, `${id}.mp4`));
    encode('960:600', join(OUT, `${id}-sm.mp4`));
    const p = spawnSync(
      'ffmpeg',
      ['-v', 'error', '-y', '-i', join(work, 'f00000.png'), '-quality', '88', join(OUT, `${id}-poster.webp`)],
      { stdio: 'inherit' },
    );
    if (p.status) throw new Error(`poster failed for ${id}`);
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

try {
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: W,
    height: H,
    deviceScaleFactor: 2,
    mobile: false,
  });

  // ---- CLIP 1: Hero & indexed jump menu ----
  const loaded1 = new Promise((r) => on('Page.loadEventFired', r));
  await send('Page.navigate', { url: URL });
  await Promise.race([loaded1, sleep(20000)]);
  await sleep(2600);

  // Locate the 4 jump links in the hero right-hand index
  const jumpTargets = await evaluate(`(() => {
    const anchors = [...document.querySelectorAll('main a, section a')];
    const wanted = ['capabilities', 'process', 'ecosystem', 'contact'];
    const found = [];
    for (const key of wanted) {
      const a = anchors.find((el) => {
        const href = (el.getAttribute('href') || '').toLowerCase();
        const r = el.getBoundingClientRect();
        return href.includes(key) && r.width > 120 && r.top > 250 && r.top < 860 && r.left > 700;
      });
      if (a) {
        const r = a.getBoundingClientRect();
        found.push({ x: r.left + r.width * 0.48, y: r.top + r.height * 0.5 });
      }
    }
    return found;
  })()`);
  console.log('Hero jump targets:', jumpTargets);

  const restPos = { x: 860, y: 420 };
  await injectCursor(restPos.x, restPos.y);
  await setCursor(restPos.x, restPos.y);
  await sleep(150);

  await recordClip('aseanlabs-hero', async () => {
    await sleep(500);
    let cur = { ...restPos };
    for (const target of jumpTargets) {
      await glide(cur, target, 360);
      cur = target;
      await sleep(520);
    }
    await glide(cur, restPos, 460);
    await sleep(450);
  });

  // ---- CLIP 2: CTA hover & tactile press on solid #f4bf4b ----
  const loaded2 = new Promise((r) => on('Page.loadEventFired', r));
  await send('Page.navigate', { url: URL });
  await Promise.race([loaded2, sleep(20000)]);
  await sleep(2400);

  // Frame the real live .al-button centered generously on solid #f4bf4b (no texture, no header/footer distraction)
  const btnRect = await evaluate(`(() => {
    const btn = document.querySelector('main a.al-button') || document.querySelector('a.al-button');
    if (!btn) return null;
    btn.addEventListener('click', (e) => e.preventDefault(), { capture: true });
    // Keep only the live button inside a clean centered stage with original CSS variables & classes intact
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#f4bf4b;display:grid;place-items:center;';
    const scaler = document.createElement('div');
    scaler.style.cssText = 'transform:scale(1.75);transform-origin:center;';
    scaler.appendChild(btn);
    wrap.appendChild(scaler);
    document.body.appendChild(wrap);
    const r = btn.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height };
  })()`);
  if (!btnRect) throw new Error('Could not isolate .al-button on aseanlabs.io');
  console.log('Isolated CTA button rect:', btnRect);

  const startPos = { x: btnRect.cx - 260, y: btnRect.cy + 140 };
  const overPos = { x: btnRect.cx + 12, y: btnRect.cy + 2 };
  await injectCursor(startPos.x, startPos.y);
  await setCursor(startPos.x, startPos.y);
  await sleep(150);

  await recordClip('aseanlabs-cta', async () => {
    await sleep(450);
    await glide(startPos, overPos, 460);
    await sleep(950);
    // Tactile press detent
    await setCursor(overPos.x, overPos.y, true);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: overPos.x, y: overPos.y, button: 'left', clickCount: 1 });
    await sleep(160);
    await setCursor(overPos.x, overPos.y, false);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: overPos.x, y: overPos.y, button: 'left', clickCount: 1 });
    await sleep(480);
    await glide(overPos, startPos, 460);
    await sleep(750);
  });
} finally {
  ws.close();
  chrome.kill();
  await sleep(400);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
