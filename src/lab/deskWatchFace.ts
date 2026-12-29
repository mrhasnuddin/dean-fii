// The face of Dean's watch (a Xiaomi Watch S3), after a photo of it: striped wide digits and a dot grid. Below the time
// come the day, the weather as plain text, and the next prayer in the green bar. All of it is live.
import * as THREE from 'three';

const N = 512;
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

function digit(c: CanvasRenderingContext2D, n: number, x: number, y: number, w: number, h: number) {
  const T = 15;
  const at = ([u, v]: [number, number]) => [x + T / 2 + u * (w - T), y + T / 2 + v * (h - T)] as const;
  for (const line of DIGITS[n]) {
    c.beginPath();
    c.moveTo(...at(line[0]));
    for (let i = 1; i < line.length - 1; i++) c.arcTo(...at(line[i]), ...at(line[i + 1]), 11);
    c.lineTo(...at(line[line.length - 1]));
    c.stroke();
  }
}

export function createWatchFace() {
  const cv = Object.assign(document.createElement('canvas'), { width: N, height: N });
  const c = cv.getContext('2d')!;
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  /** `colon` blinks to show the watch is running. `weather` is one line of text; `prayer` is what stands out. */
  function draw(time: string, colon: boolean, weather: string, prayer?: string) {
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000';
    c.fillRect(0, 0, N, N);
    for (let y = 16; y < N; y += 20)
      for (let x = 16; x < N; x += 20) {
        if (y > 190 && y < 410 && Math.abs(x - N / 2) < 196) continue; // nothing behind the text
        c.fillStyle = `rgba(24, 160, 132, ${(0.16 + (0.62 * x) / N).toFixed(2)})`; // brighter to the right
        c.fillRect(x, y, 3, 3);
      }

    // The time, then its scan lines cut out.
    c.strokeStyle = '#e6f58f';
    c.lineWidth = 15;
    c.shadowColor = '#b7e04c';
    c.shadowBlur = 9;
    const [w, h, top] = [68, 84, 94];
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
      const bar = c.createLinearGradient(left, 0, left + wide, 0);
      bar.addColorStop(0, '#a9ee00');
      bar.addColorStop(0.42, '#e2ff1c');
      bar.addColorStop(0.75, '#55f218');
      bar.addColorStop(1, '#12e63a');
      c.shadowColor = '#4dff2a';
      c.shadowBlur = 14;
      c.fillStyle = bar;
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
  return { texture, draw };
}
