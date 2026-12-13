"""Local controls for the offline instrument guest. Run from the capture session directory."""
from pathlib import Path
import argparse
import os
import re
import struct
import time

import numpy as np
from PIL import Image
from scipy.io import wavfile

LOG = Path('capture.log')
IMAGE = Path('output.img')
VIEW = 'New editor capture'


def log_lines():
    if not LOG.exists():
        return []
    return LOG.read_text(errors='replace').splitlines()


def wait_for(check, seconds=300):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        lines = log_lines()
        if check(lines):
            return
        if 'FINISHED' in lines:
            raise RuntimeError('Guest ended before the requested result')
        time.sleep(0.5)
    raise TimeoutError('Check guest progress in capture.log')


def send(*numbers):
    payload = (' '.join(map(str, numbers)) + '\n').encode('ascii')
    if not re.fullmatch(rb'[0-9 -]{1,240}\n', payload):
        raise ValueError('Music controls must be numeric')
    fd = os.open('controls.in', os.O_WRONLY | os.O_NONBLOCK)
    try:
        if os.write(fd, payload) != len(payload):
            raise OSError('Incomplete control message')
    finally:
        os.close(fd)


def screen():
    wait_for(lambda lines: VIEW in lines)
    index = log_lines().count(VIEW)
    with IMAGE.open('rb') as source:
        width, height = struct.unpack('<II', source.read(8))
        if (width, height) != (1440, 945):
            raise ValueError('Unexpected guest screen dimensions')
        raw = source.read(width * height * 4)
    out = Path(f'editor_{index:03d}.png')
    Image.frombytes('RGB', (width, height), raw, 'raw', 'BGRX').save(out)
    print(out)


def update(*numbers):
    previous = log_lines().count(VIEW)
    send(*numbers)
    wait_for(lambda lines: lines.count(VIEW) > previous)
    screen()


def save_audio(role, slot, keys):
    for offset, note in enumerate(keys):
        current = slot + offset
        wait_for(lambda lines: f'Exported note {current}' in lines)
        start = (8 + current) * 1024 * 1024
        x = np.fromfile(IMAGE, dtype='<f4', offset=start, count=192000).reshape(96000, 2)
        if not np.isfinite(x).all() or np.max(np.abs(x)) < 1e-6:
            raise ValueError(f'Invalid note signal for slot {current}')
        out = Path('takes') / f'{role}_{note}.wav'
        out.parent.mkdir(exist_ok=True)
        if out.exists():
            raise FileExistsError(out)
        tmp = out.with_suffix('.tmp')
        wavfile.write(tmp, 48000, x)
        tmp.rename(out)
        print(out, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('screen')
    commands.add_parser('finish')
    click = commands.add_parser('click')
    click.add_argument('x', type=int)
    click.add_argument('y', type=int)
    take = commands.add_parser('take')
    take.add_argument('role', choices=['bass', 'lead', 'guitar', 'brass', 'harmony'])
    take.add_argument('slot', type=int)
    take.add_argument('notes', type=int, nargs='+')
    args = parser.parse_args()
    if args.command == 'finish':
        send(9)
        return
    if args.command == 'screen':
        screen()
        return
    if args.command == 'click':
        if not 0 <= args.x < 1440 or not 0 <= args.y < 945:
            parser.error('Use coordinates from the 1440 by 945 guest view')
        update(1, args.x, args.y)
        return
    if not 1 <= args.slot <= 80 - len(args.notes) or len(args.notes) > 12:
        parser.error('Use 1 to 12 notes with consecutive slots within 1 to 79')
    if any(not 1 <= note <= 125 for note in args.notes):
        parser.error('MIDI pitch must be between 1 and 125')
    lines = log_lines()
    for index in range(args.slot, args.slot + len(args.notes)):
        if f'Exported note {index}' in lines:
            raise ValueError(f'Use a new slot. Slot {index} already contains audio.')
    previous = lines.count(VIEW)
    send(3, args.slot, *args.notes)
    save_audio(args.role, args.slot, args.notes)
    wait_for(lambda lines: lines.count(VIEW) > previous)
    screen()


if __name__ == '__main__':
    main()
