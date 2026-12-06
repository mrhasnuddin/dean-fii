// The sections of a detail page, and the rail that moves between them (docs/device-design.md §54).
// A page is a list of sections (Media, Overview, one chapter per story entry, Design flow …). Each is drawn as a chapter
// with a title, and each is a row on the rail: the device screen's e-ink list in its dark form, the row in view a solid
// bar. Scrolling lights the row; pressing a row scrolls. Under 1200 px the rail is a sticky strip of the same list. The first
// sentence of a paragraph is its lead, larger; the rest is detail, quieter, so a page can be scanned.
import './detailPage.css';
import { D_PATH, STAR_PATH } from '../brand/logo';
import { isApp, toolLogo, toolNames, type HighlightItem, type Project, type SpeakingEvent, type ToolId, type profile as Profile } from '../content/portfolio';
import { sfx } from '../audio/sfx';
import { motion } from '../motion';
import { copyText } from './clipboard';

export interface Sec {
  id: string;
  label: string;
  html: string;
  /** Draw the chapter header (number and title) above it: everything but the hero. */
  head?: boolean;
}

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const pad = (n: number) => String(n).padStart(2, '0');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const tool = (t: string) =>
  `<li class="dt-tool"><img src="${toolLogo(t)}" alt="" width="20" height="20"><span>${toolNames[t as ToolId] ?? t}</span></li>`;
const stackChip = (t: string) => `<li class="dt-tool dt-stack">${esc(t)}</li>`;
export const statusBadge = (status: string) => {
  const live = /^live$/i.test(status);
  return `<span class="dt-status" data-status="${live ? 'live' : 'shipped'}"><i aria-hidden="true"></i>${esc(status)}</span>`;
};
const newTab = '<span aria-hidden="true">↗</span><span class="dt-sr"> (opens in a new tab)</span>';

/** The first sentence, and the rest. */
export function splitLead(text: string): [string, string] {
  const m = text.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  return m ? [m[1], m[2]] : [text, ''];
}
const leadHtml = (text: string, extra = '') => {
  const [lead, rest] = splitLead(text);
  return `<p class="dt-lead">${esc(lead)}</p>${rest || extra ? `<p class="dt-detail">${esc(rest)}${extra ? ` ${esc(extra)}` : ''}</p>` : ''}`;
};

// ---- figures beside the text -----------------------------------------------------------------------------------------

/** One of the work's own pictures, numbered like a plate. */
const plate = (p: Project, k: number) =>
  `<figure class="dt-plate"><img src="${p.images[k % p.images.length]}" alt="${esc(p.title)}, screenshot ${(k % p.images.length) + 1}" loading="lazy" decoding="async"><figcaption>Fig ${pad(k + 1)} · ${esc(p.title)}</figcaption></figure>`;

/** Every project's story has the chapters of Kairma's page, in this order: The problem, The idea, Why this look, How it was built (a chapter
    a project has no text for is left out). The problem and the idea get an animated diagram in place of a screenshot: a Rubik's cube that
    ends on a question mark, and a laptop that lights up with a bulb on its screen (src/figures/story). detail.ts mounts them once the
    panel is open and tears them down when it closes. */
export type DiagramKind = 'problem' | 'idea';
export function diagramOf(label: string): DiagramKind | null {
  const l = label.replace(/^the\s+/i, '').toLowerCase();
  return l === 'problem' ? 'problem' : l === 'idea' ? 'idea' : null;
}
/** The figures' box shapes (W / H in cube.mjs and laptop.mjs, which fit their box to their content), so the slot is the right height before the figure loads. */
const DIAGRAM_SHAPE: Record<DiagramKind, string> = { problem: '520 / 443', idea: '520 / 405' };
const diagram = (kind: DiagramKind, p: Project, n: number) =>
  `<figure class="dt-plate dt-diagram"><div class="dt-diagram-stage" data-story="${kind}" style="aspect-ratio:${DIAGRAM_SHAPE[kind]}"></div><figcaption>Fig ${pad(n)} · ${esc(p.title)}</figcaption></figure>`;

