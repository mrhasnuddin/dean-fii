// The pen that draws the process sheet (deskPlan.ts): lines, lettering and tool logos, stroke by stroke, so it reads as a
// drawing by one hand. It is not a font: every letter comes out a little different, as when a person writes. The same seed
// gives the same drawing, because the sheet lying on the desk and the one you read must match.
type Pt = [x: number, y: number, turn?: boolean];

export function dice(seed: number) {
  return (swing = 1) => { // -swing..swing
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1) * swing;
  };
}
export type Dice = ReturnType<typeof dice>;

const f = (n: number) => n.toFixed(2);
/** A curve through the points; at a turn it stops and sets off again. */
function through(p: Pt[]) {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]];
    const [z, c] = [a[2] ? a : p[i - 2] ?? a, b[2] ? b : p[i + 1] ?? b];
    d += `C${f(a[0] + (b[0] - z[0]) / 6)} ${f(a[1] + (b[1] - z[1]) / 6)} ${f(b[0] - (c[0] - a[0]) / 6)} ${f(b[1] - (c[1] - a[1]) / 6)} ${f(b[0])} ${f(b[1])}`;
  }
  return d;
}

/** Goes over a clean path (one piece) with the pen: `shake` px off it at most, `past` px beyond where a closed one began. */
export function trace(clean: string, roll: Dice, shake: number, { past = 0, step = 9 } = {}) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', clean);
  const length = line.getTotalLength();
  const start = past ? length * (0.06 + Math.abs(roll(0.05))) : 0; // not at a corner
  const n = Math.max(3, Math.round((length + past) / step));
  const drift = Array.from({ length: Math.ceil(n / 6) + 2 }, () => [roll(shake), roll(shake)]);
  return through(Array.from({ length: n + 1 }, (_, i): Pt => {
    const s = start + (i / n) * (length + past);
    const { x, y } = line.getPointAtLength(s > length ? s - length : s);
    const [k, t] = [Math.floor(i / 6), (i % 6) / 6];
    const [[ax, ay], [bx, by]] = [drift[k], drift[k + 1]];
    const w = t * t * (3 - 2 * t);
    return [x + ax + (bx - ax) * w, y + ay + (by - ay) * w];
  }));
}

// Strokes: points "x,y", a "!" where the pen turns sharply, "|" where it is lifted.
const strokes = (t: string) => t.split('|').map((s) => s.trim().split(/\s+/).map((p): Pt => { const [x, y] = p.split(',').map(parseFloat); return [x, y, p.endsWith('!')]; }));

