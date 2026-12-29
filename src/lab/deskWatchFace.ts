// The face of Dean's watch (a Xiaomi Watch S3), after a photo of it: striped wide digits and a dot grid. Below the time
// come the day, the weather as plain text, and the next prayer in the green bar. All of it is live. Its crown turns it
// into a stopwatch.
import * as THREE from 'three';

const N = 512; // the face is laid out in these units, and drawn twice as fine
/** The stopwatch's two buttons on the face: where, and how big. */
export const STOP = { y: 372, r: 46, reset: 196, run: 316 } as const;
/** The hundredths change with every frame, so they are a small picture of their own: sending the whole face each time takes 20 ms. */
export const SPLIT = { x: 212, y: 244, w: 88, h: 56 } as const;
const SANS = '"Apfel Grotezk", sans-serif';

/** Wide digits as strokes in a 1 × 1 box: corners get rounded, open ends stay square. */
const DIGITS: [number, number][][][] = [
  [[[0.5, 0], [1, 0], [1, 1], [0, 1], [0, 0], [0.5, 0]]],
  [[[0.3, 0], [0.72, 0], [0.72, 1.1]]],
  [[[0, 0.27], [0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1.1, 1]]],
  [[[0, 0.27], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0.73]], [[0.3, 0.5], [1, 0.5]]],
  [[[0, -0.1], [0, 0.66], [1.1, 0.66]], [[0.76, 0.3], [0.76, 1.1]]],
  [[[1.1, 0], [0, 0], [0, 0.48], [1, 0.48], [1, 1], [0, 1], [0, 0.76]]],
  [[[1, 0.24], [1, 0], [0, 0], [0, 1], [1, 1], [1, 0.46], [0, 0.46]]],
  [[[-0.1, 0], [1, 0], [1, 1.1]]],
  [[[0.5, 0], [1, 0], [1, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.5], [1, 0.5]]],
  [[[0, 0.76], [0, 1], [1, 1], [1, 0], [0, 0], [0, 0.54], [1, 0.54]]],
];

const two = (n: number) => String(Math.floor(n) % 100).padStart(2, '0');

function digit(c: CanvasRenderingContext2D, n: number, x: number, y: number, w: number, h: number, T = 15) {
  const at = ([u, v]: [number, number]) => [x + T / 2 + u * (w - T), y + T / 2 + v * (h - T)] as const;
  for (const line of DIGITS[n]) {
    c.beginPath();
    c.moveTo(...at(line[0]));
    for (let i = 1; i < line.length - 1; i++) c.arcTo(...at(line[i]), ...at(line[i + 1]), T * 0.73);
    c.lineTo(...at(line[line.length - 1]));
    c.stroke();
  }
}

