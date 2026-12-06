// Design System Lab for the redesigned "How I work" FigJam process canvas.
// Tests DeanFi3 tokens, node card states, all 12 official brand logos, breakpoints,
// min/max canvas sizing, and pulsing path animation before touching live pages.
import '@fontsource/apfel-grotezk/400.css';
import '@fontsource/apfel-grotezk/700.css';
import '@fontsource-variable/geist';
import '@fontsource-variable/jetbrains-mono';
import '../styles/site.css';
import '../ui/workflowCanvas.css';
import { motion } from '../motion';
import { BRAND_LOGOS, WORKFLOW_NODES, mountWorkflowCanvas, renderNodeMarkup, type LogoId, type NodeId } from '../ui/workflowCanvas';

const style = document.createElement('style');
style.textContent = `
  .lab-page {
    max-width: 1400px;
    margin: 0 auto;
    padding: 40px var(--gutter) 84px;
    display: grid;
    gap: 44px;
    pointer-events: auto;
  }
  .lab-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 20px;
    padding-bottom: 24px;
    border-bottom: 1px solid var(--line);
  }
  .lab-head h1 {
    margin: 0;
    font: var(--display-weight) clamp(34px, 4.4vw, 56px)/0.98 var(--font-display);
    letter-spacing: var(--display-tracking);
  }
  .lab-tokens {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .lab-tok {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: #14151b;
    font: 500 11px/1 var(--font-mono);
    color: var(--muted);
  }
  .lab-tok i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid rgb(255 255 255 / 0.18);
  }
  .lab-sec {
    display: grid;
    gap: 18px;
  }
  .lab-sec-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .lab-sec-head h2 {
    margin: 0;
    font: var(--display-weight) clamp(24px, 2.4vw, 34px)/1.05 var(--font-display);
    letter-spacing: calc(var(--display-tracking) / 2);
  }
  .lab-sub {
    margin: 0;
    font: 400 14px/1.5 var(--font-ui);
    color: var(--muted);
  }
  .lab-states {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 18px;
    align-items: start;
  }
  .lab-card-box {
    display: grid;
    gap: 10px;
    padding: 16px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: #121319;
  }
  .lab-card-box .wfc-node {
    cursor: default;
  }
  .lab-state-lbl {
    font: 500 11px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .lab-logos {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
    gap: 10px;
  }
  .lab-logo-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: #171820;
  }
  .lab-logo-item span.name {
    font: 500 12px/1 var(--font-mono);
    color: var(--ink-light);
  }
  .lab-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 14px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: #14151b;
  }
  .lab-btn-grp {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .lab-btn {
    padding: 8px 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: #cfcac0;
    font: 500 12px/1 var(--font-mono);
    cursor: pointer;
    transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
  }
  .lab-btn:hover:not(:disabled) {
    border-color: var(--champagne);
    color: var(--champagne-light);
  }
  .lab-btn[aria-pressed='true'] {
    border-color: var(--champagne);
    background: rgb(228 207 159 / 0.14);
    color: var(--champagne-light);
  }
  .lab-btn:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .lab-mode-pill {
    padding: 6px 10px;
    border-radius: 999px;
    background: rgb(228 207 159 / 0.08);
    border: 1px solid rgb(228 207 159 / 0.28);
    font: 500 11px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--champagne);
  }
  .lab-frame {
    margin: 0 auto;
    width: 100%;
    max-width: 100%;
  }
`;
document.head.append(style);

const byId = (id: NodeId) => WORKFLOW_NODES.find((n) => n.id === id)!;
const logoOrder: LogoId[] = [
  'claude',
  'codex',
  'gemini',
  'figma',
  'photoshop',
  'mobbin',
  'pinterest',
  'gsap',
  'motion',
  'vercel',
  'github',
  'netlify',
  'cloudflare',
];