/** The palette and typefaces the live site uses (measured, not described). Each colour is a button: hover shows "Copy", a press copies its hex
    (copySwatch); on touch the tag is always there. */
function lookFigure(p: Project) {
  const l = p.look!;
  const swatches = (list: { name: string; hex: string }[]) =>
    `<ul class="dt-swatches${list.length > 4 ? ' dense' : ''}">${list.map((c) => `<li><button type="button" class="dt-sw" data-hex="${c.hex}" aria-label="Copy ${esc(c.name)}, ${c.hex}"><i style="background:${c.hex}"><em class="dt-sw-tag" aria-hidden="true">Copy</em></i><b>${esc(c.name)}</b><code>${c.hex}</code></button></li>`).join('')}</ul>`;
  // A site with a light theme shows both, each under its own small label.
  const palette = l.light ? `<p class="dt-look-sub">Dark theme</p>${swatches(l.palette)}<p class="dt-look-sub">Light theme</p>${swatches(l.light)}` : swatches(l.palette);
  return `<div class="dt-look" role="group" aria-label="Palette and fonts of ${esc(p.title)}">
    <p class="dt-look-h">Palette</p>
    ${palette}
    <p class="dt-look-h">Font</p>
    <ul class="dt-faces">${l.type.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
    <p class="dt-sr" role="status"></p></div>`;
}

/** Copies a swatch's hex: the same copy and the same detent as the contact card's Copy, the tag saying Copied for a moment and a
    spoken line for a screen reader. Only one swatch shows its result at a time. */
let swatchTimer = 0;
export async function copySwatch(btn: HTMLElement) {
  const root = btn.closest<HTMLElement>('.dt-look');
  const hex = btn.dataset.hex;
  if (!root || !hex) return;
  const ok = await copyText(hex);
  sfx.play(ok ? 'detent' : 'toggle', ok ? {} : { rate: 0.8 });
  const status = root.querySelector<HTMLElement>('[role="status"]');
  const reset = () => {
    root.querySelectorAll<HTMLElement>('.dt-sw[data-state]').forEach((b) => {
      delete b.dataset.state;
      b.querySelector('.dt-sw-tag')!.textContent = 'Copy';
    });
    if (status) status.textContent = '';
  };
  reset();
  btn.dataset.state = ok ? 'done' : 'fail';
  btn.querySelector('.dt-sw-tag')!.textContent = ok ? 'Copied' : 'Failed';
  if (status) status.textContent = ok ? `${hex} copied` : 'Couldn’t copy the colour.';
  clearTimeout(swatchTimer);
  swatchTimer = window.setTimeout(reset, 1800);
}

/** What it was built with: the tools, then the stack. */
const builtFigure = (p: Project) =>
  `<div class="dt-look" role="group" aria-label="Tools and stack of ${esc(p.title)}">
    <p class="dt-look-h">Tools</p><ul class="dt-tools">${p.tools.map(tool).join('')}</ul>
    <p class="dt-look-h">Stack</p><ul class="dt-tools">${p.stack.map(stackChip).join('')}</ul></div>`;

// ---- the sections of each kind of page ---------------------------------------------------------------------------------