export function createWatchFace() {
  const [[c, texture], [s, split]] = ([[N, N], [SPLIT.w, SPLIT.h]] as const).map(([w, h]) => {
    const cv = Object.assign(document.createElement('canvas'), { width: 2 * w, height: 2 * h });
    const c = cv.getContext('2d', { willReadFrequently: true })!; // kept in memory: it goes to the graphics card sooner from there
    c.scale(2, 2);
    const texture = new THREE.CanvasTexture(cv);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return [c, texture] as const;
  });

  const green = (left: number, wide: number) => {
    const bar = c.createLinearGradient(left, 0, left + wide, 0);
    bar.addColorStop(0, '#a9ee00');
    bar.addColorStop(0.42, '#e2ff1c');
    bar.addColorStop(0.75, '#55f218');
    bar.addColorStop(1, '#12e63a');
    return bar;
  };
  /** Black, with the dot grid wherever `free` says nothing else is. */
  function clear(free: (x: number, y: number) => boolean) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, N, N);
    for (let y = 16; y < N; y += 20)
      for (let x = 16; x < N; x += 20) {
        if (!free(x, y)) continue;
        c.fillStyle = `rgba(24, 160, 132, ${(0.16 + (0.62 * x) / N).toFixed(2)})`; // brighter to the right
        c.fillRect(x, y, 3, 3);
      }
  }
  /** The wide digits, then their scan lines cut out. */
  function bigTime(time: string, top: number, colon: boolean) {
    c.strokeStyle = '#e6f58f';
    c.lineWidth = 15;
    c.shadowColor = '#b7e04c';
    c.shadowBlur = 9;
    const [w, h] = [68, 84];
    let x = 86;
    for (const ch of time) {
      if (ch === ':') {
        c.fillStyle = '#e6f58f';
        c.globalAlpha = colon ? 1 : 0.14;
        c.fillRect(x + 4, top + 19, 16, 16);
        c.fillRect(x + 4, top + 50, 16, 16);
        c.globalAlpha = 1;
        x += 34;
      } else {
        digit(c, +ch, x, top, w, h);
        x += w + 10;
      }
    }
    c.shadowBlur = 0;
    c.fillStyle = '#000';
    for (let y = top + 6; y < top + h; y += 8) c.fillRect(60, y, 400, 2);
  }

  /** `colon` blinks to show the watch is running. `weather` is one line of text; `prayer` is what stands out. */
  function draw(time: string, colon: boolean, weather: string, prayer?: string) {
    clear((x, y) => !(y > 190 && y < 410 && Math.abs(x - N / 2) < 196) && !(y > 46 && y < 80 && Math.abs(x - N / 2) < 62));
    c.textAlign = 'center';
    c.fillStyle = '#a8beb6';
    c.font = `700 22px ${SANS}`;
    c.fillText('GMT+8', N / 2, 70);
    c.textAlign = 'left';
    bigTime(time, 94, colon);
    const now = new Date();
    const date = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'Asia/Kuala_Lumpur' }).format(now);
    c.textAlign = 'center';
    c.fillStyle = '#f1f5f2';
    c.font = `700 40px ${SANS}`;
    c.fillText(`${date({ weekday: 'long' })}  ${date({ month: '2-digit', day: '2-digit' })}`, N / 2, 233);
    c.fillStyle = '#dce4e0';
    c.font = `400 37px ${SANS}`;
    c.fillText(weather, N / 2, 282);
    if (prayer) {
      c.font = `700 47px ${SANS}`;
      const wide = c.measureText(prayer).width + 68;
      const left = (N - wide) / 2;
      c.shadowColor = '#4dff2a';
      c.shadowBlur = 14;
      c.fillStyle = green(left, wide);
      c.beginPath();
      c.roundRect(left, 316, wide, 78, 39);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#0c2606';
      c.fillText(prayer, N / 2, 372);
    }
    c.textAlign = 'left';
    texture.needsUpdate = true;
  }

  /** The stopwatch, all but its hundredths: minutes and seconds, the seconds again as a ring of ticks, and two buttons. */
  function drawStop(ms: number, running: boolean) {
    const mid = N / 2;
    clear(() => false);
    c.lineCap = 'round';
    const gone = (ms / 1000) % 60;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * Math.PI;
      const from = i % 5 ? 226 : 216;
      c.strokeStyle = ms && i <= gone ? `hsl(${72 + i} 95% 54%)` : '#24352f';
      c.lineWidth = i % 5 ? 4 : 6;
      c.beginPath();
      c.moveTo(mid + from * Math.sin(a), mid - from * Math.cos(a));
      c.lineTo(mid + 243 * Math.sin(a), mid - 243 * Math.cos(a));
      c.stroke();
    }
    c.lineCap = 'butt';
    bigTime(`${two(ms / 60000)}:${two((ms / 1000) % 60)}`, 140, true);

    const { y, r, reset, run } = STOP;
    const button = (x: number, fill: string | CanvasGradient) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fill();
    };
    c.globalAlpha = ms ? 1 : 0.45; // nothing to put back yet
    button(reset, '#25302c');
    c.strokeStyle = c.fillStyle = '#f1f5f2';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(reset, y, 18, -0.35 * Math.PI, 1.3 * Math.PI);
    c.stroke();
    c.beginPath(); // the arrow's head
    c.moveTo(reset - 22, y - 27);
    c.lineTo(reset - 1, y - 17);
    c.lineTo(reset - 20, y - 4);
    c.fill();
    c.globalAlpha = 1;
    button(run, green(run - r, 2 * r));
    c.fillStyle = '#0c2606';
    c.beginPath();
    if (running) for (const x of [run - 16, run + 5]) c.roundRect(x, y - 18, 11, 36, 3);
    else {
      c.moveTo(run - 12, y - 20);
      c.lineTo(run + 21, y);
      c.lineTo(run - 12, y + 20);
    }
    c.fill();
    texture.needsUpdate = true;
  }
  function drawSplit(ms: number) {
    s.fillStyle = '#000';
    s.fillRect(0, 0, SPLIT.w, SPLIT.h);
    s.strokeStyle = '#dce4e0';
    s.lineWidth = 8;
    [...two((ms / 10) % 100)].forEach((n, i) => digit(s, +n, 7 + i * 41, 6, 33, 44, 8));
    split.needsUpdate = true;
  }
  return { texture, split, draw, drawStop, drawSplit };
}
