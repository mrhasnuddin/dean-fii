#!/usr/bin/env node
// Record true deterministic 60.00 fps walkthrough & interactive highlight loops from https://naro-mu.vercel.app/
// Uses a deterministic virtual-clock controller during recording so React transitions, carousel slides,
// live Swap quotes, Mining tab switches, Network Data charts, and Mobile-First navigation render at exact 60Hz.
//
// Outputs in public/media/motion/:
//   - naro.mp4,        naro-sm.mp4,        naro-poster.webp        (1280x800, 14.50s 6-tab tour)
//   - naro-mobile.mp4, naro-mobile-sm.mp4, naro-mobile-poster.webp (1440x900, 6.00s Desktop+Mobile composite)
//   - naro-swap.mp4,   naro-swap-sm.mp4,   naro-swap-poster.webp   (1440x900, 6.00s Swap live quote)
//   - naro-mining.mp4, naro-mining-sm.mp4, naro-mining-poster.webp (1440x900, 6.00s Mining pools & zone)
//   - naro-wallet.mp4, naro-wallet-sm.mp4, naro-wallet-poster.webp (1440x900, 6.00s BNB Testnet wallet connect)
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'media', 'motion');
const BASE_URL = 'https://naro-mu.vercel.app/';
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

const profile = mkdtempSync(join(tmpdir(), 'naro-cap60-prof-'));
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
    '--window-size=1440,900',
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
    let c = document.getElementById('naro-cap-cursor');
    if (!c) {
      c = document.createElement('div');
      c.id = 'naro-cap-cursor';
      c.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;pointer-events:none;z-index:2147483647;transform:translate3d(' + ${x} + 'px,' + ${y} + 'px,0);transition:none;';
      c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 2.5L20 11.5L12.5 13.8L9.2 21L4 2.5Z" fill="#080b0a" stroke="#01fea3" stroke-width="1.8" stroke-linejoin="round"/></svg>';
      document.body.appendChild(c);
    }
  })()`);
}

async function moveCursor(x, y, pressed = false) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await evaluate(`(() => {
    const c = document.getElementById('naro-cap-cursor');
    if (c) c.style.transform = 'translate3d(' + ${x.toFixed(1)} + 'px,' + ${y.toFixed(1)} + 'px,0) scale(' + ${pressed ? 0.86 : 1} + ')';
  })()`);
}

async function clickAt(x, y) {
  await moveCursor(x, y, true);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

function encodeVariant(inputPattern, size, dest, crf) {
  const r = spawnSync(
    'ffmpeg',
    [
      '-v', 'error', '-y',
      '-framerate', String(FPS),
      '-i', inputPattern,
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

function encodePosterFile(srcJpg, destWebp) {
  let q = 78;
  const run = (qual) => {
    const p = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', srcJpg, '-quality', String(qual), destWebp], { stdio: 'inherit' });
    if (p.status) throw new Error(`poster failed for ${destWebp}`);
  };
  run(q);
  if (statSync(destWebp).size > MAX_POSTER_BYTES) {
    q = 65;
    run(q);
  }
  return q;
}

async function captureFramesToDir(dir, totalFrames, onFrame, settleWaitMs = 0) {
  await evaluate(`window.__vc.freeze()`);
  const t0 = Date.now();
  try {
    for (let f = 0; f < totalFrames; f++) {
      await onFrame(f);
      await evaluate(`window.__vc.step(${DT_MS.toFixed(6)})`);
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      writeFileSync(join(dir, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
    }
  } finally {
    await evaluate(`window.__vc?.unfreeze?.()`).catch(() => {});
  }
  if (settleWaitMs) await sleep(settleWaitMs);
  return ((Date.now() - t0) / 1000).toFixed(1);
}

async function record60fps(id, w, h, totalFrames, baseCrf, onFrame, posterFrame = 0) {
  const work = mkdtempSync(join(tmpdir(), `naro-f60-${id}-`));
  try {
    const sec = await captureFramesToDir(work, totalFrames, onFrame);
    console.log(`${id}: ${totalFrames} deterministic frames @ ${FPS}fps (${(totalFrames / FPS).toFixed(2)}s video, captured in ${sec}s)`);

    mkdirSync(OUT, { recursive: true });
    const desktopPath = join(OUT, `${id}.mp4`);
    let dCrf = baseCrf;
    encodeVariant(join(work, 'f%05d.jpg'), `${w}:${h}`, desktopPath, dCrf);
    if (statSync(desktopPath).size > MAX_DESKTOP_BYTES) {
      dCrf += 2;
      encodeVariant(join(work, 'f%05d.jpg'), `${w}:${h}`, desktopPath, dCrf);
    }

    const mobilePath = join(OUT, `${id}-sm.mp4`);
    let mCrf = dCrf + 2;
    encodeVariant(join(work, 'f%05d.jpg'), '960:600', mobilePath, mCrf);
    if (statSync(mobilePath).size > MAX_MOBILE_BYTES) {
      mCrf += 2;
      encodeVariant(join(work, 'f%05d.jpg'), '960:600', mobilePath, mCrf);
    }

    const posterPath = join(OUT, `${id}-poster.webp`);
    const q = encodePosterFile(join(work, `f${String(posterFrame).padStart(5, '0')}.jpg`), posterPath);
    console.log(
      `  -> ${id}.mp4 ${(statSync(desktopPath).size / 1024).toFixed(0)}KB (crf ${dCrf}), -sm ${(statSync(mobilePath).size / 1024).toFixed(0)}KB (crf ${mCrf}), poster ${(statSync(posterPath).size / 1024).toFixed(0)}KB (q ${q})`,
    );
  } finally {
    try { rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
  }
}

async function openNaro(hash = '#overview', { w = 1440, h = 900, dpr = 1, mobile = false } = {}) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile, hasTouch: mobile });
  const loaded = new Promise((r) => on('Page.loadEventFired', r));
  await send('Page.navigate', { url: `${BASE_URL}${hash}` });
  await Promise.race([loaded, sleep(20000)]);
  // Wait until the app's initial "Loading…" overlay clears and main nav / buttons mount
  await evaluate(`(async () => {
    const sleep = (m) => new Promise((r) => setTimeout(r, m));
    for (let i = 0; i < 40; i++) {
      const txt = document.body?.innerText || '';
      const hasContent = document.querySelector('main') && !/^\\s*Loading/i.test(txt.trim());
      if (hasContent && document.querySelectorAll('a[href="#swap"]').length > 0) break;
      await sleep(150);
    }
    await sleep(900);
  })()`);
}

const MOCK_WALLET_INIT = `(() => {
  if (!window.location.search.includes('mockwallet=1')) return;
  if (window.ethereum) return;
  const ADDR = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';
  const CHAIN_HEX = '0x61';
  const ICON = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#141c19"/><path d="M29.5 10.5L21.8 16.2L23.2 12.8L29.5 10.5ZM10.5 10.5L18.1 16.3L16.8 12.8L10.5 10.5ZM26.6 25.1L24.5 28.3L28.9 29.5L30.1 25.2L26.6 25.1ZM9.9 25.2L11.1 29.5L15.5 28.3L13.4 25.1L9.9 25.2Z" fill="#f6851b"/><path d="M15.3 18.6L14 20.6L18.5 20.8L18.3 16L15.3 18.6ZM24.7 18.6L21.6 15.9L21.5 20.8L26 20.6L24.7 18.6ZM15.5 28.3L18.2 27L15.9 25.2L15.5 28.3ZM21.8 27L24.5 28.3L24.1 25.2L21.8 27Z" fill="#e2761b"/></svg>'
  );
  let connected = false;
  const listeners = new Map();
  const emit = (ev, val) => {
    for (const fn of listeners.get(ev) || []) {
      try { fn(val); } catch {}
    }
  };
  const provider = {
    isMetaMask: true,
    selectedAddress: null,
    chainId: CHAIN_HEX,
    networkVersion: '97',
    on(ev, fn) {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev).add(fn);
      return provider;
    },
    addListener(ev, fn) { return provider.on(ev, fn); },
    removeListener(ev, fn) { listeners.get(ev)?.delete(fn); return provider; },
    off(ev, fn) { return provider.removeListener(ev, fn); },
    async request({ method }) {
      switch (method) {
        case 'eth_requestAccounts':
          connected = true;
          provider.selectedAddress = ADDR;
          emit('accountsChanged', [ADDR]);
          emit('connect', { chainId: CHAIN_HEX });
          return [ADDR];
        case 'eth_accounts':
          return connected ? [ADDR] : [];
        case 'eth_chainId':
          return CHAIN_HEX;
        case 'net_version':
          return '97';
        case 'wallet_switchEthereumChain':
        case 'wallet_addEthereumChain':
          return null;
        case 'wallet_requestPermissions':
          return [{ parentCapability: 'eth_accounts' }];
        case 'eth_getBalance':
          return '0x5d43d7b3a408000';
        case 'eth_blockNumber':
          return '0x2c00000';
        case 'eth_getCode':
          return '0x';
        case 'eth_estimateGas':
          return '0x5208';
        case 'eth_gasPrice':
          return '0x12a05f200';
        case 'eth_call':
          return '0x' + '0'.repeat(64);
        default:
          return null;
      }
    },
  };
  window.ethereum = provider;
  const info = { uuid: 'naro-cap-metamask', name: 'MetaMask', icon: ICON, rdns: 'io.metamask' };
  const announce = () => window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: Object.freeze({ info, provider }) }));
  window.addEventListener('eip6963:requestProvider', announce);
  announce();
})();`;

try {
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: VIRTUAL_CLOCK_INIT });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK_WALLET_INIT });

  // ---- CLIP 1: Preview 6-tab Dapp Walkthrough (1280x800, 870 frames = 14.50s @ 60fps) ----
  if (want('preview')) {
    await openNaro('#overview', { w: 1280, h: 800, dpr: 1, mobile: false });
    const navPts = await evaluate(`(() => {
      const box = (sel) => {
        const el = [...document.querySelectorAll(sel)].find((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };
      return {
        overview: box('aside nav a[href="#overview"], nav a[href="#overview"]'),
        swap: box('aside nav a[href="#swap"], nav a[href="#swap"]'),
        rewards: box('aside nav a[href="#rewards"], nav a[href="#rewards"]'),
        network: box('aside nav a[href="#network"], nav a[href="#network"]'),
        account: box('aside nav a[href="#account"], nav a[href="#account"]'),
        community: box('aside nav a[href="#community"], nav a[href="#community"]'),
      };
    })()`);
    console.log('Preview nav points:', navPts);

    const rest = { x: 760, y: 260 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 870 frames (14.50s @ 60fps):
    // 0..108 Home hold & peek scroll | 108..240 Swap (+ click 50%) | 240..372 Mining (+ click Promo 30%) |
    // 372..528 Data (scroll down to donut & back) | 528..642 Me | 642..768 My Team (+ peek scroll) |
    // 768..870 Home settle
    const scrollApp = async (y) => {
      await evaluate(`(() => {
        const el = [document.scrollingElement, document.querySelector('main'), ...document.querySelectorAll('main > div')]
          .find((n) => n && n.scrollHeight > n.clientHeight + 20) || document.scrollingElement;
        if (el) el.scrollTop = ${y.toFixed(1)};
      })()`);
    };

    const getScrollMax = () =>
      evaluate(`(() => {
        const el = [document.scrollingElement, document.querySelector('main'), ...document.querySelectorAll('main > div')]
          .find((n) => n && n.scrollHeight > n.clientHeight + 20) || document.scrollingElement;
        return el ? Math.max(0, el.scrollHeight - el.clientHeight) : 0;
      })()`);

    let maxScroll = 420;
    let curPt = { ...rest };
    let fromPt = { ...rest };

    await record60fps(
      'naro',
      1280,
      800,
      870,
      24,
      async (f) => {
        // Home peek scroll (frames 24..96)
        if (f === 20) maxScroll = Math.min(460, await getScrollMax());
        if (f >= 24 && f <= 56) await scrollApp(lerp(0, maxScroll, easeInOut((f - 24) / 32)));
        else if (f >= 64 && f <= 96) await scrollApp(lerp(maxScroll, 0, easeInOut((f - 64) / 32)));

        // Segment transitions helper
        const goTab = async (startF, pt, extraClickStart = 0, extraFinder = null) => {
          if (!pt) return;
          if (f === startF) fromPt = { ...curPt };
          if (f >= startF && f <= startF + 18) {
            const k = easeInOut((f - startF) / 18);
            curPt = { x: lerp(fromPt.x, pt.x, k), y: lerp(fromPt.y, pt.y, k) };
            await moveCursor(curPt.x, curPt.y, false);
          } else if (f === startF + 20) {
            await clickAt(pt.x, pt.y);
            curPt = { ...pt };
          } else if (f === startF + 24) {
            await moveCursor(pt.x, pt.y, false);
          }
          if (extraClickStart && extraFinder) {
            if (f === extraClickStart) {
              fromPt = { ...curPt };
              extraFinder.pt = await extraFinder.find();
            }
            if (extraFinder.pt && f >= extraClickStart && f <= extraClickStart + 20) {
              const k = easeInOut((f - extraClickStart) / 20);
              curPt = { x: lerp(fromPt.x, extraFinder.pt.x, k), y: lerp(fromPt.y, extraFinder.pt.y, k) };
              await moveCursor(curPt.x, curPt.y, false);
            } else if (extraFinder.pt && f === extraClickStart + 22) {
              await clickAt(extraFinder.pt.x, extraFinder.pt.y);
              curPt = { ...extraFinder.pt };
            } else if (extraFinder.pt && f === extraClickStart + 26) {
              await moveCursor(extraFinder.pt.x, extraFinder.pt.y, false);
            }
          }
        };

        const fiftyFinder = {
          pt: null,
          find: () =>
            evaluate(`(() => {
              const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '50%');
              if (!b) return null;
              const r = b.getBoundingClientRect();
              return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
            })()`),
        };
        const promoFinder = {
          pt: null,
          find: () =>
            evaluate(`(() => {
              const b = [...document.querySelectorAll('button')].find((x) => /promo/i.test(x.textContent || ''));
              if (!b) return null;
              const r = b.getBoundingClientRect();
              return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
            })()`),
        };

        if (f >= 104 && f < 236) await goTab(104, navPts.swap, 152, fiftyFinder);
        else if (f >= 236 && f < 368) await goTab(236, navPts.rewards, 286, promoFinder);
        else if (f >= 368 && f < 524) {
          await goTab(368, navPts.network);
          if (f === 404) maxScroll = Math.min(720, await getScrollMax());
          if (f >= 406 && f <= 454) await scrollApp(lerp(0, maxScroll, easeInOut((f - 406) / 48)));
          else if (f >= 478 && f <= 516) await scrollApp(lerp(maxScroll, 0, easeInOut((f - 478) / 38)));
        } else if (f >= 524 && f < 638) {
          await goTab(524, navPts.account);
        } else if (f >= 638 && f < 764) {
          await goTab(638, navPts.community);
          if (f === 674) maxScroll = Math.min(400, await getScrollMax());
          if (f >= 676 && f <= 712) await scrollApp(lerp(0, maxScroll, easeInOut((f - 676) / 36)));
          else if (f >= 726 && f <= 756) await scrollApp(lerp(maxScroll, 0, easeInOut((f - 726) / 30)));
        } else if (f >= 764) {
          await goTab(764, navPts.overview);
          if (f === 806) fromPt = { ...curPt };
          if (f >= 806 && f <= 838) {
            const k = easeInOut((f - 806) / 32);
            curPt = { x: lerp(fromPt.x, rest.x, k), y: lerp(fromPt.y, rest.y, k) };
            await moveCursor(curPt.x, curPt.y, false);
          }
        }
      },
      12,
    );
  }

  // ---- CLIP 2: Mobile-First & Desktop Responsive Composite (1440x900, 360 frames = 6.00s @ 60fps) ----
  if (want('mobile')) {
    const deskWork = mkdtempSync(join(tmpdir(), 'naro-desk-c-'));
    const mobWork = mkdtempSync(join(tmpdir(), 'naro-mob-c-'));
    try {
      // Part A: Desktop Home hero carousel (1280x800)
      await openNaro('#overview', { w: 1280, h: 800, dpr: 1, mobile: false });
      const nextBtn = await evaluate(`(() => {
        const b = [...document.querySelectorAll('button')].find((el) => /next/i.test(el.getAttribute('aria-label') || '') || /›|»|>/.test(el.textContent.trim()));
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      })()`);
      const dRest = { x: 760, y: 240 };
      await injectCursor(dRest.x, dRest.y);
      await moveCursor(dRest.x, dRest.y);

      const dClicks = [70, 165, 260];
      await captureFramesToDir(deskWork, 360, async (f) => {
        if (!nextBtn) return;
        for (const c of dClicks) {
          if (f >= c - 24 && f < c) {
            const k = easeInOut((f - (c - 24)) / 24);
            await moveCursor(lerp(dRest.x, nextBtn.x, k), lerp(dRest.y, nextBtn.y, k), false);
          } else if (f === c) {
            await clickAt(nextBtn.x, nextBtn.y);
          } else if (f === c + 5) {
            await moveCursor(nextBtn.x, nextBtn.y, false);
          } else if (f >= c + 6 && f <= c + 28) {
            const k = easeInOut((f - (c + 6)) / 22);
            await moveCursor(lerp(nextBtn.x, dRest.x, k), lerp(nextBtn.y, dRest.y, k), false);
          }
        }
      });

      // Part B: Mobile 390x844 (2x DPR) tapping 5-tab bottom bar (Home -> Swap -> Mining -> Data -> Me -> Home)
      await openNaro('#overview', { w: 390, h: 844, dpr: 2, mobile: true });
      const mTabs = await evaluate(`(() => {
        const get = (href) => {
          const el = [...document.querySelectorAll('nav a[href="' + href + '"]')].find((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.top > 760;
          });
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
        };
        return {
          overview: get('#overview'),
          swap: get('#swap'),
          rewards: get('#rewards'),
          network: get('#network'),
          account: get('#account'),
        };
      })()`);
      console.log('Mobile bottom nav coords:', mTabs);

      const mRest = { x: 195, y: 660 };
      await injectCursor(mRest.x, mRest.y);
      await moveCursor(mRest.x, mRest.y);
      const mSeq = [
        { f: 42, pt: mTabs.swap },
        { f: 108, pt: mTabs.rewards },
        { f: 174, pt: mTabs.network },
        { f: 240, pt: mTabs.account },
        { f: 306, pt: mTabs.overview },
      ];
      let mCur = { ...mRest };
      let mFrom = { ...mRest };
      await captureFramesToDir(mobWork, 360, async (f) => {
        for (const s of mSeq) {
          if (!s.pt) continue;
          if (f === s.f) mFrom = { ...mCur };
          if (f >= s.f && f <= s.f + 16) {
            const k = easeInOut((f - s.f) / 16);
            mCur = { x: lerp(mFrom.x, s.pt.x, k), y: lerp(mFrom.y, s.pt.y, k) };
            await moveCursor(mCur.x, mCur.y, false);
          } else if (f === s.f + 18) {
            await clickAt(s.pt.x, s.pt.y);
            mCur = { ...s.pt };
          } else if (f === s.f + 22) {
            await moveCursor(s.pt.x, s.pt.y, false);
          }
        }
        if (f === 334) mFrom = { ...mCur };
        if (f >= 334 && f <= 354) {
          const k = easeInOut((f - 334) / 20);
          mCur = { x: lerp(mFrom.x, mRest.x, k), y: lerp(mFrom.y, mRest.y, k) };
          await moveCursor(mCur.x, mCur.y, false);
        }
      });

      mkdirSync(OUT, { recursive: true });
      const encodeComp = (deskW, deskH, deskX, deskY, mobW, mobH, mobX, mobY, outW, outH, dest, crf) => {
        const fc =
          `color=c=0x080b0a:s=${outW}x${outH}:r=${FPS}[bg];` +
          `[0:v]scale=${deskW}:${deskH}:flags=lanczos,drawbox=x=0:y=0:w=iw:h=ih:color=0x1f2a26:t=1[desk];` +
          `[1:v]scale=${mobW}:${mobH}:flags=lanczos,drawbox=x=0:y=0:w=iw:h=ih:color=0x1f2a26:t=1[mob];` +
          `[bg][desk]overlay=${deskX}:${deskY}:shortest=1[tmp];` +
          `[tmp][mob]overlay=${mobX}:${mobY}:shortest=1,format=yuv420p[v]`;
        const r = spawnSync(
          'ffmpeg',
          [
            '-v', 'error', '-y',
            '-framerate', String(FPS), '-i', join(deskWork, 'f%05d.jpg'),
            '-framerate', String(FPS), '-i', join(mobWork, 'f%05d.jpg'),
            '-an',
            '-filter_complex', fc,
            '-map', '[v]',
            '-c:v', 'libx264',
            '-profile:v', 'high',
            '-crf', String(crf),
            '-preset', 'slow',
            '-movflags', '+faststart',
            dest,
          ],
          { stdio: 'inherit' },
        );
        if (r.status) throw new Error(`composite ffmpeg failed for ${dest}`);
      };

      const dOut = join(OUT, 'naro-mobile.mp4');
      let dCrf = 23;
      encodeComp(912, 570, 44, 165, 388, 840, 1004, 30, 1440, 900, dOut, dCrf);
      if (statSync(dOut).size > MAX_DESKTOP_BYTES) {
        dCrf += 2;
        encodeComp(912, 570, 44, 165, 388, 840, 1004, 30, 1440, 900, dOut, dCrf);
      }

      const mOut = join(OUT, 'naro-mobile-sm.mp4');
      let mCrf = dCrf + 2;
      encodeComp(608, 380, 29, 110, 258, 560, 669, 20, 960, 600, mOut, mCrf);
      if (statSync(mOut).size > MAX_MOBILE_BYTES) {
        mCrf += 2;
        encodeComp(608, 380, 29, 110, 258, 560, 669, 20, 960, 600, mOut, mCrf);
      }

      const posterJpg = join(deskWork, 'poster-comp.jpg');
      spawnSync(
        'ffmpeg',
        ['-v', 'error', '-y', '-ss', '2.0', '-i', dOut, '-frames:v', '1', '-q:v', '2', posterJpg],
        { stdio: 'inherit' },
      );
      const q = encodePosterFile(posterJpg, join(OUT, 'naro-mobile-poster.webp'));
      console.log(
        `naro-mobile: 360f composite -> ${(statSync(dOut).size / 1024).toFixed(0)}KB (crf ${dCrf}), -sm ${(statSync(mOut).size / 1024).toFixed(0)}KB (crf ${mCrf}), poster ${(statSync(join(OUT, 'naro-mobile-poster.webp')).size / 1024).toFixed(0)}KB (q ${q})`,
      );
    } finally {
      try { rmSync(deskWork, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
      try { rmSync(mobWork, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
    }
  }

  // ---- CLIP 3: Swap & Live Fee Quote (1440x900, 360 frames = 6.00s @ 60fps) ----
  if (want('swap')) {
    await openNaro('#swap', { w: 1440, h: 900, dpr: 1, mobile: false });
    const swapBtns = await evaluate(`(() => {
      const boxOf = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };
      const btns = [...document.querySelectorAll('main button, main [role="button"], main summary')];
      const pct50 = btns.find((b) => b.textContent.trim() === '50%');
      const details = btns.find((b) => /quote details/i.test(b.textContent || ''));
      const rev = btns.find((b) => /reverse|swap|switch/i.test((b.getAttribute('aria-label') || '') + ' ' + b.className))
        || btns.find((b) => /^[⇅↕↓↑]$/.test(b.textContent.trim()))
        || (() => {
             const pR = pct50?.getBoundingClientRect();
             const dR = details?.getBoundingClientRect();
             if (!pR || !dR) return null;
             return btns.find((b) => {
               const r = b.getBoundingClientRect();
               return r.top > pR.bottom && r.bottom < dR.top && r.width <= 64 && r.height <= 64;
             });
           })();
      return { pct50: boxOf(pct50), details: boxOf(details), rev: boxOf(rev) };
    })()`);
    console.log('Swap controls:', swapBtns);
    if (!swapBtns?.pct50 || !swapBtns?.rev) throw new Error('Could not locate Swap buttons');

    const rest = { x: 1080, y: 360 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 360f (6.00s): tap 50% (USDT->NARO quote) -> expand Quote details -> flip Reverse -> tap 50% (NARO->USDT sell fee!) -> flip back & close details
    let cur = { ...rest };
    let from = { ...rest };
    const steps = [
      { f: 16, pt: swapBtns.pct50, clickF: 34 },
      ...(swapBtns.details ? [{ f: 68, pt: swapBtns.details, clickF: 88 }] : []),
      { f: 132, pt: swapBtns.rev, clickF: 152 },
      { f: 174, pt: swapBtns.pct50, clickF: 192 },
      { f: 256, pt: swapBtns.rev, clickF: 276 },
      ...(swapBtns.details ? [{ f: 294, pt: swapBtns.details, clickF: 312 }] : []),
    ];

    await record60fps(
      'naro-swap',
      1440,
      900,
      360,
      23,
      async (f) => {
        for (const s of steps) {
          if (f === s.f) from = { ...cur };
          if (f >= s.f && f < s.clickF) {
            const k = easeInOut((f - s.f) / Math.max(1, s.clickF - s.f));
            cur = { x: lerp(from.x, s.pt.x, k), y: lerp(from.y, s.pt.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === s.clickF) {
            await clickAt(s.pt.x, s.pt.y);
            cur = { ...s.pt };
          } else if (f === s.clickF + 5) {
            await moveCursor(s.pt.x, s.pt.y, false);
          }
        }
        if (f === 326) from = { ...cur };
        if (f >= 326 && f <= 350) {
          const k = easeInOut((f - 326) / 24);
          cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
          await moveCursor(cur.x, cur.y, false);
        }
      },
      225,
    );
  }

  // ---- CLIP 4: Mining Pools & Holding Zone (1440x900, 360 frames = 6.00s @ 60fps) ----
  if (want('mining')) {
    await openNaro('#rewards', { w: 1440, h: 900, dpr: 1, mobile: false });
    const miningTabs = await evaluate(`(() => {
      const findTab = (re) => {
        const b = [...document.querySelectorAll('main button')].find((x) => re.test(x.textContent || ''));
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      };
      return {
        staticTab: findTab(/static/i),
        promoTab: findTab(/promo/i),
        rankTab: findTab(/rank/i),
      };
    })()`);
    console.log('Mining tabs:', miningTabs);
    if (!miningTabs?.promoTab || !miningTabs?.rankTab || !miningTabs?.staticTab) {
      throw new Error('Could not locate Mining sub-tabs');
    }

    const rest = { x: 1080, y: 260 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    // 360f (6.00s): 0..55 Static hold -> 55..160 Promo 30% -> 160..265 Rank 20% -> 265..360 Static 50%
    const mSeq = [
      { f: 42, pt: miningTabs.promoTab, clickF: 64 },
      { f: 148, pt: miningTabs.rankTab, clickF: 170 },
      { f: 254, pt: miningTabs.staticTab, clickF: 276 },
    ];
    let cur = { ...rest };
    let from = { ...rest };

    await record60fps(
      'naro-mining',
      1440,
      900,
      360,
      23,
      async (f) => {
        for (const s of mSeq) {
          if (f === s.f) from = { ...cur };
          if (f >= s.f && f < s.clickF) {
            const k = easeInOut((f - s.f) / (s.clickF - s.f));
            cur = { x: lerp(from.x, s.pt.x, k), y: lerp(from.y, s.pt.y, k) };
            await moveCursor(cur.x, cur.y, false);
          } else if (f === s.clickF) {
            await clickAt(s.pt.x, s.pt.y);
            cur = { ...s.pt };
          } else if (f === s.clickF + 5) {
            await moveCursor(s.pt.x, s.pt.y, false);
          }
        }
        if (f === 300) from = { ...cur };
        if (f >= 300 && f <= 332) {
          const k = easeInOut((f - 300) / 32);
          cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
          await moveCursor(cur.x, cur.y, false);
        }
      },
      10,
    );
  }

  // ---- CLIP 5: BNB Testnet Wallet Connection Flow (1440x900, 360 frames = 6.00s @ 60fps) ----
  if (want('wallet')) {
    await openNaro('?data=live&mockwallet=1#activate', { w: 1440, h: 900, dpr: 1, mobile: false });
    const headerBtn = await evaluate(`(() => {
      const b = [...document.querySelectorAll('header button, main button')].find((x) => /connect wallet/i.test(x.textContent || ''));
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })()`);
    console.log('Connect Wallet button:', headerBtn);
    if (!headerBtn) throw new Error('Connect Wallet button not found on #activate');

    const rest = { x: 980, y: 260 };
    await injectCursor(rest.x, rest.y);
    await moveCursor(rest.x, rest.y);

    let walletOption = null;
    let closeBtn = null;
    let cur = { ...rest };
    let from = { ...rest };

    // Timeline (360f = 6.00s @ 60fps):
    // 0..32 disconnected #activate -> 32..62 glide -> Connect Wallet -> 64 click (opens modal) ->
    // 102 probe MetaMask option -> 104..134 glide -> 138 click MetaMask (connects on BNB Testnet!) ->
    // 138..200 hold "Wallet connected · BNB Smart Chain Testnet" card -> 200 probe modal Close (X) ->
    // 202..226 glide -> 230 click Close -> 230..315 view unlocked #activate (✓ Connect wallet + 0x71C7...976F) ->
    // 315..348 glide -> rest
    await record60fps(
      'naro-wallet',
      1440,
      900,
      360,
      23,
      async (f) => {
        if (f === 32) from = { ...cur };
        if (f >= 32 && f < 62) {
          const k = easeInOut((f - 32) / 30);
          cur = { x: lerp(from.x, headerBtn.x, k), y: lerp(from.y, headerBtn.y, k) };
          await moveCursor(cur.x, cur.y, false);
        } else if (f === 64) {
          await clickAt(headerBtn.x, headerBtn.y);
          cur = { ...headerBtn };
        } else if (f === 69) {
          await moveCursor(headerBtn.x, headerBtn.y, false);
        } else if (f === 102) {
          walletOption = await evaluate(`(() => {
            const dlg = document.querySelector('#app-dialog');
            if (!dlg) return null;
            const b = [...dlg.querySelectorAll('button')].find((el) => /metamask|detected/i.test(el.textContent || '') && !/check again|close|forget/i.test(el.textContent || ''));
            if (!b) return null;
            const r = b.getBoundingClientRect();
            return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
          })()`);
          console.log('Detected wallet option in modal:', walletOption);
          from = { ...cur };
        } else if (walletOption && f >= 104 && f < 134) {
          const k = easeInOut((f - 104) / 30);
          cur = { x: lerp(from.x, walletOption.x, k), y: lerp(from.y, walletOption.y, k) };
          await moveCursor(cur.x, cur.y, false);
        } else if (walletOption && f === 138) {
          await clickAt(walletOption.x, walletOption.y);
          cur = { ...walletOption };
        } else if (walletOption && f === 143) {
          await moveCursor(walletOption.x, walletOption.y, false);
        } else if (f === 200) {
          closeBtn = await evaluate(`(() => {
            const dlg = document.querySelector('#app-dialog');
            const b = dlg?.querySelector('button[aria-label="Close"]');
            if (!b) return null;
            const r = b.getBoundingClientRect();
            return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
          })()`);
          from = { ...cur };
        } else if (closeBtn && f >= 202 && f < 226) {
          const k = easeInOut((f - 202) / 24);
          cur = { x: lerp(from.x, closeBtn.x, k), y: lerp(from.y, closeBtn.y, k) };
          await moveCursor(cur.x, cur.y, false);
        } else if (closeBtn && f === 230) {
          await clickAt(closeBtn.x, closeBtn.y);
          cur = { ...closeBtn };
        } else if (closeBtn && f === 235) {
          await moveCursor(closeBtn.x, closeBtn.y, false);
        } else if (f === 270) {
          from = { ...cur };
        } else if (f >= 270 && f <= 316) {
          const k = easeInOut((f - 270) / 46);
          cur = { x: lerp(from.x, rest.x, k), y: lerp(from.y, rest.y, k) };
          await moveCursor(cur.x, cur.y, false);
        }
      },
      115,
    );
  }
} finally {
  ws.close();
  chrome.kill();
  await sleep(400);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  } catch {
    /* Windows Chrome lock */
  }
}
