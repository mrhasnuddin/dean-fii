#!/usr/bin/env node
// Record true deterministic 60.00 fps interactive highlight loops from https://www.kairma.ai/
// Uses a deterministic virtual-clock controller during recording so SVG animations, View Transitions
// (k-dither-up ramp-screen wipe), CSS hover fills, live DOM counters, and footer video render exact
// 16.6667ms steps with 0 dropped frames and lean file sizes.
// Outputs in public/media/motion/:
//   - kairma-hero.mp4,      kairma-hero-sm.mp4,      kairma-hero-poster.webp
//   - kairma-theme.mp4,     kairma-theme-sm.mp4,     kairma-theme-poster.webp
//   - kairma-router.mp4,    kairma-router-sm.mp4,    kairma-router-poster.webp
//   - kairma-workforce.mp4, kairma-workforce-sm.mp4, kairma-workforce-poster.webp
//   - kairma-footer.mp4,    kairma-footer-sm.mp4,    kairma-footer-poster.webp
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'media', 'motion');
const URL = 'https://www.kairma.ai/';
const W = 1440;
const H = 900;
const FPS = 60;
const DT_MS = 1000 / FPS;
const MAX_DESKTOP_BYTES = Math.round(2.5 * 1024 * 1024);
const MAX_MOBILE_BYTES = Math.round(1.3 * 1024 * 1024);
const MAX_POSTER_BYTES = 65 * 1024;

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

// Injected before any page script so rAF, timers, WAAPI/CSS animations, and View Transitions step at 60Hz.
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
  const origStartVT = typeof document.startViewTransition === 'function' ? document.startViewTransition.bind(document) : null;

  let frozen = false;
  let vPerf = origNow();
  let vDate = origDateNow();
  let nextRafId = 1;
  let nextTimerId = 1;
  const pendingRafs = new Map();
  const timers = new Map();
  const animState = new WeakMap();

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

  function getAllAnimations() {
    if (typeof document.getAnimations !== 'function') return [];
    try {
      return document.getAnimations({ subtree: true });
    } catch {
      return document.getAnimations();
    }
  }

  function trackNewAnimations(resetToZero = false) {
    for (const anim of getAllAnimations()) {
      if (anim.playState === 'finished') continue;
      if (animState.has(anim)) continue;
      try {
        const cur = resetToZero ? 0 : (typeof anim.currentTime === 'number' ? anim.currentTime : 0);
        anim.pause();
        anim.currentTime = cur;
        animState.set(anim, cur);
      } catch {}
    }
  }

  if (origStartVT) {
    document.startViewTransition = function (cb) {
      const vt = origStartVT(cb);
      if (vt && vt.ready && typeof vt.ready.then === 'function') {
        vt.ready
          .then(() => {
            if (!frozen) return;
            for (const anim of getAllAnimations()) {
              const name = anim.animationName || '';
              if (name === 'k-dither-up' || (anim.effect?.target === document.documentElement)) {
                try {
                  anim.pause();
                  anim.currentTime = 0;
                  animState.set(anim, 0);
                } catch {}
              }
            }
          })
          .catch(() => {});
      }
      return vt;
    };
  }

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
    for (const anim of getAllAnimations()) {
      if (anim.playState === 'finished') continue;
      try {
        if (!animState.has(anim)) {
          const cur = typeof anim.currentTime === 'number' ? anim.currentTime : 0;
          anim.pause();
          anim.currentTime = cur;
          animState.set(anim, cur);
        } else {
          const nextT = animState.get(anim) + dtMs;
          const timing = anim.effect?.getComputedTiming?.();
          const activeDur = timing?.activeDuration;
          if (typeof activeDur === 'number' && Number.isFinite(activeDur) && activeDur > 0 && nextT >= activeDur) {
            anim.finish();
            animState.delete(anim);
          } else {
            anim.currentTime = nextT;
            animState.set(anim, nextT);
          }
        }
      } catch {}
    }
  }

  window.__vc = {
    freeze() {
      vPerf = origNow();
      vDate = origDateNow();
      frozen = true;
      trackNewAnimations(false);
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

const profile = mkdtempSync(join(tmpdir(), 'km-cap60-prof-'));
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
    let c = document.getElementById('km-cap-cursor');
    if (!c) {
      c = document.createElement('div');
      c.id = 'km-cap-cursor';
      c.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;pointer-events:none;z-index:2147483647;transform:translate3d(' + ${x} + 'px,' + ${y} + 'px,0);transition:none;';
      c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 2.5L20 11.5L12.5 13.8L9.2 21L4 2.5Z" fill="#0b0a0c" stroke="#edece8" stroke-width="2" stroke-linejoin="round"/></svg>';
      document.body.appendChild(c);
    }
  })()`);
}

async function moveCursor(x, y, pressed = false) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await evaluate(`(() => {
    const c = document.getElementById('km-cap-cursor');
    if (c) c.style.transform = 'translate3d(' + ${x.toFixed(1)} + 'px,' + ${y.toFixed(1)} + 'px,0) scale(' + ${pressed ? 0.86 : 1} + ')';
  })()`);
}

async function clickAt(x, y) {
  await moveCursor(x, y, true);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function removeCursor() {
  await evaluate(`document.getElementById('km-cap-cursor')?.remove()`);
}

function encodeVariant(work, size, dest, crf) {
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
      '-crf', String(crf),
      '-preset', 'slow',
      '-movflags', '+faststart',
      dest,
    ],
    { stdio: 'inherit' },
  );
  if (r.status) throw new Error(`ffmpeg failed for ${dest}`);
}

async function record60fps(id, totalFrames, baseCrf, onFrame, posterFrame = 0) {
  const work = mkdtempSync(join(tmpdir(), `km-f60-${id}-`));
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
    console.log(`${id}: ${totalFrames} deterministic frames @ ${FPS}fps (${(totalFrames / FPS).toFixed(2)}s video, captured in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);

    mkdirSync(OUT, { recursive: true });
    const desktopPath = join(OUT, `${id}.mp4`);
    let dCrf = baseCrf;
    encodeVariant(work, `${W}:${H}`, desktopPath, dCrf);
    if (statSync(desktopPath).size > MAX_DESKTOP_BYTES) {
      dCrf += 2;
      encodeVariant(work, `${W}:${H}`, desktopPath, dCrf);
    }

    const mobilePath = join(OUT, `${id}-sm.mp4`);
    let mCrf = dCrf + 2;
    encodeVariant(work, '960:600', mobilePath, mCrf);
    if (statSync(mobilePath).size > MAX_MOBILE_BYTES) {
      mCrf += 2;
      encodeVariant(work, '960:600', mobilePath, mCrf);
    }

    const posterPath = join(OUT, `${id}-poster.webp`);
    const posterSrc = join(work, `f${String(posterFrame).padStart(5, '0')}.jpg`);
    let q = 78;
    const encodePoster = (qual) => {
      const p = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', posterSrc, '-quality', String(qual), posterPath], { stdio: 'inherit' });
      if (p.status) throw new Error(`poster failed for ${id}`);
    };
    encodePoster(q);
    if (statSync(posterPath).size > MAX_POSTER_BYTES) {
      q = 66;
      encodePoster(q);
    }
    console.log(
      `  -> ${id}.mp4 ${(statSync(desktopPath).size / 1024).toFixed(0)}KB (crf ${dCrf}), -sm ${(statSync(mobilePath).size / 1024).toFixed(0)}KB (crf ${mCrf}), poster ${(statSync(posterPath).size / 1024).toFixed(0)}KB (q ${q})`,
    );
  } finally {
    await evaluate(`window.__vc?.unfreeze?.()`).catch(() => {});
    try {
      rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch {
      /* temp */
    }
  }
}

