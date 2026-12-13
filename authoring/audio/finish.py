"""Read the stereo float capture and reject incomplete or silent renders."""
from pathlib import Path
import argparse
import numpy as np
from scipy.io import wavfile
from score_events import SAMPLES, RATE

def read_render(path, log):
    size = SAMPLES * 2 * 4
    lines = log.read_text(encoding='utf-8', errors='replace').splitlines()
    # A Wine diagnostic without a newline may precede the transfer marker.
    if not any(line.endswith(f"Length {size}") for line in lines) or "FINISHED" not in lines:
        raise ValueError("Incomplete guest render")
    data = np.fromfile(path, dtype='<f4', count=2*SAMPLES).reshape((SAMPLES, 2))
    if not np.isfinite(data).all() or np.abs(data).max() <= 1e-6:
        raise ValueError("No usable audio in guest output")
    return data

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('image', type=Path)
    p.add_argument('log', type=Path)
    p.add_argument('output', type=Path)
    args = p.parse_args()
    data = read_render(args.image, args.log)
    wavfile.write(args.output, RATE, data)
    print(f"{len(data)} frames, peak {np.abs(data).max():.6g}, first signal {np.nonzero(np.abs(data)>1e-6)[0][0]}")
