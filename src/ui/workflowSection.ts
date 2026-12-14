// About › How I work (docs/device-design.md §32): the interactive FigJam-style process canvas (src/ui/workflowCanvas.ts),
// used by the About panel (detail.ts) and the List view (listView.ts); container rules in detail.css (.wf-*).
import { profile, type WorkflowCopy } from '../content/portfolio';
import { mountWorkflowCanvas } from './workflowCanvas';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const wf: WorkflowCopy = profile.workflow;

/** Intro copy, the interactive workflow canvas host, and the closing line. `_level` is kept for signature compatibility. */
export function workflowBody(_level = 4) {
  return `<p class="wf-intro">${esc(wf.intro)}</p>
  <div class="wf-canvas-host"></div>
  <p class="wf-close"><span>${wf.closing.split(/(?<=\.) /).map((x, i, all) => `<span class="wf-l">${i === 0 ? '“' : ''}${esc(x)}${i === all.length - 1 ? '”' : ''}</span>`).join(' ')}</span></p>`;
}

/** Sizes the closing line to the width it has: one line if that gives a type size worth reading, else a line per sentence; the size is
    set so the line is exactly as wide as its box, and follows a resize and the display font arriving. */
function fitClose(p: HTMLElement): () => void {
  const text = p.firstElementChild as HTMLElement;
  let lastW = 0;
  let raf = 0;
  const fit = () => {
    const w = p.clientWidth;
    if (!w) return;
    text.style.fontSize = '100px';
    p.classList.remove('is-split');
    let size = (100 * w) / text.getBoundingClientRect().width;
    if (size < 30) {
      p.classList.add('is-split');
      size = (100 * w) / text.getBoundingClientRect().width;
    }
    text.style.fontSize = `${Math.floor(size * 10) / 10}px`;
  };
  const ro = new ResizeObserver(() => {
    const w = p.clientWidth;
    if (!w || w === lastW) return;
    lastW = w;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(fit);
  });
  ro.observe(p);
  void document.fonts?.ready.then(() => {
    lastW = p.clientWidth;
    fit();
  });
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}

/** Mounts the workflow process canvas and sizes the closing statement. */
export function mountWorkflowSection(section: HTMLElement): () => void {
  const host = section.querySelector<HTMLElement>('.wf-canvas-host');
  if (!host) return () => {};
  const close = section.querySelector<HTMLElement>('.wf-close');
  const unfit = close ? fitClose(close) : () => {};
  const canvas = mountWorkflowCanvas(host);

  return () => {
    unfit();
    canvas.destroy();
  };
}