/** Role, team, category, network, tools, stack: the facts, for a glance. Team is Solo unless the project has one; Dean's own role in it is highlighted. */
function glance(p: Project) {
  const row = (k: string, v: string) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const member = (m: { role: string; me?: boolean }) => `<li class="dt-tool${m.me ? ' dt-me' : ''}">${esc(m.role)}${m.me ? '<span class="dt-sr"> (my role)</span>' : ''}</li>`;
  return `<dl class="dt-glance" aria-label="At a glance">
    ${row('Role', esc(p.roles.join(' · ')))}
    ${row('Team', `<ul class="dt-tools">${(p.team ?? [{ role: 'Solo' }]).map(member).join('')}</ul>`)}
    ${row('Category', `${esc(p.category)}${isApp(p.id) ? ' · Mobile app' : ''}`)}
    ${row('Status', statusBadge(p.status))}
    ${p.chain ? row('Network', `<ul class="dt-tools"><li class="dt-tool dt-stack"><img src="${p.chain.logo}" alt="" width="18" height="18"><span>${esc(p.chain.name)}</span></li></ul>`) : ''}
    ${p.tools.length ? row('Tools', `<ul class="dt-tools">${p.tools.map(tool).join('')}</ul>`) : ''}
    ${row('Stack', `<ul class="dt-tools">${p.stack.map(stackChip).join('')}</ul>`)}
    ${p.original ? row('Production app', `<a class="dt-orig" href="${p.original.link}" target="_blank" rel="noopener noreferrer">${esc(p.original.title)} ${newTab}</a>`) : ''}</dl>`;
}

export function projectSections(p: Project, media: string, flow: string): Sec[] {
  if (p.highlights?.length) {
    const secs: Sec[] = [
      { id: 'media', label: 'Preview', head: false, html: media },
      { id: 'overview', label: 'Overview', html: `<div class="dt-ov"><div>${leadHtml(p.description)}</div>${walletSlab(p)}</div>` },
      { id: 'highlights', label: 'Highlights', html: highlightsHtml(p) },
    ];
    if (p.look) secs.push({ id: 'system', label: 'Visual system', html: visualSystemHtml(p) });
    return secs;
  }
  const secs: Sec[] = [
    { id: 'media', label: 'Media', head: false, html: media },
    { id: 'overview', label: 'Overview', html: `<div class="dt-ov"><div>${leadHtml(p.description)}</div>${glance(p)}</div>` },
  ];
  let k = 1; // the next of the work's own pictures to hang beside a chapter
  for (const s of p.story ?? []) {
    const look = s.label === 'Why this look' && p.look;
    const built = /built/i.test(s.label);
    const kind = diagramOf(s.label);
    const fig = look ? lookFigure(p) : built ? builtFigure(p) : kind ? diagram(kind, p, kind === 'problem' ? 1 : 2) : plate(p, k++);
    secs.push({ id: slug(s.label), label: cap(s.label.replace(/^the\s+/i, '')), html: `<div class="dt-ch has-fig"><div>${leadHtml(s.text)}</div><div class="dt-ch-fig">${fig}</div></div>` });
  }
  secs.push({ id: 'flow', label: 'Design flow', html: flow });
  return secs;
}

