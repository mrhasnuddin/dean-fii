// Lost blocks: what the device shows at an address that doesn't exist (#404, see route() in desk.ts), and an easter egg behind
// its gold knob (#blocks). "404" or "DEAN" stands there in blocks. Those are 30 and 40, just three and four rows of the well, so
// on Play they fall, fill them and clear: that is all the explaining it does. Moves are steps, not glides, as on a paper screen. No sounds: nothing on the screens has any.
import { motion } from '../motion';

const [COLS, ROWS, C] = [10, 18, 21]; // C: a block, in the screen's CSS px
const [LEFT, TOP, W, H, SHARP] = [18, 12, 360, 402, 3];
const KEY = 'dean-lost-blocks';
type Grid = number[][];
/** The seven pieces, each in the square it turns in. A block's number is also its pattern. */
const SHAPES = ['..../####/..../....', '##/##', '.#./###/...', '.##/##./...', '##./.##/...', '#../###/...', '..#/###/...']
  .map((s, i): Grid => s.split('/').map((r) => [...r].map((c) => (c === '#' ? i + 1 : 0))));
const turned = (g: Grid): Grid => g.map((_, y) => g.map((_, x) => g[g.length - 1 - x][y]));
/** What stands there, from its lowest blocks up, and the place in the bottom rows each one falls to. */
const sign = (rows: string[]) => rows
  .flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [{ x, y }] : [])))
  .sort((a, b) => b.y - a.y || a.x - b.x)
  .map((from, i) => ({ from: [(W - rows[0].length * C) / 2 + from.x * C, 74 + from.y * C], to: [i % COLS, ROWS - 1 - Math.floor(i / COLS)] }));
const SIGNS = {
  lost: { word: '404', says: 'Nothing at this address.', blocks: sign(['#.#.###.#.#', '#.#.#.#.#.#', '###.#.#.###', '..#.#.#...#', '..#.###...#']) },
  blocks: { word: 'DEAN', says: 'You found it.', blocks: sign(['##..###..#..##.', '#.#.#...#.#.#.#', '#.#.##..###.#.#', '#.#.#...#.#.#.#', '##..###.#.#.#.#']) },
};
export type Sign = keyof typeof SIGNS;
export const isGame = (shown: string): shown is Sign => shown in SIGNS;
console.assert(Object.values(SIGNS).every(({ blocks }) => blocks.length % COLS === 0), 'a sign no longer fills whole rows');
console.assert(SHAPES.every((s) => String(turned(turned(turned(turned(s))))) === String(s)), 'four turns should bring a piece round');

export const gameHtml = (as: Sign) => `<section class="ds-game" tabindex="-1" aria-label="Lost blocks, a game of falling blocks">
  <canvas width="${W * SHARP}" height="${H * SHARP}" role="img" aria-label="${SIGNS[as].word}"></canvas>
  <div class="ds-lost" aria-live="polite"><h2>${SIGNS[as].says}</h2><p>${matchMedia('(pointer: coarse)').matches ? 'Swipe to move, tap to turn,<br>flick down to drop.' : 'Arrow keys to move and turn,<br>space to drop.'}</p></div>
  <p class="ds-score" hidden><span>Score</span><b>0</b></p></section>`;

