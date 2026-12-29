"""Cuts the desk's sounds from the recordings Dean picked into one small sprite (public/media/desk/sounds.webm and .mp3).

The recordings themselves stay out of this repo: beep.mp3 (the lamp), catridge.mp3 (Pixabay 41208, a Nintendo DS cartridge
coming out and going in) and paper.mp3 (a page). Run with a Python that has numpy, scipy and soundfile:
    python scripts/desk/sounds.py <folder of the recordings> <work folder>
Times are seconds in the recording; the level is the loudest 20 ms, in dBFS."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

SRC, WORK = sys.argv[1], sys.argv[2]
SR = 48000
CUTS = {  # name: (recording, [(from, to, gain in dB)], level, nothing below, Hz)
    'beep': ('beep', [(0.368, 0.66, 0)], -30, 200),                           # any press on the lamp: its beep, then the key letting go
    'dock': ('catridge', [(5.05, 5.27, 12), (6.062, 6.21, 0)], -21, 70),      # it scrapes in for 0.22 s, then clicks home 0.07 s later
    'eject': ('catridge', [(0.565, 0.70, 0)], -25, 70),                       # the slot lets go of it
    'paper': ('paper', [(0.45, 1.02, 0)], -28, 150),                          # the sheet slides over the desk
}
out, sprite = [], {}
at = 0
for name, (file, parts, level, low) in CUTS.items():
    raw, sr = sf.read(os.path.join(SRC, f'{file}.mp3'), always_2d=True)
    raw = sosfilt(butter(2, low, 'high', fs=SR, output='sos'), resample_poly(raw.mean(1), SR, sr))  # no hum
    x, join = np.zeros(0), int(0.004 * SR)
    for a, b, gain in parts:
        p = raw[int(a * SR):int(b * SR)] * 10 ** (gain / 20)
        if len(x):  # a short crossfade, so the join can't be heard
            fade = np.linspace(0, 1, join)
            x[-join:] = x[-join:] * (1 - fade) + p[:join] * fade
            p = p[join:]
        x = np.concatenate([x, p])
    rise, fall = int(0.0006 * SR), int(min(0.03, len(x) / SR / 3) * SR)
    x[:rise] *= np.linspace(0, 1, rise)
    x[-fall:] *= np.cos(np.linspace(0, np.pi / 2, fall)) ** 2
    w = int(0.02 * SR)
    loud = np.sqrt(np.convolve(x**2, np.ones(w) / w, 'full').max())
    x *= 10 ** (level / 20) / loud
    assert np.abs(x).max() < 0.95, (name, np.abs(x).max())
    sf.write(os.path.join(WORK, f'cut-{name}.wav'), x, SR)
    print(f'{name:5s} {len(x) / SR * 1000:4.0f} ms  peak {20 * np.log10(np.abs(x).max()):6.1f} dB  loudest 20 ms {level} dB')
    sprite[name] = [round(at / SR * 1000), round(len(x) / SR * 1000)]
    x = np.concatenate([x, np.zeros(int(0.12 * SR))])
    out.append(x)
    at += len(x)
wav = os.path.join(WORK, 'sounds.wav')
sf.write(wav, np.concatenate(out), SR)
ff = os.environ.get('FFMPEG', 'ffmpeg')
for args in (['-c:a', 'libopus', '-b:a', '96k', 'public/media/desk/sounds.webm'], ['-c:a', 'libmp3lame', '-b:a', '128k', 'public/media/desk/sounds.mp3']):
    subprocess.run([ff, '-v', 'error', '-y', '-i', wav, *args], check=True)
json.dump(sprite, open('src/lab/deskSounds.json', 'w'))