// Letters stand on y = 0; a small x is 10 tall and a capital 15.
const LETTERS = Object.fromEntries(`
a 7.4,-8.6 4.6,-10 1.2,-7 .9,-2.6 3.2,-.1 6,-2 7.6,-7.5 | 7.8,-9.6 7.4,-3.5 7.9,-.6 9,-.3
b 1.4,-16 1.2,-8 1.2,-.5 | 1.2,-6 4,-9.6 7.4,-7.6 7.6,-3 5,0 1.4,-1.2
c 7.2,-8.2 4.6,-10 1.4,-7.4 .9,-3 3.4,0 7.4,-1.6
d 7.2,-7.8 4.4,-9.8 1.1,-6.4 1,-2.4 3.4,0 6.2,-1.8 7.6,-6 | 7.9,-16 7.6,-8 7.8,-.2
e 1.2,-5 5,-5.6 7.2,-7.4 5.4,-10 2.4,-8.8 .9,-4.6 2.6,-.5 5.4,0 7.8,-1.8
f 6.4,-14.8 4.6,-16.2 3,-13.6 2.8,-6 2.8,.2 | .4,-9.2 5.8,-9.8
g 7.2,-8.4 4.4,-10 1.2,-7 1.2,-2.6 3.6,-.6 6.4,-3 7.5,-7.4 | 7.7,-9.8 7.6,-1 7,4.4 4,6.2 .9,4.6
h 1.3,-16 1.2,-8 1.1,0 | 1.2,-5.6 3.6,-9.4 6.4,-9 7,-5.4 7.1,0
i 1.6,-9.8 1.5,-4 1.8,0 | 1.7,-13.7 1.9,-13.2
j 3,-9.8 3,0 2.4,4.6 .2,6 | 3.1,-13.7 3.2,-13.2
k 1.3,-16 1.2,0 | 6.6,-9.6 1.4,-4.4! 7,0
l 1.5,-16 1.4,-4 1.9,-.4 2.9,-.2
m 1.2,-9.8 1.2,0 | 1.3,-6.4 3.4,-9.6 5.6,-8.6 5.8,-4 5.8,0 | 5.9,-6.2 8,-9.6 10.2,-8.6 10.5,-4 10.7,0
n 1.2,-9.8 1.2,0 | 1.3,-6 3.8,-9.6 6.4,-8.8 7,-5 7.1,0
o 4.6,-10 1.4,-7.8 .9,-3.4 3.4,0 6.8,-2 7.6,-6.4 5.6,-9.6 3.8,-9.9
p 1.3,-9.8 1.2,-2 1.1,6.2 | 1.3,-6.6 4,-9.8 7.2,-7.8 7.4,-3.2 4.8,-.2 1.5,-1.4
q 7.2,-8.4 4.4,-10 1.2,-7 1.2,-2.6 3.6,-.4 6.4,-2.6 7.5,-7 | 7.7,-9.8 7.5,0 7.6,6.2
r 1.3,-9.8 1.2,0 | 1.3,-5.6 3,-9 5.6,-9.6
s 6.2,-8.6 3.8,-10 1.5,-8.2 2.6,-5.8 5.4,-4.4 6.2,-2 4,0 1,-1.2
t 3,-14 2.8,-4 3.6,-.4 5.6,-.6 | .5,-9.6 5.8,-10
u 1.2,-9.8 1.2,-3.4 3,-.1 5.8,-1.4 7.2,-5 | 7.3,-9.8 7.2,-3 7.9,0
v .8,-9.8 3.8,-.1! 7,-9.9
w .8,-9.8 3,-.1! 5.4,-7.6! 7.8,-.1! 10.4,-9.9
x 1,-9.8 6.8,0 | 6.6,-9.9 .8,0
y 1,-9.8 1.6,-4.6 4,-2.6 6.6,-5 | 7.1,-9.8 5.4,-1 3.6,4.4 .8,6
z 1,-9.6 6.6,-9.8! .9,-.2! 7,-.2
A .6,0 4.4,-15.6! 8.6,0 | 2.2,-5.4 7.2,-5.8
B 1.4,-15.2 1.2,0 | 1.2,-14.8 5.4,-15.2 7.2,-12.2 5,-8.6 2,-8.2! 6.6,-7.4 8.2,-3.8 5.6,-.2 1,-.2
C 8.6,-13 5.8,-15.6 2.2,-12.6 .9,-6.4 3,-.6 6.4,0 9,-2.4
D 1.4,-15.2 1.3,-.1 | .6,-14.8 5.4,-14.8 9,-10.6 8.8,-4.8 5.4,-.8 .9,0
E 7.4,-15 1.4,-15! 1.3,-.2! 7.6,-.3 | 1.5,-8 6.4,-8.4
F 7.4,-15.2 1.5,-15! 1.3,.1 | 1.5,-7.8 6.2,-8.3
G 8.6,-13 5.8,-15.6 2.2,-12.6 .9,-6.4 3.2,-.5 7,-.6 9,-4 8.9,-6.8! 5.6,-6.6
H 1.4,-15.4 1.2,0 | 8.4,-15.4 8.3,0 | 1.4,-7.8 8.3,-8.2
I 1.6,-15.4 1.5,0
J 5.6,-15.4 5.6,-4 4,-.2 1,-1.6
K 1.4,-15.4 1.2,0 | 7.8,-15.2 1.6,-7.4! 8.4,0
L 1.4,-15.4 1.2,-.2! 7.4,-.3
M 1,0 1.8,-15.2! 6,-5.4! 10.4,-15.4! 11.4,0
N 1.2,0 1.4,-15.2! 8.2,-.2! 8.4,-15.4
O 5.2,-15.6 1.8,-12.8 .9,-6.6 3.2,-.6 7,-.6 9.6,-5.6 8.8,-12.4 5.8,-15.4 4,-15.2
P 1.4,-15 1.2,.2 | .7,-14.6 5.6,-15.2 8.2,-11.8 6,-7.4 1.5,-6.6
Q 5.2,-15.6 1.8,-12.8 .9,-6.6 3.2,-.6 7,-.6 9.6,-5.6 8.8,-12.4 5.8,-15.4 4,-15.2 | 6,-4 10,.6
R 1.4,-15 1.2,.2 | .7,-14.6 5.6,-15.2 8,-11.8 6,-7.6 1.5,-7! 4.4,-7 8.6,0
S 7.6,-13.2 4.8,-15.5 1.6,-13 2.6,-9.2 6.4,-7 8,-3.4 5,-.1 .9,-2
T .5,-14.8 9,-15.3 | 4.8,-15 4.6,0
U 1.2,-15.4 1.2,-5 3.6,-.2 7.2,-1.4 8.6,-6 8.7,-15.4
V .6,-15.4 4.4,-.1! 8.6,-15.5
W .6,-15.4 3.6,-.2! 6.6,-11.4! 9.6,-.2! 13,-15.5
X .8,-15.3 8.2,0 | 8,-15.4 .6,0
Y .6,-15.3 4.4,-7.8! 8.2,-15.4 | 4.4,-7.8 4.2,0
Z 1,-15 7.8,-15.3! .8,-.2! 8.2,-.2
0 4.4,-15 1.4,-11 1.2,-4.6 4,0 7.2,-4 7.2,-11 4,-15
1 .8,-12.4 3.4,-15.2! 3.2,0
2 1.2,-12.2 4,-15.2 7,-12.4 5,-6.8 .8,-.2! 7.6,-.3
3 1.2,-14 5,-15.2 6.6,-11.8 3,-8.4! 7,-6.6 6.8,-2 3.6,0 .7,-1.8
4 6,0 5.8,-15.2! .8,-4.8! 8,-5
5 7,-15.2 2,-15! 1.4,-8.8! 5.4,-9 7.2,-5 5,-.4 .9,-1.2
6 6.6,-14.8 2.6,-10 1.1,-4 3.6,0 7,-2.6 6,-6.8 1.6,-5.4
7 .9,-15 7.4,-15.2! 3,0
8 6.6,-12.8 3.8,-15.2 1.6,-12 6.8,-4.6 4,0 1,-3.4 5.8,-9.6 6.8,-13
9 7,-12.4 4,-15.2 1.2,-11.6 3.4,-8 7,-11.4 6.6,-4 5,0
. 1.3,-.5 1.6,-.1
, 1.7,-.8 1.6,.6 .6,2.6
: 1.4,-7.6 1.6,-7.2 | 1.3,-.6 1.6,-.2
' 1.3,-15.6 1.1,-12.4
- .9,-5.4 5,-5.7
/ .4,1.6 5.6,-15.8
( 4,-16.6 1.5,-11.6 1.3,-3.4 3.6,2
) .7,-16.4 3.3,-11.4 3.2,-3.2 .8,2
! 1.6,-15.4 1.5,-4.6 | 1.4,-.6 1.6,-.1
? .9,-12.4 3.6,-15.4 6.4,-12.4 3.6,-8 3.4,-4.6 | 3.3,-.6 3.5,-.1
& 8.4,-.2 2.4,-10.4 3.4,-15 6,-13 1.6,-5.6 2.4,-.6 5.6,-.8 8.2,-6
`.trim().split('\n').map((l) => [l[0], strokes(l.slice(2))]));
const wide = (c: string) => (c === ' ' ? 5.4 : Math.max(...LETTERS[c].flat().map(([x]) => x)) + 2);
const known = (t: string) => [...t].filter((c) => c === ' ' || LETTERS[c]).join('');

