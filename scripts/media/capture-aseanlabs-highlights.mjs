#!/usr/bin/env node
// Record true deterministic 60.00 fps interactive highlight loops from https://aseanlabs.io/
// Uses a deterministic virtual-clock controller during recording so hero orbital SVG rings,
// jump-link hover transitions, and .al-button bottom-up ink fills render exact 16.6667ms steps.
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
const FPS = 60;
const DT_MS = 1000 / FPS;
const CRF = '19';
const onlyArg =
  process.argv.find((a) => a.startsWith('--only='))?.slice(7) ??
  (process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '');
const ONLY = onlyArg ? new Set(onlyArg.split(',').map((s) => s.trim())) : null;
const want = (id) => !ONLY || ONLY.has(id);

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
const lerp = (a, b, k) => a + (b - a) * k;

const VIRTUAL_CLOCK_INIT = `(() => {
  if (window.__vc) return;
  const origRaf = window.requestAnimationFrame.bind(window);
  const origCancelRaf = window.cancelAnimationFrame.bind(window);
  const origNow = performance.now.bind(performance);
  const origDateNow = Date.now.bind(Date);
  const origSetTimeout = window.setTimeout.bind(window);
  const origClearTimeout = window.clearTimeout.bind(window);
  const origSetInterval = window.setInterval.bind(window);
  const origClearInterval = window.clearInterval.bind(window);

  let frozen = false;
  let vPerf = origNow();
  let vDate = origDateNow();
  let nextRafId = 1;
  let nextTimerId = 1;
  const pendingRafs = new Map();
  const timers = new Map();
  const animTimes = new WeakMap();

  performance.now = () => (frozen ? vPerf : origNow());
  Date.now = () => (frozen ? Math.round(vDate) : origDateNow());

  window.requestAnimationFrame = (cb) => {
    const id = nextRafId++;
    pendingRafs.set(id, cb);
    if (!frozen) {
      origRaf(() => {
        if (frozen) return;
        const fn = pendingRafs.get(id);
        if (!fn) return;
        pendingRafs.delete(id);
        fn(origNow());
      });
    }
    return id;
  };

  window.cancelAnimationFrame = (id) => {
    pendingRafs.delete(id);
    if (!frozen) origCancelRaf(id);
  };

  window.setTimeout = (fn, delay = 0, ...args) => {
    if (!frozen) return origSetTimeout(fn, delay, ...args);
    const id = nextTimerId++;
    timers.set(id, { id, fn, args, at: vPerf + Math.max(0, Number(delay) || 0), interval: 0 });
    return id;
  };
  window.clearTimeout = (id) => {
    timers.delete(id);
    origClearTimeout(id);
  };
  window.setInterval = (fn, delay = 0, ...args) => {
    if (!frozen) return origSetInterval(fn, delay, ...args);
    const ms = Math.max(4, Number(delay) || 0);
    const id = nextTimerId++;
    timers.set(id, { id, fn, args, at: vPerf + ms, interval: ms });
    return id;
  };
  window.clearInterval = (id) => {
    timers.delete(id);
    origClearInterval(id);
  };

  function runDueTimers() {
    let guard = 0;
    while (guard++ < 32) {
      const due = [...timers.values()].filter((t) => t.at <= vPerf).sort((a, b) => a.at - b.at);
      if (!due.length) break;
      for (const t of due) {
        if (!timers.has(t.id)) continue;
        if (t.interval > 0) t.at += t.interval;
        else timers.delete(t.id);
        try {
          if (typeof t.fn === 'function') t.fn(...t.args);
        } catch {}
      }
    }
  }

  function stepAnimations(dtMs) {
    if (typeof document.getAnimations !== 'function') return;
    for (const anim of document.getAnimations({ subtree: true })) {
      if (anim.playState === 'finished') continue;
      try {
        if (!animTimes.has(anim)) {
          const cur = typeof anim.currentTime === 'number' ? anim.currentTime : 0;
          anim.pause();
          anim.currentTime = cur;
          animTimes.set(anim, cur);
        } else {
          const nextT = animTimes.get(anim) + dtMs;
          anim.currentTime = nextT;
          animTimes.set(anim, nextT);
        }
      } catch {}
    }
  }

  window.__vc = {
    freeze() {
      vPerf = origNow();
      vDate = origDateNow();
      frozen = true;
    },
    unfreeze() {
      if (!frozen) return;
      frozen = false;
      const queued = [...pendingRafs.entries()];
      pendingRafs.clear();
      for (const [id, fn] of queued) {
        pendingRafs.set(id, fn);
        origRaf(() => {
          if (frozen) return;
          const cur = pendingRafs.get(id);
          if (!cur) return;
          pendingRafs.delete(id);
          cur(origNow());
        });
      }
    },
    step(dtMs) {
      vPerf += dtMs;
      vDate += dtMs;
      runDueTimers();
      const batch = [...pendingRafs.entries()];
      pendingRafs.clear();
      for (const [, fn] of batch) {
        try {
          fn(vPerf);
        } catch {}
      }
      stepAnimations(dtMs);
      return new Promise((resolve) => origRaf(() => resolve(true)));
    },
  };
})();`;