/** Dual-Surface Wallet Slab (Concept C): anodized dark bezel framing an inset e-ink spec screen, with a refresh button and brass D-star medallion. */
function walletSlab(p: Project) {
  const live = /^live$/i.test(p.status);
  const team = (p.team ?? [{ role: 'Solo build' }]).map((m) => `${m.role}${m.me ? ' (me)' : ''}`).join(' · ');
  const rows: [string, string][] = [
    ['Role', esc(p.roles.join(' · '))],
    ['Team', esc(team)],
    ['Category', `${esc(p.category)}${isApp(p.id) ? ' · Mobile app' : ''}`],
  ];
  if (p.chain) rows.push(['Network', esc(p.chain.name)]);
  if (p.tools.length) {
    rows.push([
      'Tools',
      `<ul class="dt-slab-chips">${p.tools
        .map((t) => `<li class="dt-slab-chip"><img src="${toolLogo(t)}" alt="" width="14" height="14"><span>${esc(toolNames[t as ToolId] ?? t)}</span></li>`)
        .join('')}</ul>`,
    ]);
  }
  rows.push(['Stack', `<ul class="dt-slab-chips">${p.stack.map((s) => `<li class="dt-slab-chip">${esc(s)}</li>`).join('')}</ul>`]);
  if (p.original) {
    rows.push([
      'Live app',
      `<a class="dt-slab-link" href="${p.original.link}" target="_blank" rel="noopener noreferrer">${esc(p.original.title)} ${newTab}</a>`,
    ]);
  }

  return `<aside class="dt-slab" data-entered="false" data-flash="false" aria-label="Project specification">
    <div class="dt-slab-top" aria-hidden="true">
      <span class="dt-slab-grip"><i></i><i></i><i></i></span>
      <span class="dt-slab-model">DEANFI · ${pad(p.rank)}</span>
    </div>
    <div class="dt-slab-screen">
      <div class="dt-slab-sb">
        <span class="dt-slab-state"><i class="dt-slab-bat" aria-hidden="true"></i>${esc(p.status.toUpperCase())}</span>
      </div>
      <dl class="dt-slab-dl">
        ${rows.map(([k, v], i) => `<div class="dt-slab-row" style="--i:${i}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
      </dl>
    </div>
    <div class="dt-slab-chin">
      <button type="button" class="dt-slab-refresh" aria-label="Refresh e-ink readout" title="Refresh readout">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-4.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.5 4.5M20 20v-4.5h-4.5"/></svg>
      </button>
      <div class="dt-slab-brand">
        <span class="dt-slab-led${live ? ' is-live' : ''}" aria-hidden="true"></span>
        <span>DEAN STUDIO</span>
      </div>
      <a class="dt-slab-medallion" href="${p.link}" target="_blank" rel="noopener noreferrer" aria-label="Visit ${esc(p.title)} (opens in a new tab)">
        <svg viewBox="0 0 100 100" aria-hidden="true"><path d="${D_PATH}"/><path d="${STAR_PATH}"/></svg>
      </a>
    </div>
  </aside>`;
}

function highlightMedia(h: HighlightItem) {
  if (h.canvas) return `<div class="dt-hl-canvas" data-canvas="${esc(h.canvas)}"></div>`;
  if (h.motion) {
    return `<div class="dt-media dt-motion dt-hl-media">
      <video class="dt-main" data-src="${h.motion}" poster="${h.motion}-poster.webp" muted loop playsinline preload="none" aria-label="${esc(h.title)}"></video>
      <button type="button" class="dt-pp" aria-label="Pause ${esc(h.title)}">Pause</button>
    </div>`;
  }
  if (h.image) return `<figure class="dt-plate"><img src="${h.image}" alt="${esc(h.title)}" loading="lazy" decoding="async"></figure>`;
  return '';
}

function highlightsHtml(p: Project) {
  return `<div class="dt-hls">${(p.highlights ?? [])
    .map(
      (h) => `<article class="dt-hl">
        <header class="dt-hl-head">
          <h4 class="dt-hl-t">${esc(h.title)}</h4>
          <p class="dt-hl-copy">${esc(h.text)}</p>
        </header>
        ${highlightMedia(h)}
      </article>`,
    )
    .join('')}</div>`;
}

function visualSystemHtml(p: Project) {
  const l = p.look!;
  const swatches = (list: { name: string; hex: string }[]) =>
    `<ul class="dt-swatches${list.length > 4 ? ' dense' : ''}">${list
      .map(
        (c) =>
          `<li><button type="button" class="dt-sw" data-hex="${c.hex}" aria-label="Copy ${esc(c.name)}, ${c.hex}"><i style="background:${c.hex}"><em class="dt-sw-tag" aria-hidden="true">Copy</em></i><b>${esc(c.name)}</b><code>${c.hex}</code></button></li>`,
      )
      .join('')}</ul>`;
  const palette = l.light ? `<p class="dt-look-sub">Dark theme</p>${swatches(l.palette)}<p class="dt-look-sub">Light theme</p>${swatches(l.light)}` : swatches(l.palette);

  const defaultRoles = ['Display', 'Body & UI', 'Mono & Index'] as const;
  const defaultKinds = ['display', 'body', 'mono'] as const;
  const defaultSamples = [
    `${p.title} · Designed & shipped end to end.`,
    p.description.split(/(?<=[.!?])\s+/)[0] ?? p.title,
    `01 OVERVIEW · 02 HIGHLIGHTS · 03 VISUAL SYSTEM`,
  ];
  const specimenRows = l.specimens?.length
    ? l.specimens.map((s, i) => ({
        role: s.role,
        font: s.font,
        sample: s.sample,
        kind: s.kind ?? defaultKinds[Math.min(i, 2)],
      }))
    : l.type.map((f, i) => ({
        role: defaultRoles[i] ?? 'Accent',
        font: f,
        sample: defaultSamples[i] ?? f,
        kind: defaultKinds[Math.min(i, 2)],
      }));

  const specimen = specimenRows
    .map(
      (s, i) => `<li class="dt-spec-row is-${s.kind}">
        <div class="dt-spec-meta"><span>${pad(i + 1)} · ${esc(s.role)}</span><b>${esc(s.font)}</b></div>
        <p class="dt-spec-sample" style="--spec-font:'${esc(s.font)}'">${esc(s.sample)}</p>
      </li>`,
    )
    .join('');

  return `<div class="dt-sys">
    <div class="dt-look" role="group" aria-label="Palette of ${esc(p.title)}">
      <p class="dt-look-h">Palette</p>
      ${palette}
      <p class="dt-sr" role="status"></p>
    </div>
    <div class="dt-look dt-specimen" role="group" aria-label="Type scale of ${esc(p.title)}">
      <p class="dt-look-h">Type scale</p>
      <ul class="dt-spec-list">${specimen}</ul>
    </div>
  </div>`;
}

export function eventSections(e: SpeakingEvent, media: string): Sec[] {
  // Each organisation is only its official logo on a tile, linking to its official site (a text link where there is no logo). The tile is light
  // unless the logo needs a dark or white one; the group has no visible label, only a name for a screen reader.
  const links = e.links
    ? `<div class="dt-orgs" role="group" aria-label="${esc(e.linksLabel ?? 'Official sites')}">${e.links
        .map((l) =>
          l.logo
            ? `<a class="dt-org"${l.tile ? ` data-tile="${l.tile}"` : ''}${l.mark ? ' data-mark' : ''} href="${l.link}" target="_blank" rel="noopener noreferrer"><img src="${l.logo}" alt="${esc(l.title)}" width="168" height="30" loading="lazy" decoding="async"><span class="dt-org-go" aria-hidden="true">↗</span><span class="dt-sr"> official site (opens in a new tab)</span></a>`
            : `<a class="dt-orig" href="${l.link}" target="_blank" rel="noopener noreferrer">${esc(l.title)} ${newTab}</a>`,
        )
        .join('')}</div>`
    : '';
  // The conclusion closes the overview, in the same section, so the page stays at two sections (no rail).
  const concl = `<div class="dt-concl"><p class="dt-look-h">Conclusion</p><p class="dt-detail">${esc(e.conclusion)}</p></div>`;
  return [
    { id: 'media', label: 'Media', head: false, html: media },
    { id: 'overview', label: 'Overview', html: `<div class="dt-ov${links ? '' : ' solo'}"><div>${leadHtml(e.description)}</div>${links}</div>${concl}` },
  ];
}

export function aboutSections(p: typeof Profile, workflow: string): Sec[] {
  const [first, ...more] = p.bio;
  return [
    {
      id: 'about',
      label: 'About',
      head: false,
      html: `<div class="dt-abt"><div class="dt-media"><img class="dt-main dt-portrait" src="${p.portrait.color}" alt="Dean speaking on stage with a microphone"></div><div>${leadHtml(first, more.join(' '))}</div></div>`,
    },
    { id: 'how', label: 'How I work', html: `<div class="dt-flow dt-wf">${workflow}</div>` },
    {
      // Tools and Languages are short, so they sit side by side with a rule between them (stacked on a narrow page).
      id: 'tools',
      label: 'Tools & languages',
      html: `<div class="dt-duo">
        <div class="dt-duo-a">${p.toolGroups.map((g) => `<div class="dt-grp"><p class="dt-look-h">${esc(g.title)}</p><ul class="dt-tools">${g.tools.map(tool).join('')}</ul></div>`).join('')}</div>
        <span class="dt-duo-rule" aria-hidden="true"></span>
        <div class="dt-duo-b"><div class="dt-grp"><p class="dt-look-h">Languages</p><ul class="dt-tools">${p.languages.map((l) => `<li class="dt-tool"><img src="${l.flag}" alt="" width="20" height="14"><span>${l.name}</span></li>`).join('')}</ul></div></div></div>`,
    },
  ];
}

// ---- the page, and the rail ------------------------------------------------------------------------------------------

/** The rail needs something to move between. */
export const hasRail = (secs: Sec[]) => secs.length >= 3;

function railHtml(secs: Sec[]) {
  return `<nav class="dt-rail" aria-label="On this page">
    <p class="dt-rail-t" aria-hidden="true">Contents</p>
    <ol class="dt-keys">${secs
      .map(
        (s, i) =>
          `<li><button type="button" class="dt-key" data-to="${s.id}"${i === 0 ? ' aria-current="location"' : ''}><span class="dt-key-n" aria-hidden="true">${pad(i + 1)}</span><span class="dt-key-l">${esc(s.label)}</span></button></li>`,
      )
      .join('')}</ol></nav>`;
}

/** The scroll area's content: the rail (when there is something to move between), then the head, the sections and the pager.
    A section's heading has no number: the rail's keys carry them. */
export function pageHtml(secs: Sec[], head: string, pager: string) {
  const body = secs
    .map(
      (s) =>
        `<div class="dt-sec" id="dt-s-${s.id}" data-label="${esc(s.label)}" tabindex="-1">${s.head === false ? '' : `<header class="dt-ch-h"><h3 class="dt-ch-t">${esc(s.label)}</h3></header>`}${s.html}</div>`,
    )
    .join('');
  return `<div class="dt-page">${hasRail(secs) ? railHtml(secs) : ''}<div class="dt-main-col">${head}${body}${pager}</div></div>`;
}

/** Wires the rail: scrolling lights the key of the section in view, a key press scrolls to its section. Returns a teardown. */
export function bindRail(dlg: HTMLElement): () => void {
  const scroller = dlg.querySelector<HTMLElement>('.dt-scroll');
  const rail = dlg.querySelector<HTMLElement>('.dt-rail');
  if (!scroller || !rail) return () => {};
  const secs = [...dlg.querySelectorAll<HTMLElement>('.dt-sec')];
  const list = rail.querySelector<HTMLElement>('.dt-keys')!;
  const keys = [...rail.querySelectorAll<HTMLButtonElement>('.dt-key')];
  let at = -1;
  let frame = 0;
  const set = (k: number) => {
    if (k === at) return;
    at = k;
    keys.forEach((b, i) => (i === k ? b.setAttribute('aria-current', 'location') : b.removeAttribute('aria-current')));
    // As a strip the keys scroll sideways: keep the lit one in view.
    if (list.scrollWidth > list.clientWidth + 1) {
      const b = keys[k];
      list.scrollTo({ left: b.offsetLeft - (list.clientWidth - b.offsetWidth) / 2, behavior: motion.reduced() ? 'auto' : 'smooth' });
    }
  };
  /** The section in view is the last one whose top has passed a line a third of the way down the page. */
  const measure = () => {
    const box = scroller.getBoundingClientRect();
    const line = box.top + scroller.clientHeight * 0.33;
    let k = 0;
    secs.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) k = i;
    });
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) k = secs.length - 1;
    set(k);
  };
  const onScroll = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  rail.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.dt-key');
    const s = b && dlg.querySelector<HTMLElement>(`#dt-s-${b.dataset.to}`);
    if (!b || !s) return;
    sfx.play('press', { rate: 1.15, volume: 0.6 });
    s.scrollIntoView({ behavior: motion.reduced() ? 'auto' : 'smooth', block: 'start' });
    s.focus({ preventScroll: true });
  });
  measure();
  return () => {
    cancelAnimationFrame(frame);
    scroller.removeEventListener('scroll', onScroll);
  };
}
