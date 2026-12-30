// The device's screen on the 2027 desk (docs/revamp-2027.md): the mark at rest, then one tab for each of the device's three
// keys: Works, Events and About. A work or an event is told in full on the glass. The archive's projects are on cartridges
// in the box on the desk (deskCarts.ts), and the process is on the paper sheet (deskPlan.ts). Unlike the live site's e-ink it
// is sharp and smooth: nothing is dithered, nothing flashes, and the lines of a new page rise in one after another. It draws
// what `show` is told; the address decides (desk.ts).
import './deskScreen.css';
import { D_PATH, STAR_PATH } from '../brand/logo';
import { archiveWorks, countries, events, isArchive, profile, selectedWorks, toolLogo, toolNames, works, type HighlightItem, type Project, type SpeakingEvent, type ToolId } from '../content/portfolio';
import { mountAseanlabsSvgs } from '../figures/aseanlabsSvgs';
import { mountStashcubePacks } from '../figures/stashcubePacks';
import { motion } from '../motion';
import { copyText } from '../ui/clipboard';
import { gameHtml, isGame, mountGame } from './deskGame';
import { mountKeep } from './deskKeep';

/** The device's three keys, in order, and the pages they open. */
export const TABS = ['works', 'events', 'about'] as const;
export type Tab = (typeof TABS)[number];
const TAB_NAMES: Record<Tab, string> = { works: 'Works', events: 'Events', about: 'About' };
/** What the screen shows: the mark, the game (at a lost address, or found), a tab, or the id of a work or an event. */
export type Shown = 'rest' | 'lost' | 'blocks' | Tab | (string & {});
export const isWork = (id: string) => works.some((p) => p.id === id);
export const isEvent = (id: string) => events.some((e) => e.id === id);
/** The key that stands for a page; none at rest or in the game. */
export const tabOf = (shown: Shown): Tab | null => (shown === 'rest' || isGame(shown) ? null : isEvent(shown) ? 'events' : isWork(shown) ? 'works' : (shown as Tab));

/** Each project's own logo, drawn in the screen's ink: file, and its size in a row (sized by eye to look equally big). */
export const LOGOS: Record<string, [file: string, w: number, h: number]> = {
  kairma: ['kairma.svg', 86, 23], hevium: ['hevium.svg', 92, 25], stashcube: ['stashcube.svg', 111, 20], naro: ['naro.webp', 75, 19],
  aseanlabs: ['aseanlabs.svg', 137, 15], eni: ['eni.svg', 71, 22], opencrew: ['opencrew.svg', 141, 19], paygo: ['paygo.svg', 91, 24],
  flowfi: ['flowfi.svg', 93, 24], fortuna: ['fortuna.svg', 79, 30], nikola: ['nikola.webp', 98, 22],
};
const FIGURES: Record<string, (host: HTMLElement) => { destroy(): void }> = { kairma: mountKeep };
const CANVASES: Record<string, (host: HTMLElement) => { destroy(): void }> = { 'aseanlabs-svgs': mountAseanlabsSvgs, 'stashcube-packs': mountStashcubePacks };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const logo = (p: Project, k = 1) => {
  const [file, w, h] = LOGOS[p.id];
  return `<i class="ds-logo" role="img" aria-label="${esc(p.title)}" style="--u:url(/media/logos/${file});width:${w * k}px;height:${h * k}px"></i>`;
};
const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${esc(text)} <span aria-hidden="true">↗</span></a>`;
const host = (url: string) => new URL(url).host.replace(/^www\./, '');

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const REST = `<div class="ds-rest"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${D_PATH}"/><path class="ds-star" d="${STAR_PATH}"/></svg><p>AI speeds up the work.<br>A human still steers it.</p></div>`;

