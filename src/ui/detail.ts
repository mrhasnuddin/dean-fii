// Detail page for a project, an event or About: a native <dialog> (focus trap, Esc, inert page for free) that opens
// full screen, to be read. The device behind it rests (main.ts pauses the 3D scene; site.css `html.detail-open`).
import './detail.css';
import { FLAG_SVG } from '../brand/logo';
import { sfx } from '../audio/sfx';
import { countries, events, isApp, profile, selectedWorks } from '../content/portfolio';
import { motion } from '../motion';
import { aboutSections, bindRail, copySwatch, esc, eventSections, hasRail, pageHtml, projectSections, statusBadge, type Sec } from './detailSections';
import { mountWorkflowSection, workflowBody } from './workflowSection';

export type DetailTarget = { kind: 'project'; id: string } | { kind: 'event'; id: string } | { kind: 'about' };

export interface Detail {
  open(target: DetailTarget): void;
  close(): void;
  isOpen(): boolean;
  onClose(cb: () => void): void;
  onNavigate(cb: (target: DetailTarget) => void): void;
  onInvite(cb: () => void): void;
}

/** Design flow: the keypad figure (a key per stage, a knob and a slider, drawn by src/figures/flow). The story says why; this only shows the shape. */
const flowSection = () => `<div class="dt-flow"><figure class="dt-fig"><div class="dt-fig-stage"></div></figure></div>`;

/** A project with a recorded walkthrough (public/media/motion/<id>.mp4 + -poster.webp) shows it in place of the thumbnails. */
function walkthrough(src: string, alt: string) {
  return `<div class="dt-media dt-motion">
    <video class="dt-main" data-src="${src}" poster="${src}-poster.webp" muted loop playsinline preload="none" aria-label="${esc(alt)}, a walkthrough of the site"></video>
    <button type="button" class="dt-pp" aria-label="Pause the walkthrough">Pause</button></div>`;
}

const CHEVRON = { prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7' };

/** Pictures: a carousel, one 16:10 picture at a time, swiped or stepped with the arrows; the dots and the count sit at the foot of the frame. */
function gallery(images: string[], alt: string, motionSrc?: string, variant: 'project' | 'event' = 'project') {
  if (motionSrc) return walkthrough(motionSrc, alt);
  const n = images.length;
  const cls = `dt-carousel${variant === 'event' ? ' is-event' : ''}`;
  const slides = images
    .map((src, i) => `<figure class="dt-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}"><img src="${src}" alt="${esc(alt)}, image ${i + 1} of ${n}" decoding="async"${i ? ' loading="lazy"' : ''}></figure>`)
    .join('');
  if (n < 2) return `<div class="${cls}" data-count="${n}"><div class="dt-track">${slides}</div></div>`;
  const nav = (dir: 'prev' | 'next') =>
    `<button type="button" class="dt-nav" data-dir="${dir}" aria-label="${dir === 'prev' ? 'Previous' : 'Next'} image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CHEVRON[dir]}"/></svg></button>`;
  const dots = images.map((_, i) => `<button type="button" class="dt-dot" data-i="${i}" aria-label="Show image ${i + 1}" aria-current="${i === 0}"></button>`).join('');
  return `<section class="${cls}" data-count="${n}" role="region" aria-roledescription="carousel" aria-label="${esc(alt)}, ${n} images">
    <div class="dt-track" tabindex="0" aria-label="Images: use the left and right arrow keys">${slides}</div>
    ${nav('prev')}${nav('next')}
    <div class="dt-pages"><span class="dt-dots">${dots}</span><span class="dt-count" aria-hidden="true">1 / ${n}</span></div>
    <p class="dt-sr" role="status">Image 1 of ${n}</p></section>`;
}

/** Wires one carousel: the arrows (which wrap round), the dots, the arrow keys, a peeking slide tap and a swipe all move the same scroll-snap track;
    the dots, the count and the spoken status follow wherever it comes to rest. */
function bindCarousel(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('.dt-track')!;
  const slides = [...root.querySelectorAll<HTMLElement>('.dt-slide')];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('.dt-dot')];
  const count = root.querySelector('.dt-count');
  const status = root.querySelector('.dt-sr');
  const n = dots.length;
  let at = 0;
  let frame = 0;
  const show = (k: number) => {
    at = k;
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === k)));
    if (count) count.textContent = `${k + 1} / ${n}`;
    if (status) status.textContent = `Image ${k + 1} of ${n}`;
  };
  const targetLeft = (k: number) => {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    if (max <= 1) return 0;
    const s = slides[k];
    if (!s || k === 0) return 0;
    if (k === n - 1) return max;
    return Math.min(max, Math.max(0, s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2));
  };
  const go = (k: number) => {
    const next = (k + n) % n;
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    if (max <= 1) {
      show(next);
      return;
    }
    track.scrollTo({ left: targetLeft(next), behavior: motion.reduced() ? 'auto' : 'smooth' });
  };
  track.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        let k = 0;
        let best = Infinity;
        for (let i = 0; i < n; i++) {
          const dist = Math.abs(targetLeft(i) - track.scrollLeft);
          if (dist < best) {
            best = dist;
            k = i;
          }
        }
        if (k !== at) show(k);
      });
    },
    { passive: true },
  );
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.dt-nav, .dt-dot');
    if (b) {
      go(b.dataset.dir ? at + (b.dataset.dir === 'next' ? 1 : -1) : Number(b.dataset.i));
      return;
    }
    const slide = (e.target as Element).closest<HTMLElement>('.dt-slide');
    if (slide) {
      const idx = slides.indexOf(slide);
      if (idx !== -1 && idx !== at) go(idx);
    }
  });
  track.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(at + (e.key === 'ArrowRight' ? 1 : -1));
  });
}