const profile = mkdtempSync(join(tmpdir(), 'al-cap60-prof-'));
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--hide-scrollbars',
    '--mute-audio',
    '--ignore-gpu-blocklist',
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

async function moveCursor(x, y, pressed = false) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await evaluate(`(() => {
    const c = document.getElementById('al-cap-cursor');
    if (c) c.style.transform = 'translate3d(' + ${x.toFixed(1)} + 'px,' + ${y.toFixed(1)} + 'px,0) scale(' + ${pressed ? 0.88 : 1} + ')';
  })()`);
}

async function record60fps(id, totalFrames, onFrame) {
  const work = mkdtempSync(join(tmpdir(), `al-f60-${id}-`));
  try {
    await evaluate(`window.__vc.freeze()`);
    const t0 = Date.now();
    for (let f = 0; f < totalFrames; f++) {
      await onFrame(f);
      await evaluate(`window.__vc.step(${DT_MS.toFixed(6)})`);
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      writeFileSync(join(work, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
    }
    await evaluate(`window.__vc.unfreeze()`);
    console.log(`${id}: ${totalFrames} deterministic frames @ ${FPS}fps (${(totalFrames / FPS).toFixed(2)}s video, encoded in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);

    mkdirSync(OUT, { recursive: true });
    const encode = (size, dest) => {
      const r = spawnSync(
        'ffmpeg',
        [
          '-v', 'error', '-y',
          '-framerate', String(FPS),
          '-i', join(work, 'f%05d.jpg'),
          '-an',
          '-vf', `scale=${size}:flags=lanczos,format=yuv420p`,
          '-c:v', 'libx264',
          '-profile:v', 'high',
          '-crf', CRF,
          '-preset', 'slow',
          '-movflags', '+faststart',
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
      ['-v', 'error', '-y', '-i', join(work, 'f00000.jpg'), '-quality', '88', join(OUT, `${id}-poster.webp`)],
      { stdio: 'inherit' },
    );
    if (p.status) throw new Error(`poster failed for ${id}`);
  } finally {
    await evaluate(`window.__vc?.unfreeze?.()`).catch(() => {});
    try {
      rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch {
      /* temp */
    }
  }
}

try {
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: VIRTUAL_CLOCK_INIT });
  await send('Emulation.setDeviceMetricsOverride', {
    width: W,
    height: H,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // ---- CLIP 1: Hero & indexed jump menu (360 frames = 6.00s @ 60fps) ----
  if (want('hero')) {
    const loaded1 = new Promise((r) => on('Page.loadEventFired', r));
    await send('Page.navigate', { url: URL });
    await Promise.race([loaded1, sleep(20000)]);
    await sleep(3000);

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
          found.push({ x: Math.round(r.left + r.width * 0.48), y: Math.round(r.top + r.height * 0.5) });
        }
      }
      return found;
    })()`);
    console.log('Hero jump targets:', jumpTargets);

    const rest = { x: 860, y: 420 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 360 frames = 6.00s @ 60fps across 4 jump links + return
    // Segs: 24..46 -> t0 | 46..84 hold | 84..106 -> t1 | 106..144 hold | 144..166 -> t2 | 166..204 hold | 204..226 -> t3 | 226..264 hold | 264..294 -> rest | 294..360 settle
    const segs = [];
    let prev = rest;
    let fCur = 24;
    for (const target of jumpTargets) {
      segs.push({ from: prev, to: target, f0: fCur, f1: fCur + 22 });
      prev = target;
      fCur += 60;
    }
    segs.push({ from: prev, to: rest, f0: fCur, f1: fCur + 30 });

    await record60fps('aseanlabs-hero', 360, async (f) => {
      for (const s of segs) {
        if (f >= s.f0 && f <= s.f1) {
          const k = easeInOut((f - s.f0) / (s.f1 - s.f0));
          await moveCursor(lerp(s.from.x, s.to.x, k), lerp(s.from.y, s.to.y, k), false);
          break;
        }
      }
    });
  }

  // ---- CLIP 2: CTA hover & tactile press on solid #f4bf4b (240 frames = 4.00s @ 60fps) ----
  if (want('cta')) {
    const loaded2 = new Promise((r) => on('Page.loadEventFired', r));
    await send('Page.navigate', { url: URL });
    await Promise.race([loaded2, sleep(20000)]);
    await sleep(2800);

    const btnRect = await evaluate(`(() => {
      const btn = document.querySelector('main a.al-button') || document.querySelector('a.al-button');
      if (!btn) return null;
      btn.addEventListener('click', (e) => e.preventDefault(), { capture: true });
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#f4bf4b;display:grid;place-items:center;';
      const scaler = document.createElement('div');
      scaler.style.cssText = 'transform:scale(1.75);transform-origin:center;';
      scaler.appendChild(btn);
      wrap.appendChild(scaler);
      document.body.appendChild(wrap);
      const r = btn.getBoundingClientRect();
      return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
    })()`);
    if (!btnRect) throw new Error('Could not isolate .al-button on aseanlabs.io');
    console.log('Isolated CTA button rect:', btnRect);

    const startPos = { x: btnRect.cx - 260, y: btnRect.cy + 140 };
    const overPos = { x: btnRect.cx + 12, y: btnRect.cy + 2 };
    await injectCursor(startPos.x, startPos.y);
    await moveCursor(startPos.x, startPos.y);

    // 240 frames = 4.00s @ 60fps:
    // 0..24 startPos -> 24..54 glide onto button -> 54..114 hold hover ink fill ->
    // 114 press -> 124 release -> 124..156 post-click hold -> 156..186 glide away -> 186..240 hover-out settle
    await record60fps('aseanlabs-cta', 240, async (f) => {
      if (f >= 24 && f <= 54) {
        const k = easeInOut((f - 24) / 30);
        await moveCursor(lerp(startPos.x, overPos.x, k), lerp(startPos.y, overPos.y, k), false);
      } else if (f === 114) {
        await moveCursor(overPos.x, overPos.y, true);
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: overPos.x, y: overPos.y, button: 'left', clickCount: 1 });
      } else if (f === 124) {
        await moveCursor(overPos.x, overPos.y, false);
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: overPos.x, y: overPos.y, button: 'left', clickCount: 1 });
      } else if (f >= 156 && f <= 186) {
        const k = easeInOut((f - 156) / 30);
        await moveCursor(lerp(overPos.x, startPos.x, k), lerp(overPos.y, startPos.y, k), false);
      }
    });
  }
} finally {
  ws.close();
  chrome.kill();
  await sleep(400);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  } catch {
    /* Windows Chrome lock on temp profile */
  }
}
