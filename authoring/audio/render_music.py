"""Render Ninja's 11 melodic parts to a single 48 kHz stereo file.

python render_music.py Power-Rangers.mid PRIVATE_TAKES new-music.mp3

Inputs are private recordings named e.g. lead_62.wav. Each is a two-second
stereo float recording at 48 kHz with note-on at sample 2,400, velocity 105
and note-off at sample 72,000. No instrument binaries or single-note files
are needed in the web player. Dependencies are NumPy, SciPy, FFmpeg and
mido for reading the MIDI with the adjacent score_events.py.

Alternatively pass the original score.py arrangement directory containing
scan.py and the title VGZ as the first argument. The film arrangement
emitted by score.py uses exactly the same note times as the MIDI version.
"""

import argparse
from fractions import Fraction
import math
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, uniform_filter1d

RATE = 48_000
LENGTH = RATE * 1345 // 24
ROOTS = {
    "bass": [26, 30, 34, 38, 42],
    "lead": [52, 57, 62, 67, 72],
    "guitar": [40, 45, 50, 55, 60, 65, 70, 74],
    "brass": [40, 45, 50, 55, 60, 65, 70],
    "harmony": [47, 52, 57, 62, 67, 72],
}

# Sounding pitch in semitones relative to the MIDI trigger. Bit Subby
# produces odd harmonics of a fundamental one octave below the key.
REGISTER = {"bass": -12}

# MIDI channel, patch, gain target dB, low/high cut Hz, release ms,
# stereo width, fine tuning in cents and the film score's CC10 pan.
STRIPS = {
    0:  ("bass",    -19,  31, 4700,  22, .14,  0.0, 64),
    1:  ("lead",    -23, 160, 6200,  84, .76, -1.2, 46),
    2:  ("guitar",  -22,  98, 5700,  28, .38, -2.1, 35),
    3:  ("guitar",  -22, 112, 5500,  30, .45,  2.0, 89),
    4:  ("guitar",  -26, 150, 6200,  43, .60, -1.1, 85),
    5:  ("harmony", -26, 110, 4800, 110, .74,  1.8, 77),
    6:  ("harmony", -21, 132, 5000,  90, .69,  0.0, 55),
    7:  ("brass",   -27,  82, 5600, 165, .68, -2.7, 80),
    8:  ("brass",   -27,  94, 5600, 165, .68,  2.4, 46),
    10: ("guitar",  -22, 120, 5700,  29, .50,  2.9, 77),
    11: ("brass",   -22, 124, 5400,  75, .42, -2.1, 64),
}

# Whole-take RMS of the original strips from mix.py. Use this as a
# secondary trim so short stabs and sustained lines keep their relative
# level when the new patch has a slower attack or a longer natural tail.
REFERENCE_DB = {
    0: -20.3, 1: -25.6, 2: -25.9, 3: -24.7, 4: -29.9, 5: -28.4,
    6: -24.4, 7: -32.7, 8: -32.8, 10: -29.6, 11: -27.6,
}

# Original section start in seconds and measured music-only RMS in dBFS.
SECTIONS = [
    (0, -21.505), (4.9, -20.209), (9.7, -19.114), (16.9, -22.073),
    (19.30, -19.745), (28.89, -18.425), (33.54, -21.204), (38.33, -19.116),
    (40.89, -18.868), (50.46, -18.016), (55.10, -18.823),
]

# Gain rides in the film arrangement from mix.py.
RIDES = [
    (0, .92), (7, 1), (10.93, .94), (11.14, .64), (12.23, .66), (13, 1),
    (18.72, 1), (18.95, .65), (20.13, .78), (20.67, .93), (23.38, .83),
    (25.70, .95), (28.95, 1), (32.62, .85), (33.02, 1.12), (39, .99),
    (42.8, 1), (43.41, .84), (43.75, 1.09), (45.83, 1), (48.16, 1.05),
    (49.1, .93), (51.7, .96), (52.43, 1.04), (54.58, .97), (55.2, .9),
    (55.77, .93), (LENGTH / RATE - .012, 0),
]


def frames(seconds):
    return round(seconds * RATE)


def rms(x):
    return np.sqrt(np.mean(x * x) + 1e-16)


def db(x):
    return 20 * np.log10(np.maximum(x, 1e-10))


def filter_audio(x, hz, mode="highpass", order=2):
    sos = signal.butter(order, hz, btype=mode, fs=RATE, output="sos")
    return signal.sosfilt(sos, x, axis=0).astype(np.float32)


