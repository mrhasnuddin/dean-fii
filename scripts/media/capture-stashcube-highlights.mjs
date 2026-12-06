#!/usr/bin/env node
// Record true deterministic 60.00 fps interactive highlight loops from https://stashcube.vercel.app/
// Uses a deterministic virtual-clock controller during recording so pixel-matrix reveals,
// 3D isometric lime pixel-cube card hovers, faceted filtering, Visual Profile pages,
// and Remote MCP config switches render at exact 16.6667ms steps with lean file sizes.
//
// Outputs in public/media/motion/:
//   - stashcube-hero.mp4,   stashcube-hero-sm.mp4,   stashcube-hero-poster.webp
//   - stashcube-cards.mp4,  stashcube-cards-sm.mp4,  stashcube-cards-poster.webp
//   - stashcube-inspo.mp4,  stashcube-inspo-sm.mp4,  stashcube-inspo-poster.webp
//   - stashcube-agents.mp4, stashcube-agents-sm.mp4, stashcube-agents-poster.webp
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'media', 'motion');
const BASE_URL = 'https://stashcube.vercel.app';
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
    try { return document.getAnimations({ subtree: true }); } catch { return document.getAnimations(); }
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
        try { if (typeof t.fn === 'function') t.fn(...t.args); } catch {}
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
          const activeDur = anim.effect?.getComputedTiming?.()?.activeDuration;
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
        try { fn(vPerf); } catch {}
      }
      stepAnimations(dtMs);
      return new Promise((resolve) => origRaf(() => resolve(true)));
    },
  };
})();`;

const profile = mkdtempSync(join(tmpdir(), 'sc-cap60-prof-'));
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
    if (m) { clearTimeout(timer); res(+m[1]); }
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
  if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
  else listeners.get(m.method)?.(m.params);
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
    let c = document.getElementById('sc-cap-cursor');
    if (!c) {
      c = document.createElement('div');
      c.id = 'sc-cap-cursor';
      c.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;pointer-events:none;z-index:2147483647;transform:translate3d(' + ${x} + 'px,' + ${y} + 'px,0);transition:none;';
      c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 2.5L20 11.5L12.5 13.8L9.2 21L4 2.5Z" fill="#0a0a0a" stroke="#95d914" stroke-width="1.8" stroke-linejoin="round"/></svg>';
      document.body.appendChild(c);
    }
  })()`);
}

async function moveCursor(x, y, pressed = false) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await evaluate(`(() => {
    const c = document.getElementById('sc-cap-cursor');
    if (c) c.style.transform = 'translate3d(' + ${x.toFixed(1)} + 'px,' + ${y.toFixed(1)} + 'px,0) scale(' + ${pressed ? 0.86 : 1} + ')';
  })()`);
}

async function clickAt(x, y) {
  await moveCursor(x, y, true);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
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
  const work = mkdtempSync(join(tmpdir(), `sc-f60-${id}-`));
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
      q = 65;
      encodePoster(q);
    }
    console.log(
      `  -> ${id}.mp4 ${(statSync(desktopPath).size / 1024).toFixed(0)}KB (crf ${dCrf}), -sm ${(statSync(mobilePath).size / 1024).toFixed(0)}KB (crf ${mCrf}), poster ${(statSync(posterPath).size / 1024).toFixed(0)}KB (q ${q})`,
    );
  } finally {
    await evaluate(`window.__vc?.unfreeze?.()`).catch(() => {});
    try { rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
  }
}

async function openPath(path = '/') {
  const loaded = new Promise((r) => on('Page.loadEventFired', r));
  await send('Page.navigate', { url: `${BASE_URL}${path}` });
  await Promise.race([loaded, sleep(20000)]);
  await sleep(3400);
}

