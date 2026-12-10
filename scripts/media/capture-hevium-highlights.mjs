#!/usr/bin/env node
// Record true deterministic 60.00 fps interactive highlight loops from https://hevium.xyz/
// Uses a deterministic virtual-clock controller during recording so Three.js, Rapier3D physics,
// GSAP, CSS/WAAPI transitions, and star-pixel Canvas2D render exact 16.6667ms steps with 0 dropped frames.
// Outputs in public/media/motion/:
//   - hevium-hero.mp4,    hevium-hero-sm.mp4,    hevium-hero-poster.webp
//   - hevium-engines.mp4, hevium-engines-sm.mp4, hevium-engines-poster.webp
//   - hevium-trust.mp4,   hevium-trust-sm.mp4,   hevium-trust-poster.webp
//   - hevium-cta.mp4,     hevium-cta-sm.mp4,     hevium-cta-poster.webp
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'media', 'motion');
const URL = 'https://hevium.xyz/';
const W = 1440;
const H = 900;
const FPS = 60;
const DT_MS = 1000 / FPS;
const CRF = '25';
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

// Injected before any page script so all rAF / timers / WAAPI animations stay controllable at 60Hz.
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
    for (const anim of document.getAnimations()) {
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

const profile = mkdtempSync(join(tmpdir(), 'hv-cap60-prof-'));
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
    let c = document.getElementById('hv-cap-cursor');
    if (!c) {
      c = document.createElement('div');
      c.id = 'hv-cap-cursor';
      c.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;pointer-events:none;z-index:2147483647;transform:translate3d(${x}px,${y}px,0);transition:none;';
      c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 2.5L20 11.5L12.5 13.8L9.2 21L4 2.5Z" fill="#07080b" stroke="#97fbe3" stroke-width="1.8" stroke-linejoin="round"/></svg>';
      document.body.appendChild(c);
    }
  })()`);
}

async function moveCursor(x, y, pressed = false) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await evaluate(`(() => {
    const c = document.getElementById('hv-cap-cursor');
    if (c) c.style.transform = 'translate3d(' + ${x.toFixed(1)} + 'px,' + ${y.toFixed(1)} + 'px,0) scale(' + ${pressed ? 0.86 : 1} + ')';
  })()`);
}

async function removeCursor() {
  await evaluate(`document.getElementById('hv-cap-cursor')?.remove()`);
}

async function record60fps(id, totalFrames, onFrame) {
  const work = mkdtempSync(join(tmpdir(), `hv-f60-${id}-`));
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

  // ---- CLIP 1: 3D Physics Hero (330 frames = 5.50s @ 60fps) ----
  if (want('hero')) {
    const loaded1 = new Promise((r) => on('Page.loadEventFired', r));
    await send('Page.navigate', { url: URL });
    await Promise.race([loaded1, sleep(20000)]);
    await sleep(4500);

    const canvasRect = await evaluate(`(() => {
      const c = document.querySelector('#top canvas');
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    })()`);
    if (!canvasRect) throw new Error('Hero 3D canvas not found on hevium.xyz');

    const grab = {
      x: Math.round(canvasRect.left + canvasRect.width * (525 / 1425)),
      y: Math.round(canvasRect.top + canvasRect.height * (675 / 1116)),
    };
    const lift = {
      x: grab.x + 14,
      y: Math.round(canvasRect.top + canvasRect.height * (460 / 1116)),
    };
    const rest = { x: 880, y: 440 };

    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // Timeline (330 frames @ 60fps):
    // 0..24: rest | 24..60: glide->grab | 60..66: hold | 66: mouseDown | 72..108: lift->460 |
    // 108..126: hold lifted | 126: mouseUp (drop + ripple!) | 126..270: watch ripple | 270..306: glide->rest | 306..330: settle
    await record60fps('hevium-hero', 330, async (f) => {
      if (f >= 24 && f <= 60) {
        const k = easeInOut((f - 24) / 36);
        await moveCursor(lerp(rest.x, grab.x, k), lerp(rest.y, grab.y, k), false);
      } else if (f === 66) {
        await moveCursor(grab.x, grab.y, true);
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: grab.x, y: grab.y, button: 'left', clickCount: 1 });
      } else if (f >= 72 && f <= 108) {
        const k = easeInOut((f - 72) / 36);
        await moveCursor(lerp(grab.x, lift.x, k), lerp(grab.y, lift.y, k), true);
      } else if (f === 126) {
        await moveCursor(lift.x, lift.y, false);
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: lift.x, y: lift.y, button: 'left', clickCount: 1 });
      } else if (f >= 270 && f <= 306) {
        const k = easeInOut((f - 270) / 36);
        await moveCursor(lerp(lift.x, rest.x, k), lerp(lift.y, rest.y, k), false);
      }
    });
  }

  // ---- CLIP 2: Four Engines (450 frames = 7.50s @ 60fps) ----
  if (want('engines')) {
    const loaded2 = new Promise((r) => on('Page.loadEventFired', r));
    await send('Page.navigate', { url: URL });
    await Promise.race([loaded2, sleep(20000)]);
    await sleep(3000);

    // Discover each panel's exact scrollY + pill coordinates while live, then lock on Stocks
    const engData = await evaluate(`(async () => {
      const sleep = (m) => new Promise((r) => setTimeout(r, m));
      const sec = document.querySelector('#engines');
      if (!sec) return null;
      const baseTop = Math.round(sec.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top: baseTop, behavior: 'instant' });
      await sleep(700);
      const pills = {};
      const ys = {};
      for (const href of ['#stocks', '#launch', '#agents', '#earn']) {
        const p = sec.querySelector('a.pill[href="' + href + '"]');
        const panel = document.querySelector(href);
        if (p) {
          const r = p.getBoundingClientRect();
          pills[href] = { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
        }
        if (panel) {
          // Align so the sticky pill bar stays clear above each panel's content
          ys[href] = Math.round(panel.getBoundingClientRect().top + window.scrollY - 220);
        }
      }
      ys['#stocks'] = baseTop;
      window.scrollTo({ top: baseTop, behavior: 'instant' });
      await sleep(400);
      return { pills, ys };
    })()`);
    if (!engData?.pills?.['#launch']) throw new Error('Could not map #engines pills');
    console.log('Engines positions:', engData);

    const rest = { x: 720, y: 420 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 450 frames = 7.50s:
    // Stocks hold (0..45) -> click Launch + scroll to Launch (45..150) ->
    // click Agents + scroll (150..255) -> click Earn + scroll (255..360) -> click Stocks + scroll back (360..450)
    const seqTabs = [
      { start: 40, href: '#launch', fromY: engData.ys['#stocks'], toY: engData.ys['#launch'] },
      { start: 145, href: '#agents', fromY: engData.ys['#launch'], toY: engData.ys['#agents'] },
      { start: 250, href: '#earn', fromY: engData.ys['#agents'], toY: engData.ys['#earn'] },
      { start: 355, href: '#stocks', fromY: engData.ys['#earn'], toY: engData.ys['#stocks'] },
    ];

    let cur = { ...rest };
    let fromPt = { ...rest };

    await record60fps('hevium-engines', 450, async (f) => {
      for (const s of seqTabs) {
        const target = engData.pills[s.href];
        if (f === s.start) fromPt = { ...cur };
        if (f >= s.start && f <= s.start + 20) {
          const k = easeInOut((f - s.start) / 20);
          cur = { x: lerp(fromPt.x, target.x, k), y: lerp(fromPt.y, target.y, k) };
          await moveCursor(cur.x, cur.y, false);
        } else if (f === s.start + 22) {
          await moveCursor(target.x, target.y, true);
          await evaluate(`document.querySelector('#engines a.pill[href="' + ${JSON.stringify(s.href)} + '"]')?.setAttribute('aria-current', 'true');
            document.querySelectorAll('#engines a.pill').forEach((el) => { if (el.getAttribute('href') !== ${JSON.stringify(s.href)}) el.removeAttribute('aria-current'); });`);
        } else if (f === s.start + 28) {
          await moveCursor(target.x, target.y, false);
        }
        if (f >= s.start + 24 && f <= s.start + 66) {
          const k = easeInOut((f - (s.start + 24)) / 42);
          const y = lerp(s.fromY, s.toY, k);
          await evaluate(`window.scrollTo({ top: ${y.toFixed(2)}, behavior: 'instant' })`);
        }
      }
      if (f === 418) fromPt = { ...cur };
      if (f >= 418 && f <= 440) {
        const k = easeInOut((f - 418) / 22);
        await moveCursor(lerp(fromPt.x, rest.x, k), lerp(fromPt.y, rest.y, k), false);
      }
    });
  }

  // ---- CLIP 3: Animated Trust Bento (390 frames = 6.50s @ 60fps) ----
  if (want('trust')) {
    const loaded3 = new Promise((r) => on('Page.loadEventFired', r));
    await send('Page.navigate', { url: URL });
    await Promise.race([loaded3, sleep(20000)]);
    await sleep(3000);

    const trustBounds = await evaluate(`(async () => {
      const sleep = (m) => new Promise((r) => setTimeout(r, m));
      const sec = document.querySelector('#trust');
      if (!sec) return null;
      const top = Math.round(sec.getBoundingClientRect().top + window.scrollY);
      const yStart = top + 30;
      const yLower = top + 560;
      window.scrollTo({ top: yStart, behavior: 'instant' });
      await sleep(1100);
      return { yStart, yLower };
    })()`);
    if (!trustBounds) throw new Error('#trust section not found');
    await removeCursor();

    // 390 frames = 6.50s:
    // 0..120 hold top card -> 120..198 smooth pan down -> 198..300 hold lower cards -> 300..372 pan back up -> 372..390 settle
    await record60fps('hevium-trust', 390, async (f) => {
      if (f >= 120 && f <= 198) {
        const k = easeInOut((f - 120) / 78);
        const y = lerp(trustBounds.yStart, trustBounds.yLower, k);
        await evaluate(`window.scrollTo({ top: ${y.toFixed(2)}, behavior: 'instant' })`);
      } else if (f >= 300 && f <= 372) {
        const k = easeInOut((f - 300) / 72);
        const y = lerp(trustBounds.yLower, trustBounds.yStart, k);
        await evaluate(`window.scrollTo({ top: ${y.toFixed(2)}, behavior: 'instant' })`);
      }
    });
  }

  // ---- CLIP 4: Closing CTA Coins + Pixel Ripple (420 frames = 7.00s @ 60fps) ----
  if (want('cta')) {
    const loaded4 = new Promise((r) => on('Page.loadEventFired', r));
    await send('Page.navigate', { url: URL });
    await Promise.race([loaded4, sleep(20000)]);
    await sleep(3200);

    await evaluate(`(() => {
      const fin = document.querySelector('#final');
      if (!fin) throw new Error('#final not found');
      const top = Math.round(fin.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top, behavior: 'instant' });
      fin.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => e.preventDefault(), { capture: true }));
    })()`);
    await sleep(1200);

    const coins = await evaluate(`(() => {
      const tokens = [...document.querySelectorAll('#final .Bnhv1W_token')].map((el) => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: r.width };
      });
      const leftCoin = tokens.find((t) => t.w > 40 && t.x < 420 && t.y > 320 && t.y < 580) || tokens.find((t) => t.x < 420);
      const rightCoin = tokens.find((t) => t.w > 40 && t.x > 1020 && t.y > 320 && t.y < 580) || tokens.find((t) => t.x > 1020);
      return { leftCoin, rightCoin };
    })()`);
    if (!coins?.leftCoin || !coins?.rightCoin) throw new Error('CTA coins not found');

    const rest = { x: 540, y: 440 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 420 frames = 7.00s @ 60fps:
    // 0..24 rest -> 24..54 glide leftCoin -> 54..90 hover flip -> 90..98 press+release (ripple 1) ->
    // 174..216 glide rightCoin -> 216..252 hover flip -> 252..260 press+release (ripple 2) ->
    // 345..385 glide rest -> 385..420 settle
    await record60fps('hevium-cta', 420, async (f) => {
      if (f >= 24 && f <= 54) {
        const k = easeInOut((f - 24) / 30);
        await moveCursor(lerp(rest.x, coins.leftCoin.x, k), lerp(rest.y, coins.leftCoin.y, k), false);
      } else if (f === 90) {
        await moveCursor(coins.leftCoin.x, coins.leftCoin.y, true);
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: coins.leftCoin.x, y: coins.leftCoin.y, button: 'left', clickCount: 1 });
      } else if (f === 98) {
        await moveCursor(coins.leftCoin.x, coins.leftCoin.y, false);
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: coins.leftCoin.x, y: coins.leftCoin.y, button: 'left', clickCount: 1 });
      } else if (f >= 174 && f <= 216) {
        const k = easeInOut((f - 174) / 42);
        await moveCursor(lerp(coins.leftCoin.x, coins.rightCoin.x, k), lerp(coins.leftCoin.y, coins.rightCoin.y, k), false);
      } else if (f === 252) {
        await moveCursor(coins.rightCoin.x, coins.rightCoin.y, true);
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: coins.rightCoin.x, y: coins.rightCoin.y, button: 'left', clickCount: 1 });
      } else if (f === 260) {
        await moveCursor(coins.rightCoin.x, coins.rightCoin.y, false);
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: coins.rightCoin.x, y: coins.rightCoin.y, button: 'left', clickCount: 1 });
      } else if (f >= 345 && f <= 385) {
        const k = easeInOut((f - 345) / 40);
        await moveCursor(lerp(coins.rightCoin.x, rest.x, k), lerp(coins.rightCoin.y, rest.y, k), false);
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