def arrangement(source):
    if source.is_dir():
        sys.path.insert(0, str(source.resolve()))
        import score

        def collect(channel):
            for tick, _, msg in sorted(score.music[channel]):
                op = msg[0] >> 4
                if op in (8, 9):
                    sample = round(tick * RATE * score.beat / score.ppq)
                    yield sample, msg[1], msg[2] if op == 9 else 0
    else:
        import score_events

        def collect(channel):
            return score_events.collect(source, channel)

    result = {}
    for c in STRIPS:
        active = {}
        notes = []
        for sample, key, velocity in collect(c):
            if velocity:
                if key in active:
                    raise ValueError(f"Overlapping pitch {key} on channel {c}")
                active[key] = (sample, velocity)
            else:
                start, vel = active.pop(key)
                if not 0 <= start < sample <= LENGTH:
                    raise ValueError(f"Out-of-bounds note on channel {c}")
                notes.append((start, sample, key, vel))
        if active or not notes:
            raise ValueError(f"Incomplete channel {c}")
        result[c] = sorted(notes)
    if sum(map(len, result.values())) != 1182:
        raise ValueError("Expected the 1,182-note melodic film arrangement")
    return result


def read_sample(path):
    rate, x = wavfile.read(path)
    if rate != RATE or x.shape != (96000, 2) or not np.isfinite(x).all():
        raise ValueError(f"Unexpected recording format for {path.name}")
    if np.issubdtype(x.dtype, np.integer):
        x = x / float(1 << (8 * x.itemsize - 1))
    return x


def prepare(read):
    bank = {}
    for role, roots in ROOTS.items():
        levels = []
        for k in roots:
            raw = read(role, k)[2400:72000]
            if not 1e-5 < abs(raw).max() < 10:
                raise ValueError(f"Missing or invalid audio for {role} {k}")
            x = filter_audio(raw, 10 if role == "bass" else 19)
            levels.append(rms(x[:frames(.21)]))
            bank[role, k] = x
        ref = np.median(levels)
        for k, level in zip(roots, levels):
            # Retain some key-to-key variation, but catch sample breakpoints.
            bank[role, k] *= np.clip((ref / level) ** .7, .58, 1.7) / ref
        print(role, "source dB", np.round(db(levels), 1), flush=True)
    return bank


def sustain(x, n):
    """Join correlated waveform periods with a power-corrected overlap."""
    if n <= len(x):
        return x[:n]
    # Search both channels jointly to keep the stereo image intact.
    fade = frames(.092)
    stop = len(x) - frames(.055)
    end = x[stop - fade:stop].astype(float)
    base = frames(.285)
    candidates = x[base:stop - frames(.405)].astype(float)
    dot = sum(signal.correlate(c, e, mode="valid", method="fft")
              for c, e in zip(candidates.T, end.T))
    energy = np.r_[0, np.cumsum(np.sum(candidates ** 2, axis=1))]
    power = energy[fade:] - energy[:-fade]
    coeff = dot / np.sqrt(power * np.sum(end ** 2) + 1e-12)
    best = np.argmax(coeff)
    start = base + best
    overlap = x[start:start + fade]
    r = np.clip(coeff[best], 0, 1)
    t = .5 - .5 * np.cos(np.linspace(0, np.pi, fade))[:, None]
    splice = (end * (1 - t) + overlap * t) / np.sqrt(1 - 2 * (1 - r) * t * (1 - t))
    splice = splice.astype(np.float32)
    body = np.concatenate([x[start + fade:stop - fade], splice])
    repeat = math.ceil((n - stop) / len(body))
    return np.concatenate([x[:stop - fade], splice, np.tile(body, (repeat, 1))])[:n]


def transpose(bank, role, key, cents, length):
    root = min(ROOTS[role], key=lambda k: abs(k - key))
    if abs(key - root) > 3:
        raise ValueError(f"Missing root near {role} {key}")
    sounding = root + REGISTER.get(role, 0)
    ratio = Fraction(2 ** ((sounding - key - cents / 100) / 12)).limit_denominator(800)
    source = sustain(bank[role, root], math.ceil(length / float(ratio)) + 32)
    return signal.resample_poly(source, ratio.numerator, ratio.denominator, axis=0)[:length]


def guitar_amp(x, channel, low):
    # Oversampled asymmetric drive followed by a cabinet midrange lift.
    drive = {2: .91, 3: .81, 4: .64, 10: .75}[channel]
    x += .27 * filter_audio(x, 1700)
    up = signal.resample_poly(x, 2, 1, axis=0)
    up = np.tanh(up * drive + .085) - np.tanh(.085)
    x = .16 * x + .84 * signal.resample_poly(up, 1, 2, axis=0)
    x += .21 * filter_audio(x, [1050, 3100], "bandpass", 1)
    return filter_audio(x, low * .82)


