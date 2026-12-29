"""Lays a freshly rendered part (render.py --crop) into the full pictures, so one moved prop doesn't need a whole bake.
Use: python scripts/desk/patch.py LAYOUT CROP AREA   (both left,top,right,bottom as fractions; the area a little inside
the crop, because the denoiser is unreliable at a crop's own border). Saves only if every seam is invisible."""
import sys
import numpy as np
from PIL import Image

layout, crop, area = sys.argv[1], *[[float(v) for v in a.split(',')] for a in sys.argv[2:4]]
D, done, ok = '.cache/desk', [], True
for name in ('room', 'sun', 'lamp'):
    file = f'{D}/plate-{layout}-{name}.png'
    plate, part = Image.open(file).convert('RGB'), Image.open(f'{D}/crop-{layout}-{name}.png').convert('RGB')
    P, C = np.asarray(plate).astype(int), np.asarray(part).astype(int)
    (H, W), (h, w) = P.shape[:2], C.shape[:2]
    L, T, R, B = [round(v * s) for v, s in zip(area, (W, H, W, H))]
    best = None  # Blender rounds the crop its own way: find it to the pixel
    for x in range(round(crop[0] * W) - 2, round(crop[0] * W) + 3):
        for y in range(round(crop[1] * H) - 2, round(crop[1] * H) + 3):
            if min(x, y) < 0 or x + w > W or y + h > H:
                continue
            q = np.abs(P[y:y + h, x:x + w] - C)
            if best is None or np.median(q) + q.mean() < best[0]:
                best = (np.median(q) + q.mean(), x, y, q)
    _, x, y, q = best
    q = q[T - y:B - y, L - x:R - x]
    seams = {'left': L > 0 and q[:, :3], 'right': R < W and q[:, -3:], 'top': T > 0 and q[:3], 'bottom': B < H and q[-3:]}
    worst = {k: int(np.percentile(v, 99)) for k, v in seams.items() if v is not False}
    ok &= max(worst.values()) <= 8
    print(layout, name, 'seams, 99th percentile of 255:', worst)
    plate.paste(part.crop((L - x, T - y, R - x, B - y)), (L, T))
    done.append((plate, file))
if not ok:
    sys.exit('A seam would show: nothing saved. Widen the area or bake the whole picture.')
for plate, file in done:
    plate.save(file)
print(layout, 'saved')