try {
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: VIRTUAL_CLOCK_INIT });
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

  // ---- CLIP 1: Quick-Setup Terminal & Pixel-Matrix Hero (360 frames = 6.00s @ 60fps) ----
  if (want('hero')) {
    await openPath('/');
    const pts = await evaluate(`(() => {
      const findBtn = (re) => {
        const el = [...document.querySelectorAll('main button, main a')].find((x) => {
          const r = x.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.top < 780 && re.test((x.textContent || '').trim());
        });
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };
      return {
        mcp: findBtn(/^mcp$/i),
        pnpm: findBtn(/^pnpm$/i),
        yourAi: findBtn(/^your ai$/i),
        skill: findBtn(/^skill$/i),
        cta: findBtn(/browse library/i),
      };
    })()`);
    console.log('Hero interactive pts:', pts);

    const rest = { x: 1120, y: 240 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 360f (6.00s): click MCP -> click pnpm -> click Your AI -> click Skill -> hover Browse library -> rest
    const steps = [
      pts.mcp && { f: 24, pt: pts.mcp, clickF: 48 },
      pts.pnpm && { f: 84, pt: pts.pnpm, clickF: 108 },
      pts.yourAi && { f: 144, pt: pts.yourAi, clickF: 168 },
      pts.skill && { f: 204, pt: pts.skill, clickF: 228 },
      pts.cta && { f: 256, pt: pts.cta, clickF: 0 }, // hover only (don't navigate away!)
    ].filter(Boolean);

    let cur = { ...rest };
    let from = { ...rest };

    await record60fps(
      'stashcube-hero',
      360,
      23,
      async (f) => {
        for (const s of steps) {
          const arrive = s.clickF ? s.clickF - 2 : s.f + 28;
          if (f === s.f) from = { ...cur };
          if (f >= s.f && f < arrive) {
            const k = easeInOut((f - s.f) / Math.max(1, arrive - s.f));
            cur = { x: lerp(from.x, s.pt.x, k), y: lerp(from.y, s.pt.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (s.clickF && f === s.clickF) {
            await clickAt(s.pt.x, s.pt.y);
            cur = { ...s.pt };
          } else if (s.clickF && f === s.clickF + 5) {
            await moveCursor(s.pt.x, s.pt.y, false);
          }
        }
        if (f === 314) from = { ...cur };
        if (f >= 314 && f <= 346) {
          const k = easeInOut((f - 314) / 32);
          cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
          await moveCursor(cur.x, cur.y, false);
        }
      },
      120,
    );
  }

  // ---- CLIP 2: 3D Pixel-Cube Card Hover & Grid/List View (/c/ui, 360 frames = 6.00s @ 60fps) ----
  if (want('cards')) {
    await openPath('/c/ui');
    const uiPts = await evaluate(`(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      // Scroll slightly so two full rows of resource cards + GRID/LIST toggle are framed cleanly
      window.scrollTo({ top: 150, behavior: 'instant' });
      const cardLinks = [...document.querySelectorAll('main a[href^="/item/"]')].filter((a) => {
        const r = a.getBoundingClientRect();
        return r.width > 160 && r.top >= 140 && r.bottom <= 860;
      });
      const cards = cardLinks.slice(0, 4).map((a) => {
        const r = a.getBoundingClientRect();
        return { x: Math.round(r.left + r.width * 0.52), y: Math.round(r.top + r.height * 0.45) };
      });
      const btns = [...document.querySelectorAll('main button')];
      const findB = (re) => {
        const b = btns.find((x) => re.test((x.textContent || '').trim()));
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };
      return { cards, listBtn: findB(/^list$/i), gridBtn: findB(/^grid$/i) };
    })()`);
    console.log('UI cards/buttons:', uiPts);
    if (uiPts.cards.length < 3) throw new Error('Could not find enough /c/ui resource cards');

    const rest = { x: 1320, y: 120 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 360f: hover card 0 -> card 1 -> card 2 -> card 3 -> click LIST -> hold -> click GRID -> rest
    let cur = { ...rest };
    let from = { ...rest };

    await record60fps(
      'stashcube-cards',
      360,
      23,
      async (f) => {
        const hovers = [
          { s: 18, e: 40, pt: uiPts.cards[0] },
          { s: 70, e: 92, pt: uiPts.cards[1] },
          { s: 122, e: 144, pt: uiPts.cards[2] },
          uiPts.cards[3] && { s: 174, e: 196, pt: uiPts.cards[3] },
        ].filter(Boolean);

        for (const h of hovers) {
          if (f === h.s) from = { ...cur };
          if (f >= h.s && f <= h.e) {
            const k = easeInOut((f - h.s) / (h.e - h.s));
            cur = { x: lerp(from.x, h.pt.x, k), y: lerp(from.y, h.pt.y, k) };
            await moveCursor(cur.x, cur.y, false);
          }
        }
        if (uiPts.listBtn && uiPts.gridBtn) {
          if (f === 222) from = { ...cur };
          if (f >= 222 && f < 246) {
            const k = easeInOut((f - 222) / 24);
            cur = { x: lerp(from.x, uiPts.listBtn.x, k), y: lerp(from.y, uiPts.listBtn.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === 248) {
            await clickAt(uiPts.listBtn.x, uiPts.listBtn.y);
            cur = { ...uiPts.listBtn };
          } else if (f === 253) {
            await moveCursor(uiPts.listBtn.x, uiPts.listBtn.y, false);
          } else if (f === 296) {
            from = { ...cur };
          } else if (f >= 296 && f < 316) {
            const k = easeInOut((f - 296) / 20);
            cur = { x: lerp(from.x, uiPts.gridBtn.x, k), y: lerp(from.y, uiPts.gridBtn.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === 318) {
            await clickAt(uiPts.gridBtn.x, uiPts.gridBtn.y);
            cur = { ...uiPts.gridBtn };
          } else if (f === 323) {
            await moveCursor(uiPts.gridBtn.x, uiPts.gridBtn.y, false);
          } else if (f === 330) {
            from = { ...cur };
          } else if (f >= 330 && f <= 354) {
            const k = easeInOut((f - 330) / 24);
            cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
            await moveCursor(cur.x, cur.y, false);
          }
        }
      },
      105,
    );
  }

  // ---- CLIP 3: Inspiration Facet Filtering & Visual Profile (/c/inspiration -> /item/..., 372 frames = 6.20s @ 60fps) ----
  if (want('inspo')) {
    await openPath('/c/inspiration');
    const inspoPts = await evaluate(`(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo({ top: 110, behavior: 'instant' });
      const findPill = (re) => {
        const b = [...document.querySelectorAll('main button, main a')].find((x) => {
          const r = x.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.top < 640 && re.test((x.textContent || '').trim());
        });
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };
      return {
        dark: findPill(/^dark(\\s|\\d|$)/i),
        minimal: findPill(/^minimal(\\s|\\d|$)/i),
      };
    })()`);
    console.log('Inspiration facet pills:', inspoPts);

    const rest = { x: 1180, y: 180 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    let firstCard = null;
    let backLogo = null;
    let cur = { ...rest };
    let from = { ...rest };

    // 372f (6.20s): click Dark -> click Minimal -> probe first card -> click card (opens Visual Profile /item/...) ->
    // scroll slightly to showcase hex palette swatches -> hold -> fade cleanly by scrolling or holding
    await record60fps(
      'stashcube-inspo',
      372,
      23,
      async (f) => {
        if (inspoPts.dark) {
          if (f === 18) from = { ...cur };
          if (f >= 18 && f < 44) {
            const k = easeInOut((f - 18) / 26);
            cur = { x: lerp(from.x, inspoPts.dark.x, k), y: lerp(from.y, inspoPts.dark.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === 46) {
            await clickAt(inspoPts.dark.x, inspoPts.dark.y);
            cur = { ...inspoPts.dark };
          } else if (f === 51) {
            await moveCursor(inspoPts.dark.x, inspoPts.dark.y, false);
          }
        }
        if (inspoPts.minimal) {
          if (f === 70) from = { ...cur };
          if (f >= 70 && f < 96) {
            const k = easeInOut((f - 70) / 26);
            cur = { x: lerp(from.x, inspoPts.minimal.x, k), y: lerp(from.y, inspoPts.minimal.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === 98) {
            await clickAt(inspoPts.minimal.x, inspoPts.minimal.y);
            cur = { ...inspoPts.minimal };
          } else if (f === 103) {
            await moveCursor(inspoPts.minimal.x, inspoPts.minimal.y, false);
          }
        }
        if (f === 120) {
          firstCard = await evaluate(`(() => {
            const a = [...document.querySelectorAll('main a[href^="/item/"]')].find((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 160 && r.top >= 260 && r.bottom <= 880;
            });
            if (!a) return null;
            const r = a.getBoundingClientRect();
            return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height * 0.45) };
          })()`);
          console.log('Filtered inspo card:', firstCard);
          from = { ...cur };
        }
        if (firstCard && f >= 122 && f < 152) {
          const k = easeInOut((f - 122) / 30);
          cur = { x: lerp(from.x, firstCard.x, k), y: lerp(from.y, firstCard.y, k) };
          await moveCursor(cur.x, cur.y, false);
        } else if (firstCard && f === 168) {
          await clickAt(firstCard.x, firstCard.y);
          cur = { ...firstCard };
        } else if (firstCard && f === 173) {
          await moveCursor(firstCard.x, firstCard.y, false);
        } else if (f === 196) {
          await evaluate(`window.scrollTo({ top: 56, behavior: 'instant' })`);
        } else if (f === 210) {
          // Move pointer cleanly across extracted palette swatches
          const sw = await evaluate(`(() => {
            const el = document.querySelector('main [style*="background"], main button[title*="#"], main code');
            if (!el) return { x: 420, y: 540 };
            const r = el.getBoundingClientRect();
            return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
          })()`);
          from = { ...cur };
          backLogo = sw;
        } else if (backLogo && f >= 212 && f <= 246) {
          const k = easeInOut((f - 212) / 34);
          cur = { x: lerp(from.x, backLogo.x, k), y: lerp(from.y, backLogo.y, k) };
          await moveCursor(cur.x, cur.y, false);
        } else if (f === 310) {
          // Return smoothly to /c/inspiration so the video closes seamlessly
          await evaluate(`window.history.back()`);
        } else if (f === 326) {
          await evaluate(`window.scrollTo({ top: 110, behavior: 'instant' })`);
          from = { ...cur };
        } else if (f >= 328 && f <= 362) {
          const k = easeInOut((f - 328) / 34);
          cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
          await moveCursor(cur.x, cur.y, false);
        }
      },
      265,
    );
  }

  // ---- CLIP 4: Remote MCP & Agent Hub (/agents, 360 frames = 6.00s @ 60fps) ----
  if (want('agents')) {
    await openPath('/agents');
    const agentPts = await evaluate(`(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      const findTab = (re) => {
        const b = [...document.querySelectorAll('main button')].find((x) => {
          const r = x.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && re.test((x.textContent || '').trim());
        });
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };
      return {
        claude: findTab(/claude code/i),
        cursor: findTab(/^cursor$/i),
        codex: findTab(/^codex$/i),
        url: findTab(/^url$/i),
        maxY: Math.min(480, Math.max(0, document.documentElement.scrollHeight - window.innerHeight)),
      };
    })()`);
    console.log('Agent hub pts:', agentPts);

    const rest = { x: 1080, y: 240 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 360f (6.00s): Cursor -> Codex -> URL -> Claude Code -> scroll peek MCP tools -> scroll back up -> rest
    const tabs = [
      agentPts.cursor && { f: 18, pt: agentPts.cursor, clickF: 40 },
      agentPts.codex && { f: 74, pt: agentPts.codex, clickF: 94 },
      agentPts.url && { f: 128, pt: agentPts.url, clickF: 148 },
      agentPts.claude && { f: 180, pt: agentPts.claude, clickF: 200 },
    ].filter(Boolean);

    let cur = { ...rest };
    let from = { ...rest };

    await record60fps(
      'stashcube-agents',
      360,
      23,
      async (f) => {
        for (const t of tabs) {
          if (f === t.f) from = { ...cur };
          if (f >= t.f && f < t.clickF) {
            const k = easeInOut((f - t.f) / (t.clickF - t.f));
            cur = { x: lerp(from.x, t.pt.x, k), y: lerp(from.y, t.pt.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === t.clickF) {
            await clickAt(t.pt.x, t.pt.y);
            cur = { ...t.pt };
          } else if (f === t.clickF + 5) {
            await moveCursor(t.pt.x, t.pt.y, false);
          }
        }
        if (f >= 224 && f <= 268) {
          const y = lerp(0, agentPts.maxY, easeInOut((f - 224) / 44));
          await evaluate(`window.scrollTo({ top: ${y.toFixed(1)}, behavior: 'instant' })`);
        } else if (f >= 294 && f <= 338) {
          const y = lerp(agentPts.maxY, 0, easeInOut((f - 294) / 44));
          await evaluate(`window.scrollTo({ top: ${y.toFixed(1)}, behavior: 'instant' })`);
        }
        if (f === 320) from = { ...cur };
        if (f >= 320 && f <= 350) {
          const k = easeInOut((f - 320) / 30);
          cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
          await moveCursor(cur.x, cur.y, false);
        }
      },
      90,
    );
  }
} finally {
  ws.close();
  chrome.kill();
  await sleep(400);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
}