def channel_strip(c, bank, notes):
    role, target, low, high, release, width, cents, pan = STRIPS[c]
    x = np.zeros((LENGTH, 2), dtype=np.float32)
    tail = frames(release * .001)
    cache = {}
    for key in {k for _, _, k, _ in notes}:
        longest = max(b - a for a, b, k, _ in notes if k == key) + tail
        cache[key] = transpose(bank, role, key, cents, longest)
    for a, b, key, velocity in notes:
        available = min(LENGTH - b, tail)
        note = cache[key][:b - a + available].copy()
        attack = min(frames(.0013), len(note))
        note[:attack] *= np.sin(np.linspace(0, np.pi / 2, attack))[:, None] ** 2
        if available:
            t = np.linspace(0, 1, available)
            note[b - a:] *= (np.cos(t * np.pi / 2) ** 2 * np.exp(-1.5 * t))[:, None]
        x[a:b + available] += note * (velocity / 105) ** 1.42

    mid = x.mean(axis=1)
    side = (x[:, 0] - x[:, 1]) * (.5 * width)
    angle = (pan - 64) / 64 * math.pi / 4
    x[:, 0] = mid * (math.cos(angle) - math.sin(angle)) + side
    x[:, 1] = mid * (math.cos(angle) + math.sin(angle)) - side
    del mid, side

    x = filter_audio(x, low)
    if role == "guitar":
        x = guitar_amp(x, c, low)
    elif role == "bass":
        x = .75 * x + .27 * np.tanh(x * 1.28)
        x += .18 * filter_audio(x, 270)
    elif role == "lead":
        x = .76 * x + .29 * np.tanh(x * 1.35)
    x = filter_audio(x, high, "lowpass")

    # Control patch attacks above active RMS without flattening MIDI velocities.
    energy = uniform_filter1d(np.mean(x * x, axis=1), 2190)
    level = np.sqrt(np.maximum(energy, 1e-13))
    controls = level[::240]
    ref = np.percentile(controls[controls > 1e-5], 70)
    gain = np.minimum(1, (ref * 1.5 / np.maximum(1e-6, level)) ** .37)
    x *= uniform_filter1d(gain, 850)[:, None]
    x *= 10 ** (target / 20) / ref
    if c in (1, 6, 11):
        dry = x.copy()
        for shift, amount in [(7200, .13), (14400, .065), (21600, .032)]:
            x[shift:] += amount * dry[:-shift, ::-1]
    trim = np.clip(.75 * (REFERENCE_DB[c] - db(rms(x))), -3.5, 3.5)
    x *= 10 ** (trim / 20)
    print(f"{c:2d} {role:8s} {len(notes):3d} notes   RMS {db(rms(x)):6.2f} dBFS", flush=True)
    return x


def limit(x, ceiling):
    peak = maximum_filter1d(abs(x).max(axis=1), 1400)
    gain = uniform_filter1d(np.minimum(1, ceiling / (peak + 1e-9)), 701)
    return x * gain[:, None]


def master(bus):
    env = np.interp(np.arange(LENGTH) / RATE, *zip(*RIDES)).astype(np.float32)
    x = filter_audio(bus, 28)
    x = limit(np.tanh(x * 1.27) * env[:, None] * .8, .85)
    x *= .106 / rms(x)
    gains = np.ones(LENGTH, dtype=np.float32)
    start = [frames(at) for at, _ in SECTIONS] + [LENGTH]
    for a, b, (_, target) in zip(start, start[1:], SECTIONS):
        ratio = 10 ** (target / 20) / rms(x[a:b])
        gains[a:b] = np.clip(ratio ** .83, .68, 1.52)
    x *= uniform_filter1d(gains, frames(.44))[:, None]
    x *= .106 / rms(x)
    x = limit(x, .428)
    x[:240] *= np.linspace(0, 1, 240)[:, None]
    x[-2880:] *= np.linspace(1, 0, 2880)[:, None]
    return x.astype("<f4")


def encode(x, dest):
    if dest.suffix != ".mp3" or dest.exists():
        raise ValueError("Choose a new .mp3 output path")
    if not np.isfinite(x).all():
        raise ValueError("Invalid waveform")
    cmd = ["ffmpeg", "-nostdin", "-loglevel", "error"]
    subprocess.run(cmd + [
        "-n", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0",
        "-map_metadata", "-1", "-codec:a", "libmp3lame", "-b:a", "256k",
        "-write_xing", "1", str(dest),
    ], input=x.tobytes(), check=True)
    raw = subprocess.check_output(cmd + ["-i", str(dest), "-f", "f32le", "pipe:1"])
    pcm = np.frombuffer(raw, "<f4").reshape(-1, 2)
    if len(pcm) != LENGTH or not np.isfinite(pcm).all():
        raise ValueError("Incorrect decoder length or invalid audio")
    if abs(rms(pcm) - .1059) > .003 or abs(pcm).max() > .48:
        raise ValueError("Unexpected music stem level")
    print(f"{len(pcm)} frames, RMS {db(rms(pcm)):.2f} dBFS, peak {db(abs(pcm).max()):.2f} dBFS")


def render(notes, bank, output):
    bus = np.zeros((LENGTH, 2), dtype=np.float32)
    for c in STRIPS:
        bus += channel_strip(c, bank, notes[c])
    encode(master(bus), output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("score", type=Path)
    parser.add_argument("takes", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    notes = arrangement(args.score)
    bank = prepare(lambda role, k: read_sample(args.takes / f"{role}_{k}.wav"))
    render(notes, bank, args.output)


if __name__ == "__main__":
    main()
