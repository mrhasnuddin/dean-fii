// Kairma's figure on the device: the Keep from kairma.ai's own hero (Dean's drawing, exported from that site), in the
// screen's ink with Kairma's crimson. While the vault is shut only finished tasks leave it: sealed scrolls ride the
// conveyor into the tray. The path of a scroll is the one the site uses.
import { driveLoop } from '../figures/kit/loop';

const [EMERGE, TRAVEL, DROP, FADE, EVERY] = [0.9, 2.4, 0.45, 0.3, 1.6]; // seconds
const LIFE = EMERGE + TRAVEL + DROP + FADE;
const LENGTH = 3 * EVERY;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far along the conveyor, how far down, and how visible a scroll is at an age. */
function scrollAt(age: number): [x: number, z: number, opacity: number] {
  if (age < 0 || age >= LIFE) return [-12, 0, 0];
  if (age < EMERGE) return [mix(-12, 0, 1 - (1 - age / EMERGE) ** 3), 0, 1];
  if (age < EMERGE + TRAVEL) return [mix(0, 109.6, (age - EMERGE) / TRAVEL), 0, 1];
  const drop = Math.min(1, (age - EMERGE - TRAVEL) / DROP);
  return [mix(109.6, 135.6, drop), -24 * drop * drop, Math.min(1, (LIFE - age) / FADE)];
}

export function mountKeep(host: HTMLElement): { destroy(): void } {
  let loop: ReturnType<typeof driveLoop> | undefined;
  let gone = false;
  host.setAttribute('role', 'img');
  host.setAttribute('aria-label', 'Kairma’s Keep: a stone vault. Finished tasks leave it on a conveyor.');
  void fetch('/media/figures/kairma.svg').then((r) => r.text()).then((svg) => {
    if (gone) return;
    host.innerHTML = svg;
    host.firstElementChild!.setAttribute('viewBox', '190 62 580 514');
    host.querySelector('[data-lamp]')?.setAttribute('data-on', '');
    const scrolls = [0, 1, 2].map((i) => host.querySelector(`[data-part="ticket-${i}"]`)!);
    loop = driveLoop({
      stage: host, length: LENGTH, poster: 2.2,
      draw(t) {
        scrolls.forEach((s, i) => {
          const [x, z, o] = scrollAt((t + (3 - i) * EVERY) % LENGTH);
          s.setAttribute('transform', `translate(${(1.12 * x).toFixed(2)} ${(0.5 * x - 1.3 * z).toFixed(2)})`);
          s.setAttribute('opacity', o.toFixed(2));
        });
      },
    });
  });
  return { destroy() { gone = true; loop?.destroy(); } };
}
console.assert(scrollAt(LIFE)[2] === 0 && scrollAt(EMERGE)[0] === 0 && LIFE < LENGTH, 'a scroll must be gone before it starts again');