const CARTRIDGE = '<svg viewBox="0 0 18 22" width="16" height="20" aria-hidden="true"><path d="M4 8V3l2-2h8v7M1 8h16v13H1zM4 11.5h10v5H4z"/></svg>';
/** The two tabs that are lists: their rows, and what the footer says about row i. */
const LISTS = {
  works: {
    rows: `${selectedWorks.map((p, i) => `<a class="ds-row" href="#works/${p.id}" style="--i:${i}">${logo(p, 1.2)}<small>${esc(p.category)}</small></a>`).join('')}<a class="ds-row ds-more" href="#archive" style="--i:5"><b>${CARTRIDGE}Archive</b><small>${archiveWorks.length} more</small></a>`,
    note: (i: number) => (i < selectedWorks.length ? `${i + 1} of ${selectedWorks.length}` : `${archiveWorks.length} more`),
  },
  events: {
    rows: events.map((e, i) => `<a class="ds-row" href="#events/${e.id}" aria-label="${esc(`${e.title}, ${e.place}, ${e.role}`)}" style="--i:${Math.min(i, 7)}"><b>${esc(e.place)}<span>${esc(e.title)}</span></b><small>${esc(e.role)}</small></a>`).join(''),
    note: (i: number) => `${i + 1} of ${events.length}`,
  },
};
const isList = (shown: Shown): shown is keyof typeof LISTS => shown in LISTS;

/** What a page is counted and turned with: the events, the selected five, or the archive's six. */
const groupOf = (id: string): { id: string; title: string }[] => (isEvent(id) ? events : isArchive(id) ? archiveWorks : selectedWorks);

/** The three parts every selected project has. The archive's projects are a single short page, so they have no strip. */
const parts = (p: Project) => (p.highlights?.length ? [['overview', 'Overview'], ['highlights', 'Highlights'], ...(p.look ? [['look', 'Visual system']] : [])] : []);

function facts(p: Project) {
  const rows: [string, string][] = [
    ['Type', esc(p.category)],
    ['Role', esc(p.roles.join(', '))],
    ['Team', p.team ? p.team.map((m) => (m.me ? `<b>${esc(m.role)}</b>` : esc(m.role))).join(', ') : 'Solo'],
    ['Tools', p.tools.map((t) => `<span class="ds-tool"><img src="${toolLogo(t)}" alt="" width="14" height="14">${toolNames[t as ToolId]}</span>`).join('')],
    ['Built with', esc(p.stack.join(', '))],
  ];
  if (p.chain) rows.push(['Network', esc(p.chain.name)]);
  if (p.original) rows.push(['Redesign of', link(p.original.link, host(p.original.link))]);
  return `<details class="ds-facts"><summary>Project details</summary><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></details>`;
}

const media = (h: HighlightItem) =>
  h.motion
    ? `<video data-src="${h.motion}-sm.mp4" poster="${h.motion}-poster.webp" muted loop playsinline preload="none" aria-label="${esc(h.title)}"></video>`
    : h.canvas
      ? `<div class="ds-canvas" data-canvas="${h.canvas}"></div>`
      : h.image
        ? `<img src="${h.image}" alt="${esc(h.title)}" loading="lazy">`
        : '';

function look(p: Project) {
  const swatches = (l: { name: string; hex: string }[]) =>
    `<ul class="ds-swatches">${l.map((c) => `<li><button type="button" data-hex="${c.hex}" aria-label="Copy ${esc(c.name)}, ${c.hex}"><i style="background:${c.hex}"></i><span>${esc(c.name)}</span><small>${c.hex}</small></button></li>`).join('')}</ul>`;
  const l = p.look!;
  return `<section data-part="look"><h3>Visual system</h3>${l.light ? `<h4>Dark theme</h4>${swatches(l.palette)}<h4>Light theme</h4>${swatches(l.light)}` : swatches(l.palette)}
    <h4>Type</h4><p class="ds-faces">${l.type.map(esc).join('<br>')}</p></section>`;
}