async function openKairma(waitMs = 4200) {
  const loaded = new Promise((r) => on('Page.loadEventFired', r));
  await send('Page.navigate', { url: URL });
  await Promise.race([loaded, sleep(20000)]);
  await sleep(waitMs);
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

  // ---- CLIP 1: Hero Keep Vault & Live Telemetry (330 frames = 5.50s @ 60fps, NO theme toggle) ----
  if (want('hero')) {
    await openKairma(4200);
    const keepRect = await evaluate(`(() => {
      const el = document.querySelector('[data-figure="keep"]');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    })()`);
    if (!keepRect) throw new Error('[data-figure="keep"] not found');

    // Probe inside [data-figure="keep"] around the vault door/key to verify exact coordinates that trigger SEALED.
    let keyTarget = null;
    const offsets = [
      [0.35, 0.52],
      [0.37, 0.50],
      [0.33, 0.54],
      [0.40, 0.50],
      [0.38, 0.56],
      [0.45, 0.48],
    ];
    for (const [fx, fy] of offsets) {
      const px = Math.round(keepRect.left + keepRect.width * fx);
      const py = Math.round(keepRect.top + keepRect.height * fy);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py });
      await sleep(140);
      const isSealed = await evaluate(`/\\bSEALED\\b/i.test(document.querySelector('main > *:nth-child(1)')?.innerText || '')`);
      if (isSealed) {
        keyTarget = { x: px, y: py };
        break;
      }
    }
    const rest = { x: 1180, y: 260 };
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rest.x, y: rest.y });
    await sleep(300);
    if (!keyTarget) {
      keyTarget = {
        x: Math.round(keepRect.left + keepRect.width * 0.35),
        y: Math.round(keepRect.top + keepRect.height * 0.52),
      };
      console.warn('Warning: SEALED probe fell back to default vault door coords', keyTarget);
    } else {
      console.log('Verified SEALED hover target:', keyTarget);
    }

    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // Timeline (330 frames = 5.50s @ 60fps):
    // 0..36 rest (TASKS ROUTED ticks) -> 36..80 glide to vault door -> 80..204 hold SEALED ->
    // 204..248 glide back to rest -> 248..330 settle with TASKS ROUTED active
    await record60fps(
      'kairma-hero',
      330,
      23,
      async (f) => {
        if (f >= 36 && f <= 80) {
          const k = easeInOut((f - 36) / 44);
          await moveCursor(lerp(rest.x, keyTarget.x, k), lerp(rest.y, keyTarget.y, k), false);
        } else if (f >= 204 && f <= 248) {
          const k = easeInOut((f - 204) / 44);
          await moveCursor(lerp(keyTarget.x, rest.x, k), lerp(keyTarget.y, rest.y, k), false);
        }
      },
      0,
    );
  }

  // ---- CLIP 2: Dual-Theme Toggle & Dithered Screen Wipe (372 frames = 6.20s @ 60fps) ----
  if (want('theme')) {
    await openKairma(4200);
    const toggle = await evaluate(`(() => {
      const btn = document.querySelector('header button[aria-label="Switch theme"]');
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })()`);
    if (!toggle) throw new Error('Theme toggle button not found');
    console.log('Theme toggle coords:', toggle);

    const rest = { x: 1090, y: 170 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // Timeline (372 frames = 6.20s @ 60fps):
    // 0..38 dark mode hold -> 38..68 glide onto toggle -> 68..96 hold (.k-fx dither hover fill, 480ms) ->
    // 96 click (triggers 760ms = ~46f k-dither-up wipe into xuan-mode!) ->
    // 150..176 glide slightly down to rest -> 176..226 hold light xuan-mode ->
    // 226..254 glide back to toggle -> 254..274 hold hover fill ->
    // 274 click (760ms dither wipe back to dark matrix-mode) -> 326..350 glide to rest -> 350..372 settle
    await record60fps(
      'kairma-theme',
      372,
      24,
      async (f) => {
        if (f >= 38 && f <= 68) {
          const k = easeInOut((f - 38) / 30);
          await moveCursor(lerp(rest.x, toggle.x, k), lerp(rest.y, toggle.y, k), false);
        } else if (f === 96) {
          await clickAt(toggle.x, toggle.y);
        } else if (f === 101) {
          await moveCursor(toggle.x, toggle.y, false);
        } else if (f >= 150 && f <= 176) {
          const k = easeInOut((f - 150) / 26);
          await moveCursor(lerp(toggle.x, rest.x, k), lerp(toggle.y, rest.y, k), false);
        } else if (f >= 226 && f <= 254) {
          const k = easeInOut((f - 226) / 28);
          await moveCursor(lerp(rest.x, toggle.x, k), lerp(rest.y, toggle.y, k), false);
        } else if (f === 274) {
          await clickAt(toggle.x, toggle.y);
        } else if (f === 279) {
          await moveCursor(toggle.x, toggle.y, false);
        } else if (f >= 326 && f <= 350) {
          const k = easeInOut((f - 326) / 24);
          await moveCursor(lerp(toggle.x, rest.x, k), lerp(toggle.y, rest.y, k), false);
        }
      },
      195, // Poster shows light xuan-mode hero or choose 108 to show dithered transition? Let's use 0 or 195 — actually let's check both when verifying!
    );
  }

  // ---- CLIP 3: [04] Live OpenRouter Model Router (360 frames = 6.00s @ 60fps) ----
  if (want('router')) {
    await openKairma(4500);
    const routerInfo = await evaluate(`(async () => {
      const sleep = (m) => new Promise((r) => setTimeout(r, m));
      document.documentElement.style.scrollBehavior = 'auto';
      const rack = document.querySelector('[data-figure="rack"]');
      const h2 = [...document.querySelectorAll('h2')].find((el) => /model router/i.test(el.textContent || ''));
      const anchor = h2 || rack;
      if (!anchor) return null;
      // Locate the table nearest to [04] Model router / rack
      let block = rack?.parentElement;
      while (block && block !== document.body && !block.querySelector('table tbody tr')) {
        block = block.parentElement;
      }
      const tbl = block?.querySelector('table') || document.querySelector('main table');
      const h2Top = Math.round((h2 || anchor).getBoundingClientRect().top + window.scrollY);
      const tblTop = tbl ? Math.round(tbl.getBoundingClientRect().top + window.scrollY) : h2Top;
      const targetY = Math.max(0, Math.min(h2Top, tblTop) - 72);
      window.scrollTo({ top: targetY, behavior: 'instant' });
      await sleep(900);
      for (let i = 0; i < 16; i++) {
        if ((tbl || document).querySelectorAll('tbody tr').length >= 6) break;
        await sleep(250);
      }
      const rows = [...(tbl || document).querySelectorAll('tbody tr')].map((tr) => {
        const target = tr.querySelector('button') || tr;
        const r = target.getBoundingClientRect();
        return { x: Math.round(r.left + Math.min(180, r.width * 0.45)), y: Math.round(r.top + r.height / 2) };
      });
      return { top: targetY, rows };
    })()`);
    if (!routerInfo?.rows?.length) throw new Error('[04] Model router rows not found');
    console.log('Model router positioned at y=' + routerInfo.top + ', rows=' + routerInfo.rows.length);

    const picks = [0, 2, 4, 6, 8, 0].map((idx) => routerInfo.rows[Math.min(idx, routerInfo.rows.length - 1)]);
    const rest = { x: 780, y: 240 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 360 frames = 6.00s: glide row 0 -> 2 -> 4 -> 6 -> 8 -> 0 -> rest
    const stops = [
      { f: 18, pt: picks[0] },
      { f: 74, pt: picks[1] },
      { f: 130, pt: picks[2] },
      { f: 186, pt: picks[3] },
      { f: 242, pt: picks[4] },
      { f: 298, pt: picks[5] },
      { f: 332, pt: rest },
    ];
    let from = { ...rest };
    let cur = { ...rest };

    await record60fps(
      'kairma-router',
      360,
      23,
      async (f) => {
        for (const s of stops) {
          if (f === s.f) from = { ...cur };
          if (f >= s.f && f <= s.f + 22) {
            const k = easeInOut((f - s.f) / 22);
            cur = { x: lerp(from.x, s.pt.x, k), y: lerp(from.y, s.pt.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === s.f + 24 && s.pt !== rest) {
            await moveCursor(s.pt.x, s.pt.y, true);
            await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: s.pt.x, y: s.pt.y, button: 'left', clickCount: 1 });
            await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: s.pt.x, y: s.pt.y, button: 'left', clickCount: 1 });
          } else if (f === s.f + 29 && s.pt !== rest) {
            await moveCursor(s.pt.x, s.pt.y, false);
          }
        }
      },
      120,
    );
  }

  // ---- CLIP 4: [06] The Workforce Accordion + Smithy (390 frames = 6.50s @ 60fps) ----
  if (want('workforce')) {
    await openKairma(4200);
    const wfTop = await evaluate(`(async () => {
      const sleep = (m) => new Promise((r) => setTimeout(r, m));
      const sec = document.querySelector('main > *:nth-child(6)');
      if (!sec) return null;
      const top = Math.round(sec.getBoundingClientRect().top + window.scrollY + 18);
      window.scrollTo({ top, behavior: 'instant' });
      await sleep(700);
      return top;
    })()`);
    if (wfTop === null) throw new Error('[06] The workforce section not found');

    const getBtn = async (idx) =>
      evaluate(`(() => {
        const btns = [...document.querySelectorAll('main > *:nth-child(6) button')];
        const b = btns[${idx}];
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: Math.round(r.left + 160), y: Math.round(r.top + Math.min(36, r.height / 2)) };
      })()`);

    const rest = { x: 760, y: 210 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 390 frames = 6.50s:
    // 0..36 hold role 0 -> 36..62 glide & click role 1 -> 118..144 glide & click role 2 ->
    // 200..226 glide & click role 3 -> 282..312 glide & click role 0 -> 334..362 glide rest -> 362..390 settle
    const actions = [
      { moveStart: 36, moveDur: 24, clickAtF: 62, idx: 1 },
      { moveStart: 118, moveDur: 24, clickAtF: 144, idx: 2 },
      { moveStart: 200, moveDur: 24, clickAtF: 226, idx: 3 },
      { moveStart: 282, moveDur: 28, clickAtF: 312, idx: 0 },
    ];
    let from = { ...rest };
    let cur = { ...rest };
    let target = null;

    await record60fps(
      'kairma-workforce',
      390,
      23,
      async (f) => {
        for (const a of actions) {
          if (f === a.moveStart) {
            from = { ...cur };
            target = await getBtn(a.idx);
          }
          if (target && f >= a.moveStart && f <= a.moveStart + a.moveDur) {
            const k = easeInOut((f - a.moveStart) / a.moveDur);
            cur = { x: lerp(from.x, target.x, k), y: lerp(from.y, target.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (target && f === a.clickAtF) {
            await clickAt(target.x, target.y);
            cur = { ...target };
          } else if (target && f === a.clickAtF + 5) {
            await moveCursor(target.x, target.y, false);
          }
        }
        if (f === 334) from = { ...cur };
        if (f >= 334 && f <= 362) {
          const k = easeInOut((f - 334) / 28);
          cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
          await moveCursor(cur.x, cur.y, false);
        }
      },
      100,
    );
  }

  // ---- CLIP 5: Crimson Reveal Footer Curtain + Dithered Video (330 frames = 5.50s @ 60fps) ----
  if (want('footer')) {
    await openKairma(4200);
    const ft = await evaluate(`(async () => {
      const sleep = (m) => new Promise((r) => setTimeout(r, m));
      document.documentElement.style.scrollBehavior = 'auto';
      // Kill Lenis if exposed so instant scrolling is never eased or snapped back
      try { if (window.lenis?.destroy) window.lenis.destroy(); } catch {}
      // Progressive warm-up pass so all ScrollTrigger spacers / footer reveal spacing settle completely
      for (let y = 0; y <= document.documentElement.scrollHeight; y += 520) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await sleep(60);
      }
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const mainEl = document.querySelector('main');
      const mainH = mainEl ? Math.round(mainEl.getBoundingClientRect().height) : maxY;
      // Ensure we scroll far enough that <main> clears the fixed <footer> curtain completely
      const yEnd = Math.max(maxY, mainH);
      const yStart = Math.max(0, yEnd - 820);
      window.scrollTo({ top: yEnd, behavior: 'instant' });
      await sleep(750);
      const vid = document.querySelector('footer video');
      const vidDur = vid && Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 5;
      if (vid) {
        vid.pause();
        vid.currentTime = 0;
      }
      const btn = document.querySelector('footer button');
      const r = btn ? btn.getBoundingClientRect() : null;
      const cta = r ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : { x: 720, y: 370 };
      const mainBottomAtEnd = mainEl ? Math.round(mainEl.getBoundingClientRect().bottom) : 0;
      window.scrollTo({ top: yStart, behavior: 'instant' });
      await sleep(300);
      return { yStart, yEnd, maxY, mainH, mainBottomAtEnd, actualScrollY: Math.round(window.scrollY), vidDur, cta };
    })()`);
    console.log('Footer geometry:', ft);

    const rest = { x: 960, y: 370 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // Timeline (330 frames = 5.50s @ 60fps):
    // 0..20 pause at reveal start (6516) -> 20..108 smooth unveil to bottom (7416) ->
    // 108..236 full curtain hold (126..158 hover Request a pilot CTA, 196..226 glide off) ->
    // 236..308 smooth scroll back to 6516 -> 308..330 settle
    await record60fps(
      'kairma-footer',
      330,
      25,
      async (f) => {
        let y = ft.yStart;
        if (f >= 20 && f <= 108) {
          y = lerp(ft.yStart, ft.yEnd, easeInOut((f - 20) / 88));
        } else if (f > 108 && f < 236) {
          y = ft.yEnd;
        } else if (f >= 236 && f <= 308) {
          y = lerp(ft.yEnd, ft.yStart, easeInOut((f - 236) / 72));
        }
        const vidTime = ((f / FPS) % ft.vidDur).toFixed(4);
        await evaluate(`(async () => {
          window.scrollTo({ top: ${y.toFixed(2)}, behavior: 'instant' });
          const v = document.querySelector('footer video');
          if (v && v.readyState >= 1) {
            if (Math.abs(v.currentTime - ${vidTime}) > 0.008) {
              v.currentTime = ${vidTime};
              await Promise.race([
                new Promise((r) => v.addEventListener('seeked', r, { once: true })),
                new Promise((r) => setTimeout(r, 80)),
              ]);
            }
          }
        })()`);

        if (f >= 126 && f <= 158) {
          const k = easeInOut((f - 126) / 32);
          await moveCursor(lerp(rest.x, ft.cta.x, k), lerp(rest.y, ft.cta.y, k), false);
        } else if (f >= 196 && f <= 226) {
          const k = easeInOut((f - 196) / 30);
          await moveCursor(lerp(ft.cta.x, rest.x, k), lerp(ft.cta.y, rest.y, k), false);
        }
      },
      145,
    );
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
