// The desk's sounds: the lamp's beep, a cartridge going in and out, and the process sheet sliding over the desk. Nothing on
// the screens makes a sound. Short trims of recordings Dean picked (scripts/desk/sounds.py). On and off is the live site's
// own setting, so a visitor who turned sound off stays in silence.
// Browsers allow no sound before the first press, so the player only starts then; the files are fetched ahead.
import type { Howl } from 'howler';
import sprite from './deskSounds.json';

export type SoundName = keyof typeof sprite;
const KEY = 'dean-sound';
const SRC = ['/media/desk/sounds.webm', '/media/desk/sounds.mp3'];

let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private mode: on for this visit */ }
// The player and the file are fetched with the page; the player starts as the first press goes down, so that press is heard.
const lib = import('howler');
void fetch(SRC[0]).catch(() => {});
let howl: Howl | undefined;
const wake = () => lib.then(({ Howl }) => (howl ??= new Howl({ src: SRC, sprite: sprite as unknown as Record<string, [number, number]> })));
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (on) void wake(); }, { capture: true, once: true });
const last: Partial<Record<SoundName, number>> = {};

export const sound = {
  enabled: () => on,
  set(value: boolean) {
    on = value;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* as above */ }
    if (!on) howl?.stop();
  },
  /** Every play differs by up to 3 %, as things do; only the lamp's beep is always the same. */
  play(name: SoundName) {
    const now = performance.now();
    if (!on || document.hidden || !navigator.userActivation?.hasBeenActive || now - (last[name] ?? -99) < 45) return;
    last[name] = now;
    void wake().then((h) => {
      const start = () => performance.now() - now < 300 && h.rate(name === 'beep' ? 1 : 0.97 + Math.random() * 0.06, h.play(name)); // late is worse than silent
      if (h.state() === 'loaded') start();
      else h.once('load', start);
    });
  },
};