const pageHtml = (p: Project) => `<article class="ds-scroll ds-page" tabindex="-1" aria-label="${esc(p.title)}">
  <section data-part="overview">
    <h2>${logo(p, 1.9)}</h2>
    <p class="ds-link">${link(p.link, host(p.link))}<span class="ds-status" data-live="${p.status === 'Live'}">${esc(p.status)}</span></p>
    ${FIGURES[p.id] ? '<div class="ds-figure"></div>' : ''}
    ${facts(p)}
    <p class="ds-text">${esc(p.description)}</p>
  </section>
  ${p.highlights?.length ? `<section data-part="highlights"><h3>Highlights</h3>${p.highlights.map((h) => `<div class="ds-hl">${media(h)}<h4>${esc(h.title)}</h4><p class="ds-text">${esc(h.text)}</p></div>`).join('')}</section>` : ''}
  ${p.look ? look(p) : ''}</article>`;

/** Unlike the live site's, the photos are in full colour: this screen is sharp. The logos keep the tile each one needs. */
function eventHtml(e: SpeakingEvent) {
  const [first, ...more] = e.images;
  const photo = (src: string) => `<img class="ds-photo" src="${src}" alt="${esc(`${e.title}, ${e.place}`)}">`;
  const orgs = e.links?.map((l) => `<a href="${l.link}" target="_blank" rel="noopener" aria-label="${esc(l.title)} (opens in a new tab)"${l.tile ? ` data-tile="${l.tile}"` : ''}${l.mark ? ' data-mark' : ''}><img src="${l.logo}" alt=""></a>`).join('');
  return `<article class="ds-scroll ds-page ds-event" tabindex="-1" aria-label="${esc(e.title)}">
  <section>
    <h2>${esc(e.title)}</h2>
    <p class="ds-link">${esc(e.role)}<span>${esc(e.place)}, ${esc(countries[e.country])}</span></p>
    ${photo(first)}
    <p class="ds-text">${esc(e.description)}</p>
  </section>
  <section>${more.map(photo).join('')}<h3>Conclusion</h3><p class="ds-text">${esc(e.conclusion)}</p>
    ${orgs ? `<div class="ds-orgs" role="group" aria-label="${esc(e.linksLabel ?? 'Official sites')}">${orgs}</div>` : ''}</section></article>`;
}

const kit = (title: string, items: [icon: string, name: string][]) =>
  `<h4>${esc(title)}</h4><ul class="ds-kit">${items.map(([icon, name]) => `<li><img src="${icon}" alt="">${esc(name)}</li>`).join('')}</ul>`;
const aboutHtml = `<article class="ds-scroll ds-page ds-about" tabindex="-1" aria-label="About">
  <section><h2>Muhammad Hasnuddin</h2>${profile.bio.map((p) => `<p class="ds-text">${esc(p)}</p>`).join('')}</section>
  <section><h3>Tools and languages</h3>${profile.toolGroups.map((g) => kit(g.title, g.tools.map((t) => [toolLogo(t), toolNames[t]]))).join('')}${kit('Languages', profile.languages.map((l) => [l.flag, l.name]))}</section></article>`;