/** Writes text, `size` as for a font, on the line y. With `within` it wraps, `lead` px a line. `tilt` turns it around its start (radians). Returns the strokes as one path. */
export function write(text: string, x: number, y: number, size: number, roll: Dice, { middle = false, within = Infinity, lead = size * 1.4, tilt = 0 } = {}) {
  console.assert(known(text) === text, 'the pen has no letter for a character in', text);
  const k = size / 21;
  const long = (t: string) => [...t].reduce((n, c) => n + wide(c), -2) * k;
  const lines = [''];
  for (const word of known(text).split(' ')) {
    const more = `${lines.at(-1)} ${word}`.trim();
    if (long(more) <= within) lines[lines.length - 1] = more;
    else lines.push(word);
  }
  return lines.map((line, row) => {
    let pen = x - (middle ? long(line) / 2 : 0);
    return [...line].map((c) => {
      const [lean, big, up] = [roll(0.035), k * (1 + roll(0.04)), y + row * lead + roll(0.45) * k];
      const from = pen;
      pen += (wide(c) + roll(0.25)) * k;
      if (c === ' ') return '';
      return LETTERS[c].map((s) => through(s.map(([px, py, turn]): Pt => {
        const [gx, gy] = [px + roll(0.28), py + roll(0.28)];
        const [ax, ay] = [from + (gx - gy * (0.05 + lean)) * big - x, up + (gy + gx * lean) * big - y];
        return [x + ax * Math.cos(tilt) - ay * Math.sin(tilt), y + ax * Math.sin(tilt) + ay * Math.cos(tilt), turn];
      }))).join('');
    }).join('');
  }).join('');
}

