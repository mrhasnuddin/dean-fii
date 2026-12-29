"""Dean's signature: scan -> one outline path, 100 wide, for SIGNATURE in src/lab/deskHand.ts.
   python scripts/desk/sign.py SCAN [degrees to lean it further, 11]"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ni
from skimage import measure

SMOOTH = 1.25  # px of the scan: the length over which its pixel steps are smoothed out
lean = np.radians(-float(sys.argv[2] if len(sys.argv) > 2 else 11))
ink = 1 - np.clip(np.asarray(Image.open(sys.argv[1]).convert('L')).astype(float) / 235, 0, 1)
pieces, n = ni.label(ink > .35)
sizes = ni.sum(ink > .35, pieces, range(1, n + 1))
ink = np.where(ni.binary_dilation(np.isin(pieces, [i + 1 for i, s in enumerate(sizes) if s > 60]), iterations=2), ink, 0)  # no specks


def even(c, step):
    """Points at even steps along the outline."""
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
    t = np.arange(0, s[-1], step)
    return np.c_[np.interp(t, s, c[:, 0]), np.interp(t, s, c[:, 1])]


turn = np.array([[np.cos(lean), np.sin(lean)], [-np.sin(lean), np.cos(lean)]])
outlines = []
for c in measure.find_contours(ni.gaussian_filter(ni.zoom(ink, 6, order=1), 3.4), .5):
    if len(c) < 60:
        continue
    c = ni.gaussian_filter1d(even(c[:, ::-1] / 6, .25), SMOOTH / .25, axis=0, mode='wrap') @ turn
    outlines.append(measure.approximate_polygon(np.vstack([c, c[:1]]), .14)[:-1])
points = np.vstack(outlines)
low, k = points.min(0), 100 / np.ptp(points[:, 0])
at = lambda p: f'{p[0]:.1f} {p[1]:.1f}'
d = ''
for c in ((c - low) * k for c in outlines):  # a curve through the middle of each side, so no corner shows
    mid = (c + np.roll(c, -1, 0)) / 2
    d += 'M' + at(mid[-1]) + ''.join(f'Q{at(p)} {at(m)}' for p, m in zip(c, mid)) + 'z'
print(d)
print(f'{np.ptp(points[:, 1]) * k:.1f} tall', file=sys.stderr)