export function createDeskScreen() {
  const el = document.createElement('div');
  el.className = 'ds';
  let shown: Shown = 'rest';
  const sel = { works: 0, events: 0 }; // the row each list was left at
  let undo: (() => void)[] = [];
  let game: ReturnType<typeof mountGame>;
  const time = () => clock.format(new Date());

  /** The tabs stand right under the device's three keys. */
  const tabs = (now: Tab) => `<div class="ds-tabs">${TABS.map((id, i) => `<a href="#${id}" aria-label="0${i + 1} ${TAB_NAMES[id]}"${id === now ? ' aria-current="true"' : ''}>0${i + 1}</a>`).join('')}</div>`;
  const status = (name: string) => `<div class="ds-strip"><b>${name}</b><time></time></div>`;
  const progress = '<div class="ds-progress" aria-hidden="true"><i></i></div>'; // how far down the project you are
  const strip = (p: Project) => {
    const list = parts(p);
    return list.length ? `<div class="ds-strip ds-parts">${list.map(([id, name]) => `<button type="button" data-go="${id}">${name}</button>`).join('')}</div>` : status('Archive');
  };
  const foot = (back: string, mid: string, next: string) =>
    `<div class="ds-foot"><a href="${back}"><span aria-hidden="true">‹</span> Back</a><span>${mid}</span>${next}</div>`;

  const scroller = () => el.querySelector<HTMLElement>('.ds-scroll')!;
  const rows = () => [...el.querySelectorAll<HTMLElement>('.ds-row')];
  function select(i: number, follow = true) {
    if (!isList(shown)) return;
    const all = rows();
    const n = (sel[shown] = Math.max(0, Math.min(all.length - 1, i)));
    all.forEach((r, k) => r.classList.toggle('on', k === n));
    el.querySelector('.ds-foot span:nth-child(2)')!.textContent = LISTS[shown].note(n);
    el.querySelector<HTMLAnchorElement>('.ds-foot .ds-open')!.href = all[n].getAttribute('href')!;
    const [box, row] = [scroller(), all[n]];
    if (follow) box.scrollTop = Math.max(row.offsetTop + row.offsetHeight - box.clientHeight, Math.min(box.scrollTop, row.offsetTop));
  }

  function openPage(id: string) {
    const box = scroller();
    const figure = el.querySelector<HTMLElement>('.ds-figure');
    if (figure) undo.push(FIGURES[id](figure).destroy);
    for (const c of el.querySelectorAll<HTMLElement>('.ds-canvas')) undo.push(CANVASES[c.dataset.canvas!](c).destroy);
    // Videos load and play only while they are in view.
    const seen = new IntersectionObserver((list) => {
      for (const { target, isIntersecting } of list) {
        const v = target as HTMLVideoElement;
        if (!isIntersecting) v.pause();
        else {
          v.src ||= v.dataset.src!;
          v.controls = motion.reduced();
          if (!motion.reduced()) v.play().catch(() => {});
        }
      }
    }, { root: box, rootMargin: '80px 0px' });
    el.querySelectorAll('video').forEach((v) => seen.observe(v));
    undo.push(() => seen.disconnect());
    const sections = [...el.querySelectorAll<HTMLElement>('[data-part]')];
    const keys = [...el.querySelectorAll<HTMLElement>('[data-go]')];
    const bar = el.querySelector<HTMLElement>('.ds-progress i')!;
    const mark = () => {
      const room = box.scrollHeight - box.clientHeight;
      bar.style.transform = `scaleX(${room > 0 ? Math.min(1, box.scrollTop / room) : 1})`;
      const end = box.scrollTop + box.clientHeight >= box.scrollHeight - 4;
      const at = end ? sections.length - 1 : sections.filter((s) => s.offsetTop <= box.scrollTop + box.clientHeight * 0.35).length - 1;
      keys.forEach((k, i) => k.setAttribute('aria-current', String(i === Math.max(0, at))));
    };
    box.addEventListener('scroll', mark, { passive: true });
    mark();
    const facts = el.querySelector<HTMLDetailsElement>('.ds-facts'); // only a project has them
    facts?.addEventListener('toggle', () => {
      mark();
      const below = facts.offsetTop + facts.offsetHeight + 14 - box.clientHeight; // opened under the fold: bring it up into view
      if (facts.open && below > box.scrollTop) box.scrollTo({ top: Math.min(below, facts.offsetTop - 14), behavior: motion.reduced() ? 'auto' : 'smooth' });
    });
  }

  /** Draws a page. `hold` waits that long before its lines rise: the camera is still on its way. */
  function show(next: Shown, hold = 0) {
    if (next === shown && el.firstChild) return;
    undo.forEach((f) => f());
    undo = [];
    el.classList.toggle('wake', shown === 'rest');
    shown = next;
    el.style.setProperty('--hold', `${hold}ms`);
    if (next === 'rest') el.innerHTML = REST;
    else if (isGame(next)) {
      el.innerHTML = status('Lost blocks') + gameHtml(next) + foot('#', '', '<button type="button" class="ds-open">Play</button>');
      game = mountGame(el, next);
      undo.push(game.destroy);
    }
    else if (isList(next)) {
      el.innerHTML = tabs(next) + status(TAB_NAMES[next]) + `<nav class="ds-scroll ds-list" aria-label="${TAB_NAMES[next]}">${LISTS[next].rows}</nav>` + foot('#', '', '<a class="ds-open">Open <span aria-hidden="true">›</span></a>');
      select(sel[next]);
    } else if (next === 'about') el.innerHTML = tabs('about') + status(TAB_NAMES.about) + aboutHtml + foot('#', '', '<button type="button" class="ds-open" data-contact>Contact <span aria-hidden="true">›</span></button>');
    else {
      const [group, event] = [groupOf(next), events.find((e) => e.id === next)];
      const i = group.findIndex((p) => p.id === next);
      const after = group[(i + 1) % group.length];
      const [tab, filed] = [event ? 'events' : 'works', isArchive(next)] as const;
      sel[tab] = filed ? selectedWorks.length : i;
      const p = works.find((w) => w.id === next)!;
      el.innerHTML = progress + (event ? status('Events') + eventHtml(event) : strip(p) + pageHtml(p)) + foot(filed ? '#archive' : `#${tab}`, `${i + 1} of ${group.length}`, `<a class="ds-open" href="#${tab}/${after.id}" aria-label="Next: ${esc(after.title)}">Next <span aria-hidden="true">›</span></a>`);
      openPage(next);
    }
    tick();
  }
  const tick = () => el.querySelectorAll('time').forEach((t) => (t.textContent = time()));
  setInterval(tick, 5000);

  const rowOf = (e: Event) => rows().indexOf((e.target as Element).closest<HTMLElement>('.ds-row')!);
  el.addEventListener('pointermove', (e) => { const i = rowOf(e); if (i >= 0 && isList(shown) && i !== sel[shown] && e.pointerType === 'mouse') select(i, false); });
  el.addEventListener('focusin', (e) => { const i = rowOf(e); if (i >= 0 && isList(shown) && i !== sel[shown]) select(i); });
  el.addEventListener('click', async (e) => {
    const t = e.target as Element;
    const go = t.closest<HTMLElement>('[data-go]')?.dataset.go;
    if (go) scroller().scrollTo({ top: go === 'overview' ? 0 : el.querySelector<HTMLElement>(`[data-part=${go}]`)!.offsetTop - 14, behavior: motion.reduced() ? 'auto' : 'smooth' });
    const swatch = t.closest<HTMLElement>('[data-hex]');
    if (!swatch) return;
    const small = swatch.querySelector('small')!;
    small.textContent = (await copyText(swatch.dataset.hex!)) ? 'Copied' : 'Not copied';
    setTimeout(() => (small.textContent = swatch.dataset.hex!), 1400);
  });

  /** A key press while the screen is up. True if it was used. */
  function key(name: string, again = false): boolean {
    if (isGame(shown)) return game.key(name, again);
    const step = name === 'ArrowDown' ? 1 : name === 'ArrowUp' ? -1 : 0;
    const page = isWork(shown) || isEvent(shown);
    if (isList(shown) && step) select(sel[shown] + step);
    else if (isList(shown) && name === 'Enter' && !el.contains(document.activeElement)) el.querySelector<HTMLElement>('.ds-open')!.click();
    else if (step && shown !== 'rest') scroller().scrollBy({ top: step * 90, behavior: motion.reduced() ? 'auto' : 'smooth' });
    else if (page && (name === 'ArrowRight' || name === 'ArrowLeft')) {
      const group = groupOf(shown);
      location.hash = `${tabOf(shown)}/${group[(group.findIndex((p) => p.id === shown) + (name === 'ArrowRight' ? 1 : group.length - 1)) % group.length].id}`;
    } else return false;
    return true;
  }
  show('rest');
  return { el, show, key, shown: () => shown };
}