export function createDetail(): Detail {
  const dlg = document.createElement('dialog');
  dlg.className = 'detail';
  dlg.setAttribute('aria-labelledby', 'detail-title');
  // Lenis smooth scroll takes every wheel event on the page; the panel scrolls natively instead.
  dlg.setAttribute('data-lenis-prevent', '');
  document.body.append(dlg);
  // The page behind is covered but would still take a wheel that nothing in this one does (content shorter than the
  // screen): hold it, so closing returns to where it was opened.
  dlg.addEventListener(
    'wheel',
    (e) => {
      const s = dlg.querySelector<HTMLElement>('.dt-scroll');
      if (!s || s.scrollHeight <= s.clientHeight) e.preventDefault();
    },
    { passive: false },
  );
  let current: DetailTarget | null = null;
  let closeCb = () => {};
  let navCb: (t: DetailTarget) => void = () => {};
  let inviteCb = () => {};
  // The live figure of the panel showing, if any (and its step chips): torn down when the panel changes or closes.
  let stopLive = () => {};
  let stopMotion = () => {};
  let stopRail = () => {};
  let liveToken = 0;
  function stopFlow() {
    liveToken++;
    stopLive();
    stopLive = () => {};
  }
  /** The animated diagrams of a project's first chapters (the cube, the laptop): loaded on demand, each stops itself off screen. */
  function mountStories(token: number) {
    const live: { destroy(): void }[] = [];
    let off = false;
    dlg.querySelectorAll<HTMLElement>('[data-story]').forEach((host) => {
      const idea = host.dataset.story === 'idea';
      (async () => {
        const mount = idea ? (await import('../figures/story/idea')).mountIdea : (await import('../figures/story/problem')).mountProblem;
        if (off || token !== liveToken || !host.isConnected) return;
        live.push(mount(host));
      })().catch(() => host.closest('.dt-diagram')?.remove()); // no figure: the text still says it
    });
    return () => {
      off = true;
      live.forEach((h) => h.destroy());
    };
  }
  function startFlow(t: DetailTarget) {
    stopFlow();
    if (t.kind === 'about') {
      const section = dlg.querySelector<HTMLElement>('.dt-wf');
      if (section) stopLive = mountWorkflowSection(section);
      return;
    }
    if (t.kind !== 'project') return;
    const token = liveToken;
    const offStories = mountStories(token);
    const liveParts: { destroy(): void }[] = [];
    let offCanvases = false;
    let teardown = () => {};

    dlg.querySelectorAll<HTMLElement>('[data-canvas]').forEach((host) => {
      if (host.dataset.canvas === 'aseanlabs-svgs') {
        import('../figures/aseanlabsSvgs')
          .then((m) => {
            if (offCanvases || token !== liveToken || !host.isConnected) return;
            liveParts.push(m.mountAseanlabsSvgs(host));
          })
          .catch(() => {});
      } else if (host.dataset.canvas === 'stashcube-packs') {
        import('../figures/stashcubePacks')
          .then((m) => {
            if (offCanvases || token !== liveToken || !host.isConnected) return;
            liveParts.push(m.mountStashcubePacks(host));
          })
          .catch(() => {});
      }
    });

    const slab = dlg.querySelector<HTMLElement>('.dt-slab');
    const scroller = dlg.querySelector<HTMLElement>('.dt-scroll');
    let slabObserver: IntersectionObserver | null = null;
    if (slab) {
      if ('IntersectionObserver' in window && scroller) {
        slabObserver = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              slab.dataset.entered = 'true';
              slabObserver?.disconnect();
            }
          },
          { root: scroller, threshold: 0.15 },
        );
        slabObserver.observe(slab);
      } else {
        slab.dataset.entered = 'true';
      }
      let flashTimer = 0;
      const refreshBtn = slab.querySelector<HTMLButtonElement>('.dt-slab-refresh');
      refreshBtn?.addEventListener('click', () => {
        sfx.play('detent');
        clearTimeout(flashTimer);
        slab.dataset.flash = 'true';
        slab.dataset.entered = 'false';
        flashTimer = window.setTimeout(() => {
          slab.dataset.flash = 'false';
          slab.dataset.entered = 'true';
        }, 125);
      });
      slab.querySelector<HTMLAnchorElement>('.dt-slab-medallion')?.addEventListener('click', () => {
        sfx.play('press');
      });
    }

    stopLive = () => {
      offCanvases = true;
      slabObserver?.disconnect();
      liveParts.forEach((h) => h.destroy());
      offStories();
      teardown();
    };
    const stage = dlg.querySelector<HTMLElement>('.dt-fig-stage');
    const p = selectedWorks.find((x) => x.id === t.id);
    const flow = p?.flow;
    if (!stage || !flow) return;
    import('../figures/flow/live')
      .then((m) => m.mountKeypad(stage, null, flow))
      .then((h) => {
        if (token !== liveToken) return h.destroy();
        teardown = () => h.destroy();
      })
      .catch(() => stage.closest('.dt-fig')?.remove()); // no figure: the story still says it
  }

  function render(t: DetailTarget) {
    let head = '';
    let secs: Sec[] = [];
    let actions = '';
    let pager = '';
    if (t.kind === 'project') {
      const group = selectedWorks;
      const i = group.findIndex((p) => p.id === t.id);
      if (i < 0) return;
      const p = group[i];
      head = `<p class="dt-eyebrow">${p.flagship ? `<span class="dt-flag">${FLAG_SVG}Flagship</span> · ` : ''}${esc(p.category)} · ${isApp(t.id) ? 'Mobile app' : 'Project'} ${String(i + 1).padStart(2, '0')}/${String(group.length).padStart(2, '0')} ${statusBadge(p.status)}</p>
        <h2 id="detail-title">${esc(p.title)}</h2><p class="dt-roles">${p.roles.map(esc).join(' · ')}</p>`;
      secs = projectSections(p, gallery(p.images, p.title, p.motion), flowSection());
      actions = `<a class="dt-cta" href="${p.link}" target="_blank" rel="noopener noreferrer">Visit site <span aria-hidden="true">↗</span><span class="dt-sr"> (opens in a new tab)</span></a>`;
      pager = group.length > 1 ? pagerHtml(group, i, 'project') : '';
    } else if (t.kind === 'event') {
      const i = events.findIndex((e) => e.id === t.id);
      const e = events[i];
      head = `<p class="dt-eyebrow">${esc(e.place)} · <strong>${esc(countries[e.country])}</strong></p>
        <h2 id="detail-title">${esc(e.title)}</h2><p class="dt-roles">${esc(e.role)}</p>`;
      secs = eventSections(e, gallery(e.images, e.title, undefined, 'event'));
      actions = `<button type="button" class="dt-cta" data-invite>Invite Dean</button>`;
      pager = pagerHtml(events, i, 'event');
    } else {
      head = `<p class="dt-eyebrow">About</p><h2 id="detail-title">${profile.name}</h2><p class="dt-roles">${profile.roles.join(' · ')}</p>`;
      secs = aboutSections(profile, workflowBody());
      actions = `<button type="button" class="dt-cta" data-invite>Get in touch</button>`;
    }
    dlg.classList.toggle('has-rail', hasRail(secs)); // the frame is wider by the rail (detailPage.css)
    dlg.innerHTML = `<div class="dt-panel">
      <header class="dt-head"><button type="button" class="dt-close" aria-label="Close">‹ Back</button>${actions}</header>
      <div class="dt-scroll">${pageHtml(secs, head, pager)}</div></div>`;
  }

  function pagerHtml(list: readonly { id: string; title: string }[], i: number, kind: 'project' | 'event') {
    const n = list.length;
    const prev = list[(i - 1 + n) % n];
    const next = list[(i + 1) % n];
    // A short direction label, the title as a one-line sub-label (hidden on phones; the label keeps the full title).
    return `<nav class="dt-pager" aria-label="More">
      <button type="button" data-go="${prev.id}" data-kind="${kind}" aria-label="Previous: ${esc(prev.title)}"><span class="dt-dir"><span aria-hidden="true">‹</span> Previous</span><span class="dt-name">${esc(prev.title)}</span></button>
      <span>${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span>
      <button type="button" data-go="${next.id}" data-kind="${kind}" aria-label="Next: ${esc(next.title)}"><span class="dt-dir">Next <span aria-hidden="true">›</span></span><span class="dt-name">${esc(next.title)}</span></button></nav>`;
  }

  dlg.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (el === dlg) return dlg.close(); // backdrop
    if (el.closest('.dt-close')) return dlg.close();
    if (el.closest('[data-invite]')) {
      dlg.close();
      return inviteCb();
    }
    const sw = el.closest<HTMLElement>('.dt-sw');
    if (sw) return void copySwatch(sw);
    const go = el.closest<HTMLButtonElement>('[data-go]');
    if (go) navCb({ kind: go.dataset.kind as 'project' | 'event', id: go.dataset.go! });
  });
  // The walkthroughs and highlight clips play when visible in the scroll container unless motion is reduced or the
  // connection is saving data (the poster shows then, and nothing downloads until Play); each Pause/Play button works.
  // Phones get the smaller file (-sm).
  function startMotion() {
    stopMotion();
    const videos = [...dlg.querySelectorAll<HTMLVideoElement>('video.dt-main')];
    if (!videos.length) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const still = motion.reduced() || conn?.saveData === true || /^(slow-)?2g$/.test(conn?.effectiveType ?? '');
    const sm = matchMedia('(max-width: 760px)').matches;
    const scroller = dlg.querySelector<HTMLElement>('.dt-scroll');
    const pausedByUser = new WeakSet<HTMLVideoElement>();
    let observer: IntersectionObserver | null = null;

    if (!still && 'IntersectionObserver' in window && scroller) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const v = entry.target as HTMLVideoElement;
            if (entry.isIntersecting) {
              if (!pausedByUser.has(v)) v.play().catch(() => {});
            } else {
              v.pause();
            }
          }
        },
        { root: scroller, threshold: 0.15 },
      );
    }

    videos.forEach((v, idx) => {
      const b = v.parentElement?.querySelector<HTMLButtonElement>('.dt-pp');
      if (!b) return;
      v.src = `${v.dataset.src}${sm ? '-sm' : ''}.mp4`;
      v.preload = still ? 'none' : 'metadata';
      const sync = () => {
        b.textContent = v.paused ? 'Play' : 'Pause';
        b.setAttribute('aria-label', `${v.paused ? 'Play' : 'Pause'} the clip`);
      };
      v.addEventListener('play', sync);
      v.addEventListener('pause', sync);
      b.addEventListener('click', () => {
        if (v.paused) {
          pausedByUser.delete(v);
          void v.play();
        } else {
          pausedByUser.add(v);
          v.pause();
        }
      });
      if (observer) {
        observer.observe(v);
        if (idx === 0 && !still) v.play().catch(() => {});
      } else if (!still && idx === 0) {
        v.play().catch(() => {});
      }
      sync();
    });

    stopMotion = () => {
      observer?.disconnect();
      videos.forEach((v) => v.pause());
    };
  }
  dlg.addEventListener('close', () => {
    stopMotion();
    stopFlow();
    stopRail();
    current = null;
    closeCb();
  });

  return {
    open(t) {
      current = t;
      stopMotion();
      stopFlow();
      stopRail();
      render(t);
      dlg.querySelectorAll<HTMLElement>('.dt-carousel[role="region"]').forEach(bindCarousel);
      startMotion();
      startFlow(t);
      if (!dlg.open) dlg.showModal();
      dlg.querySelector<HTMLElement>('.dt-scroll')?.scrollTo(0, 0);
      stopRail = bindRail(dlg); // once it is showing: a closed dialog has no boxes to measure
      dlg.querySelector<HTMLElement>('.dt-close')?.focus();
    },
    close: () => dlg.open && dlg.close(),
    isOpen: () => current !== null,
    onClose: (cb) => (closeCb = cb),
    onNavigate: (cb) => (navCb = cb),
    onInvite: (cb) => (inviteCb = cb),
  };
}