// The tool logos and Dean's face, as doodles: how big, and the strokes in px from the top left. A "*" is a shape filled in.
const DOODLES: Record<string, [w: number, h: number, strokes: string]> = {
  claude: [24, 24, '12,10.4 12.4,1 | 12.9,10.8 18.3,3 | 13.4,11.5 22.3,8.2 | 13.5,12.3 22.8,14.3 | 13.1,13.1 19.6,19.7 | 12.3,13.5 13.9,22.8 | 11.4,13.4 7.9,22.1 | 10.7,12.8 2.9,17.8 | 10.5,12 1,12.4 | 10.7,11.2 2.8,6.1 | 11.4,10.6 7.5,2.1'],
  codex: [26, 25, '13,1.5 17.5,2.2 19.6,5.2! 23.6,7 24.4,11 22.6,13.6! 23.4,18 20,20.8 16.4,20.6! 13.6,23.4 9.4,22.4 7.6,19.4! 3.4,18.2 1.8,14 3.6,10.8! 2.6,6.4 6,3.4 9.6,4! 13.4,1.4 | 8.6,9 11.2,12! 8.8,15.2 | 13.4,15.4 17.8,15.2'],
  gemini: [22, 22, '*11,.5! 12.4,6.4 15.6,9.6 21.5,11! 15.6,12.4 12.4,15.6 11,21.5! 9.6,15.6 6.4,12.4 .5,11! 6.4,9.6 9.6,6.4 11,.5!'],
  figma: [17, 25, '8.4,.9 4,1 1,4.4 3.6,8.2 8.4,8.5 | 8.4,.9 13.4,1.1 16,4.6 13.2,8.4 8.4,8.5 | 8.4,8.5 3.8,8.7 1,12.4 3.6,16.2 8.4,16.3 | 12.4,8.6 9,10.6 9,14.4 12.4,16.4 15.8,14.2 15.8,10.4 12.2,8.6 | 8.4,16.3 3.6,16.6 1,20.4 4.2,24.2 7.6,22.8 8.4,18.6 8.4,.9'],
  photoshop: [24, 23, '4,1.2 20,.9 23,3.6 22.9,19.6 20.2,22.4 3.8,22.3 1,19.6 1.2,3.6 4.8,.9 | 7.4,6.4 7.2,17 | 7.2,6.8 11,6.4 12.4,9 10.6,11.6 7.4,11.8 | 18,10.6 15.8,9.9 14.6,11.4 16.2,13 17.8,14.4 16.8,16.6 14.2,16.2'],
  mobbin: [37, 18, '*1,17.2! 1,8.4! 8.4,1! 18.2,1! 18.2,5.4! 22.6,1! 31,1! 31.2,7.8! 36.4,7.8! 36.4,17.2! 27,17.2! 27,13! 22.6,17.3! 13.4,17.2! 13.3,12.8! 9,17.2! 1,17.2!'],
  pinterest: [24, 24, '12,1 5,3.4 1.1,9.8 2.4,17.4 8.4,22.4 16,22.2 22,16.6 22.8,9 18.4,2.8 11,1.1 | 10,20 12.6,9.4 | 8.6,12.8 7.6,9.4 9.6,6.2 13.6,5.8 16.6,8.6 15.8,12.8 13,14.6 11.4,13.6'],
  motion: [37, 15, '*.8,14.2! 5.6,4.6 9.4,.8 12.6,.8! 6.2,14.2! .8,14.2! | *9.2,14.2! 15.6,.8! 20.6,.8! 14.2,14.2! 9.2,14.2! | *17.2,14.2! 23.6,.8! 28.6,.8! 24.6,10 20.6,14 17.2,14.2! | *33.4,.9 30.8,3.6 32.8,6.8 36.2,4.8 35.4,1.4 33.4,.9'],
  vercel: [23, 20, '*11.4,.8! 22.2,19! .8,19.3! 11.4,.8!'],
  github: [24, 24, '6,8.6 5.2,2.6! 9.2,5.2 14.8,5.2 18.8,2.4! 18.4,8.6 19.6,13 15.6,16.4 8.8,16.5 4.6,13.4 6.1,8.4 | 9.4,16.6 9,23 | 14.8,16.5 15.2,22.9 | 1.6,17 4.6,18 6,20.6 9,20.4'],
  netlify: [27, 24, '.8,12.2 7.4,12 | 19.8,12 26.4,11.8 | 13.6,.8 13.5,5.4 | 13.6,18.6 13.7,23.4 | 5.6,3.8 8.6,6.8 | 5.8,20.4 8.6,17.4 | 10.6,8.6 10.7,15.6 | 10.8,10.8 13.4,8.6 16.4,10 16.6,15.5'],
  cloudflare: [38, 18, '1.2,17! 1.2,12 5,9.8 5.2,6.6 9.4,4.8 12,6.4 14,2 20,.8 26,3.2 28,8.2 33,8.4 36.6,12 36.8,17! .8,17 | 9.6,12.7 29.4,12.4'],
  gsap: [45, 17, ''], // four letters, see below
  dean: [36, 34, '6.6,16.4 7.2,23 11,29.4 18,32.4 25,29.4 28.8,23 29.4,16.4 | 6.4,17.6! 3.6,11 7.6,5.6! 10,6.4! 13,1.6! 17,4! 22.4,1! 25,4.4! 30.4,5.4! 32.4,11.4 29.6,17.4! | 7.6,14 12.4,8.6! 13.8,13.4! 19,8.2! 20.6,13! 25.4,9! 28.8,14 | 9.6,17.4 16,17.2 16.2,22.4 10.4,22.8 9.5,17.2 | 20.2,17.2 26.6,17.4 25.8,22.7 20.4,22.4 20.2,17 | 16.1,18.8 20.2,18.8 | 13,19.7 13.1,20.2 | 23.2,19.7 23.3,20.2 | 14.8,27 18,28.2 21.6,26.6'],
};
export const doodleSize = (name: string) => DOODLES[name];
/** Draws one with its top left at x, y: the pen's strokes, and the shapes to fill in. */
export function doodle(name: string, x: number, y: number, k: number, roll: Dice) {
  if (name === 'gsap') return { line: write('GSAP', x, y + 16 * k, 21.5 * k, roll), fill: '' };
  const [line, fill] = [[] as string[], [] as string[]];
  for (const s of DOODLES[name][2].split('|')) {
    const solid = s.trim().startsWith('*');
    (solid ? fill : line).push(through(strokes(s.replace('*', ''))[0].map(([px, py, turn]): Pt => [x + (px + roll(0.22)) * k, y + (py + roll(0.22)) * k, turn])));
  }
  return { line: line.join(''), fill: fill.join('') };
}

/** Handwritten D + single-stroke 5-point star mark (replaces Dean's real legal signature for privacy): strokes in a 100 x 59 box, tilted to match the date. */
const SIGNATURE = 'M27 14.5C25 27.5 22.8 40.5 20.8 52.5M18 16C35 11.5 60.5 12.8 59.2 31C57.8 47 39 54.6 17.5 52.8M69.2 32L76.4 6.8L82.2 28.4L66.2 16.2L96 11L68.4 32.6';
export const signature = (x: number, y: number, k: number) => {
  const [cos, sin] = [Math.cos(-0.122), Math.sin(-0.122)];
  return SIGNATURE.replace(/([\d.]+) ([\d.]+)/g, (_, a, b) => {
    const [dx, dy] = [+a - 50, +b - 32];
    const [rx, ry] = [50 + dx * cos - dy * sin, 32 + dx * sin + dy * cos];
    return `${(x + rx * k).toFixed(2)} ${(y + ry * k).toFixed(2)}`;
  });
};