const root = document.getElementById('lab-root')!;
root.innerHTML = `
  <main class="lab-page">
    <header class="lab-head">
      <div>
        <h1>How I work — Process Canvas Lab</h1>
      </div>
      <div class="lab-tokens" aria-label="Active theme tokens">
        <span class="lab-tok"><i style="background:#0f1014"></i>--bg #0f1014</span>
        <span class="lab-tok"><i style="background:#e4cf9f"></i>--champagne #e4cf9f</span>
        <span class="lab-tok"><i style="background:#ece8df"></i>Apfel Grotezk · Geist · JetBrains Mono</span>
      </div>
    </header>

    <section class="lab-sec" aria-labelledby="lab-spec-h">
      <div class="lab-sec-head">
        <h2 id="lab-spec-h">Node States &amp; Official Brand Logos</h2>
        <p class="lab-sub">Kayoo-inspired dark node cards, champagne pulse states, and image-first platform marks.</p>
      </div>

      <div class="lab-states">
        <div class="lab-card-box">
          <span class="lab-state-lbl">Default</span>
          ${renderNodeMarkup(byId('brief'), { staticPreview: true, width: 220 })}
        </div>
        <div class="lab-card-box">
          <span class="lab-state-lbl">Active</span>
          ${renderNodeMarkup(byId('system'), { active: true, staticPreview: true, width: 220 })}
        </div>
        <div class="lab-card-box">
          <span class="lab-state-lbl">Expanded</span>
          ${renderNodeMarkup(byId('review'), { open: true, active: true, staticPreview: true, width: 240 })}
        </div>
        <div class="lab-card-box">
          <span class="lab-state-lbl">Sub-process</span>
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center">
            ${renderNodeMarkup(byId('context'), { staticPreview: true, width: 104 })}
            ${renderNodeMarkup(byId('assets'), { staticPreview: true, width: 104 })}
            ${renderNodeMarkup(byId('motion'), { staticPreview: true, width: 104 })}
          </div>
        </div>
      </div>

      <div class="lab-logos" aria-label="Official local brand logos">
        ${logoOrder
          .map((id) => {
            const b = BRAND_LOGOS[id];
            return `<div class="lab-logo-item">
              <span class="wfc-logo-tile${b.square ? ' is-square' : ''}${b.wordmark ? ' is-wordmark' : ''}"><img src="${b.src}" alt="${b.name}"></span>
              <span class="name">${b.name}</span>
            </div>`;
          })
          .join('')}
      </div>
    </section>

    <section class="lab-sec" aria-labelledby="lab-canvas-h">
      <div class="lab-sec-head">
        <h2 id="lab-canvas-h">Interactive Process Canvas</h2>
        <p class="lab-sub">Test breakpoints or click any node to expand.</p>
      </div>

      <div class="lab-toolbar">
        <div class="lab-btn-grp" role="group" aria-label="Width presets">
          <button type="button" class="lab-btn" data-w="auto" aria-pressed="true">Auto</button>
          <button type="button" class="lab-btn" data-w="1280" aria-pressed="false">Desktop 1280</button>
          <button type="button" class="lab-btn" data-w="880" aria-pressed="false">Medium 880</button>
          <button type="button" class="lab-btn" data-w="390" aria-pressed="false">Mobile 390</button>
          <button type="button" class="lab-btn" data-w="320" aria-pressed="false">Min 320</button>
        </div>
        <div class="lab-btn-grp">
          <button type="button" class="lab-btn" id="btn-pause" aria-pressed="false">Pause pulse</button>
          <button type="button" class="lab-btn" id="btn-expand" aria-pressed="false">Expand all</button>
          <button type="button" class="lab-btn" id="btn-reduced" aria-pressed="${motion.reduced()}">Reduced motion</button>
          <span class="lab-mode-pill" id="mode-pill">WIDE</span>
        </div>
      </div>

      <div class="lab-frame" id="wfc-frame"></div>
    </section>
  </main>
`;

const frame = document.getElementById('wfc-frame')!;
const modePill = document.getElementById('mode-pill')!;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnExpand = document.getElementById('btn-expand') as HTMLButtonElement;
const btnReduced = document.getElementById('btn-reduced') as HTMLButtonElement;

const handle = mountWorkflowCanvas(frame, {
  onStateChange: ({ paused, mode }) => {
    modePill.textContent = mode.toUpperCase();
    btnPause.setAttribute('aria-pressed', String(paused));
    btnPause.textContent = paused ? 'Play pulse' : 'Pause pulse';
  },
});

const widthButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-w]')];
for (const b of widthButtons) {
  b.addEventListener('click', () => {
    for (const x of widthButtons) x.setAttribute('aria-pressed', String(x === b));
    const v = b.dataset.w!;
    if (v === 'auto') {
      frame.style.width = '100%';
      handle.setForceWidth(null);
    } else {
      const px = Number(v);
      frame.style.width = `${px}px`;
      handle.setForceWidth(px);
    }
  });
}

btnPause.addEventListener('click', () => {
  handle.setPaused(!handle.isPaused());
});

let allOpen = false;
btnExpand.addEventListener('click', () => {
  allOpen = !allOpen;
  btnExpand.setAttribute('aria-pressed', String(allOpen));
  btnExpand.textContent = allOpen ? 'Collapse all' : 'Expand all';
  handle.setExpandAll(allOpen);
});

btnReduced.addEventListener('click', () => {
  const nextOff = !document.documentElement.classList.contains('motion-off');
  document.documentElement.classList.toggle('motion-off', nextOff);
  motion.set(!nextOff);
  btnReduced.setAttribute('aria-pressed', String(motion.reduced()));
});