/** `el` is the whole screen: the game, and the footer whose button (and so the device's coin) starts it and turns a piece. */
export function mountGame(el: HTMLElement, as: Sign) {
  const SIGN = SIGNS[as].blocks;
  const box = el.querySelector<HTMLElement>('.ds-game')!;
  const c = box.querySelector('canvas')!.getContext('2d')!;
  const [lost, said, hint] = [box.querySelector<HTMLElement>('.ds-lost')!, box.querySelector('h2')!, box.querySelector('.ds-lost p')!];
  const [tally, points] = [box.querySelector<HTMLElement>('.ds-score')!, box.querySelector('.ds-score b')!];
  const button = el.querySelector<HTMLElement>('.ds-foot .ds-open')!;
  const record = el.querySelector<HTMLElement>('.ds-foot span:nth-child(2)')!;
  const css = getComputedStyle(box);
  const [ink, paper] = [css.getPropertyValue('--ink'), css.getPropertyValue('--paper')];
  c.scale(SHARP, SHARP);

  let phase: 'sign' | 'fall' | 'play' | 'clear' | 'over' = 'sign';
  let since = 0; // ms in this phase
  let well: Grid = [];
  let bag: number[] = [];
  let piece = { g: SHAPES[0], x: 0, y: 0 };
  let next = 0;
  let [score, lines, wait, rest, nudges] = [0, 0, 0, 0, 0]; // wait: ms since it last fell a row; rest: ms it has been lying
  let best = 0;
  try { best = Number(localStorage.getItem(KEY)) || 0; } catch { /* private mode: none kept */ }
  const num = (n: number) => n.toLocaleString('en-GB');
  const showBest = () => { record.textContent = best ? `Best ${num(best)}` : ''; };

  const draw1 = (kind: number, x: number, y: number, k = 1) => {
    const s = (C - 2) * k;
    c.save();
    c.translate(x + C / 2, y + C / 2);
    c.scale(s / 19, s / 19); // drawn as 19 across
    const tile = (r: number, round: number) => { c.beginPath(); c.roundRect(-r, -r, 2 * r, 2 * r, round); };
    c.lineWidth = 1.6;
    if (kind === 1 || kind === 3) { // solid; the second with the logo's star cut out
      tile(9.5, 3);
      c.fill();
      if (kind === 3) {
        c.fillStyle = paper;
        c.beginPath();
        c.moveTo(0, -6);
        for (const [a, b] of [[6, 0], [0, 6], [-6, 0], [0, -6]]) c.quadraticCurveTo(0, 0, a, b);
        c.fill();
      }
    } else {
      tile(8.7, 2.6);
      c.stroke();
      if (kind === 2) { tile(4.6, 1.4); c.fill(); }
      else if (kind === 6) { tile(4.4, 1.4); c.stroke(); }
      else {
        c.clip();
        c.beginPath();
        for (let i = -16; i <= 16; i += 4.6) {
          if (kind === 7) { c.moveTo(-9, i); c.lineTo(9, i); }
          else { const d = kind === 4 ? 9 : -9; c.moveTo(i - d, 9); c.lineTo(i + d, -9); }
        }
        c.stroke();
      }
    }
    c.restore();
  };
  const cells = (g: Grid, f: (kind: number, x: number, y: number) => void) => g.forEach((row, y) => row.forEach((kind, x) => kind && f(kind, x, y)));
  const fits = (g: Grid, px: number, py: number) => {
    let ok = true;
    cells(g, (_, x, y) => { if (px + x < 0 || px + x >= COLS || py + y >= ROWS || well[py + y]?.[px + x]) ok = false; });
    return ok;
  };
  const fallen = () => { let y = piece.y; while (fits(piece.g, piece.x, y + 1)) y++; return y; };
  const full = () => well.flatMap((row, y) => (row.every(Boolean) ? [y] : []));

  const CLEAR = motion.reduced() ? 0 : 240;
  const [FALL, APART] = motion.reduced() ? [0, 0] : [460, 16]; // each block of the sign, and how long after the one before
  function draw() {
    c.clearRect(0, 0, W, H);
    c.fillStyle = c.strokeStyle = ink;
    if (phase === 'sign') return SIGN.forEach(({ from: [x, y] }) => draw1(1, x, y));
    c.globalAlpha = phase === 'fall' ? Math.min(1, since / 300) : 1;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(LEFT - 2, TOP - 2, COLS * C + 4, ROWS * C + 4, 5);
    c.stroke();
    c.globalAlpha *= 0.22;
    for (let y = 1; y < ROWS; y++) for (let x = 1; x < COLS; x++) c.fillRect(LEFT + x * C - 0.7, TOP + y * C - 0.7, 1.4, 1.4);
    c.globalAlpha = 1;
    if (phase === 'fall') {
      return SIGN.forEach(({ from, to }, i) => {
        const k = FALL ? Math.max(0, Math.min(1, (since - i * APART) / FALL)) : 1;
        draw1(1, from[0] + (LEFT + to[0] * C - from[0]) * k * (2 - k), from[1] + (TOP + to[1] * C - from[1]) * k * k); // thrown a little, and pulled down
      });
    }
    const going = phase === 'clear' ? full() : [];
    cells(well, (kind, x, y) => draw1(kind, LEFT + x * C, TOP + y * C, going.includes(y) ? Math.max(0, 1 - since / CLEAR) : 1));
    if (phase === 'clear') return;
    const down = fallen();
    c.save();
    c.setLineDash([2, 2.4]);
    c.lineWidth = 1;
    if (phase === 'play') cells(piece.g, (_, x, y) => { if (down + y >= 0) c.strokeRect(LEFT + (piece.x + x) * C + 2, TOP + (down + y) * C + 2, C - 4, C - 4); }); // where it would land
    c.restore();
    cells(piece.g, (kind, x, y) => {
      if (piece.y + y < 0) return;
      const [px, py] = [LEFT + (piece.x + x) * C, TOP + (piece.y + y) * C];
      c.clearRect(px + 1, py + 1, C - 2, C - 2);
      draw1(kind, px, py);
    });
    const seen = SHAPES[next].filter((row) => row.some(Boolean));
    cells(seen, (kind, x, y) => draw1(kind, LEFT + COLS * C + 18 + x * C, TOP + y * C));
  }

  const deal = () => {
    if (!bag.length) { // all seven, shuffled, before any comes again
      bag = SHAPES.map((_, i) => i);
      for (let i = 6; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    return bag.pop()!;
  };
  const enter = (to: typeof phase) => { [phase, since] = [to, 0]; };
  function drop() { // the next piece comes in
    const g = SHAPES[next];
    piece = { g, x: Math.floor((COLS - g.length) / 2), y: g.length === 4 ? -1 : 0 };
    next = deal();
    wait = rest = nudges = 0;
    swipe = null;
    enter(fits(piece.g, piece.x, piece.y) ? 'play' : 'over');
  }
  function land() {
    let out = false;
    cells(piece.g, (kind, x, y) => { if (piece.y + y < 0) out = true; else well[piece.y + y][piece.x + x] = kind; });
    const n = full().length;
    score += 100 * n * n;
    lines += n;
    points.textContent = num(score);
    if (n) enter('clear');
    else if (out) enter('over');
    else drop();
  }
  /** Puts the piece there if there is room. A piece that has landed gets a moment more, but not for ever. */
  function put(g: Grid, x: number, y: number) {
    if (phase !== 'play' || !fits(g, x, y)) return false;
    piece = { g, x, y };
    if (nudges++ < 14) rest = 0;
    return true;
  }
  const shift = (d: number) => put(piece.g, piece.x + d, piece.y);
  const turn = () => { const g = turned(piece.g); [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]].some(([x, y]) => put(g, piece.x + x, piece.y + y)); }; // off a wall, or up off the floor
  const sink = () => { if (put(piece.g, piece.x, piece.y + 1)) wait = 0; };
  const slam = () => { if (phase === 'play') { piece.y = fallen(); land(); } };

  let frame = 0;
  let then = 0;
  function run(now: number) {
    const held = document.querySelector('#menu:popover-open'); // the menu is over the game: it waits
    const dt = held ? 0 : Math.min(50, now - then);
    then = now;
    since += dt;
    if (phase === 'fall' && since >= FALL + APART * SIGN.length) {
      for (const { to: [x, y] } of SIGN) well[y][x] = 1;
      tally.hidden = false; // until now blocks were falling across it
      enter('clear');
    } else if (phase === 'clear' && since >= CLEAR) {
      const kept = well.filter((row) => !row.every(Boolean));
      well = [...Array.from({ length: ROWS - kept.length }, () => Array<number>(COLS).fill(0)), ...kept];
      drop();
    } else if (phase === 'over' && since > 1000) return finish();
    else if (phase === 'play') {
      if (fits(piece.g, piece.x, piece.y + 1)) {
        rest = 0;
        wait += dt;
        if (wait >= Math.max(80, 760 * 0.84 ** Math.floor(lines / 8))) { wait = 0; piece.y++; }
      } else if ((rest += dt) > 450) land();
    }
    draw();
    frame = requestAnimationFrame(run);
  }
  let guard = 0; // whoever is still pressing keys when a game ends shouldn't start the next
  function start() {
    if (phase !== 'sign' || performance.now() < guard) return;
    well = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0));
    bag = [];
    next = deal();
    score = lines = 0;
    points.textContent = '0';
    lost.hidden = true;
    el.style.setProperty('--hold', '0ms'); // the camera is here, so the result needn't wait for it
    button.textContent = 'Turn';
    box.focus({ preventScroll: true });
    enter('fall');
    then = performance.now();
    frame = requestAnimationFrame(run);
  }
  function finish() {
    enter('sign');
    guard = performance.now() + 500;
    said.textContent = `${num(score)} points`;
    hint.textContent = score > best ? 'Your best yet.' : '';
    if (score > best) {
      best = score;
      try { localStorage.setItem(KEY, String(best)); } catch { /* as above */ }
    }
    showBest();
    lost.hidden = false;
    tally.hidden = true;
    button.textContent = 'Play again';
    draw();
  }
  const press = () => {
    if (phase === 'sign') return start();
    turn();
    box.focus({ preventScroll: true }); // so that space drops the piece and doesn't press the button again
  };
  button.addEventListener('click', press);

  // A finger: a block's width moves the piece one place, slowly down brings it down, a flick drops it, a tap turns it.
  let swipe: { x: number; y: number; x0: number; y0: number; way: '' | 'x' | 'y'; at: number; atY: number; speed: number } | null = null; // speed: down, in px per ms, just now
  box.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    swipe = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, way: '', at: e.timeStamp, atY: e.clientY, speed: 0 };
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', (e) => {
    const step = (box.getBoundingClientRect().width / W) * C;
    if (swipe) {
      const [dx, dy] = [Math.abs(e.clientX - swipe.x0), Math.abs(e.clientY - swipe.y0)];
      if (!swipe.way && Math.max(dx, dy) > 9) swipe.way = dx > dy ? 'x' : 'y';
      swipe.speed = (swipe.speed + (e.clientY - swipe.atY) / Math.max(1, e.timeStamp - swipe.at)) / 2;
      [swipe.at, swipe.atY] = [e.timeStamp, e.clientY];
    }
    while (swipe?.way === 'x' && Math.abs(e.clientX - swipe.x) >= step) {
      const d = Math.sign(e.clientX - swipe.x);
      swipe.x += d * step;
      shift(d);
    }
    while (swipe?.way === 'y' && e.clientY - swipe.y >= step) {
      swipe.y += step;
      sink();
    }
  });
  box.addEventListener('pointerup', (e) => {
    const s = swipe;
    swipe = null;
    if (!s) return;
    if (!s.way) press();
    else if (s.way === 'y' && s.speed > 0.4 && e.timeStamp - s.at < 80) slam();
  });
  box.addEventListener('pointercancel', () => { swipe = null; });

  /** A key press while the screen is up. True if it was used. */
  function key(name: string, again: boolean) {
    const act = { ArrowLeft: () => shift(-1), ArrowRight: () => shift(1), ArrowDown: sink, ArrowUp: turn, ' ': slam }[name];
    const once = again && (name === 'ArrowUp' || name === ' '); // held down, these two don't repeat
    if (phase !== 'sign') { if (!once) act?.(); return !!act; }
    if ((!act && name !== 'Enter') || document.activeElement?.closest('.ds-foot')) return false; // the footer's own keys
    if (!again) start();
    return true;
  }
  showBest();
  draw();
  return { key, destroy: () => cancelAnimationFrame(frame) };
}
