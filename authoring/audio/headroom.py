"""Measure full-film summing headroom and timing with each of the two drum beds.

Run in the source root. Optional argument replaces only the music input.
Use the decoded files, not nominal MP3 packet lengths. The effects resampler
uses linear interpolation. This estimates levels going into the Web Audio
compressor, not a bit-exact capture of a specific browser's master output.
"""
from pathlib import Path
from subprocess import check_output
from math import pi, cos, sin
import base64
import json
import sys

import numpy as np

SR = 48000
LENGTH = 1345 * SR // 24


def decode(path, mono=False):
    args = ['ffmpeg', '-nostdin', '-v', 'error', '-i', str(path), '-ar', str(SR), '-f', 'f32le', '-']
    pcm = np.frombuffer(check_output(args), dtype='<f4')
    if not np.isfinite(pcm).all():
        raise ValueError(f'Invalid samples in {path}')
    if mono:
        return pcm
    if len(pcm) != 2 * LENGTH:
        raise ValueError(f'{path} must decode to {LENGTH} frames of stereo')
    return pcm.reshape((-1, 2))


def render_effects(events, seconds, sprites, wave):
    out = np.zeros((round(seconds * SR), 2), np.float32)
    for cue in events:
        delay, rate = cue['at'], cue.get('rate', 1.0)
        sound = sprites[cue['id']]
        pan = cue.get('pan', 0)
        assert 0 <= delay < seconds and rate > 0 and -1 <= pan <= 1
        duration = min(seconds - delay, cue.get('duration', seconds), sound['duration'] / rate)
        start = round(delay * SR)
        count = min(len(out) - start, round(duration * SR))
        offset = sound['start'] * SR + np.arange(count) * rate
        cursor = offset.astype(int)
        assert cursor[-1]+1 < len(wave)
        value = wave[cursor] + (wave[cursor + 1] - wave[cursor]) * (offset - cursor)
        edge = min(.004 * SR, count / 3)
        attack = np.minimum(np.arange(count), np.arange(count, 0, -1))
        value *= np.minimum(1, attack / edge) * cue.get('gain', 1)
        angle = (1 + pan) * pi / 4
        gains = (cos(angle), sin(angle)) if pan else (1, 1)
        out[start:start + count] += value[:, None] * gains
    return out


def measure(samples):
    peak = 20 * np.log10(np.max(np.abs(samples)))
    rms = 10 * np.log10(np.mean(samples * samples))
    high = np.mean(np.max(np.abs(samples), axis=1) >= 1) * 100
    return f'peak {peak:6.2f} dBFS   RMS {rms:6.2f} dBFS   above full scale {high:.5f}%'


def add_mastodon(cues, sprites, effects):
    """Append the exact voices and cut lists the film player generates."""
    js = """
      import {readFileSync} from 'node:fs'
      import {mastodonCues,mastodonRate,mastodonSounds} from './src/mastodon-cues.mjs'
      const {ninja}=JSON.parse(readFileSync('src/cues.json'))
      const sounds=Object.fromEntries(Object.entries(mastodonSounds()).map(
        ([id,data])=>[id,Buffer.from(data.buffer).toString('base64')]))
      console.log(JSON.stringify({cuts:mastodonCues(ninja),rate:mastodonRate,sounds}))
    """
    bank = json.loads(check_output(['node', '--input-type=module', '-e', js]))
    assert bank['rate'] == SR
    cues.update(bank['cuts'])
    for name, encoded in bank['sounds'].items():
        pcm = np.frombuffer(base64.b64decode(encoded), dtype=np.float32)
        assert np.isfinite(pcm).all()
        sprites[name] = {'start': len(effects) / SR, 'duration': len(pcm) / SR}
        effects = np.concatenate([effects, pcm, np.zeros(2, dtype=np.float32)])
    return effects


def main():
    music = decode(sys.argv[1] if len(sys.argv) > 1 else 'audio/music.mp3')
    drums = [(name, decode(f'audio/{name}.mp3')) for name in ['rock', 'amen']]
    effects = decode('audio/effects.mp3', mono=True)
    cues = json.loads(Path('src/cues.json').read_text())
    sprites = json.loads(Path('src/effects.json').read_text())
    effects = add_mastodon(cues, sprites, effects)
    print('Music'.ljust(26), measure(music))
    for film, events in cues.items():
        seconds = 32 if film == 'tiger' else LENGTH / SR
        layer = render_effects(events, seconds, sprites, effects)
        for name, bed in drums:
            mix = music[-len(layer):] + bed[-len(layer):] + layer
            print((film + ' / ' + name).ljust(26), measure(mix))


if __name__ == '__main__':
    main()
