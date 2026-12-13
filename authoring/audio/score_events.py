"""Prepare a melodic stem for Ninja's fixed 24 fps, 200 BPM sequence."""
from fractions import Fraction
from pathlib import Path
import argparse
import mido

RATE = 48000
SAMPLES = RATE * 1345 // 24
TEMPO = 300000  # microseconds per quarter note


def collect(path, channel):
    if channel == 9:
        raise ValueError("Drums are mixed separately")
    mid = mido.MidiFile(path)
    ticks = 0
    events = []
    tempo = None
    for message in mido.merge_tracks(mid.tracks):
        ticks += message.time
        if message.type == "set_tempo":
            tempo = message.tempo
            if tempo != TEMPO:
                raise ValueError("Only the 200 BPM film arrangement is supported")
        if message.type not in ("note_on", "note_off") or message.channel != channel:
            continue
        if tempo is None:
            raise ValueError("Missing tempo marker before first note")
        sample = round(Fraction(ticks * TEMPO * RATE, mid.ticks_per_beat * 1_000_000))
        if sample >= SAMPLES:
            break
        events.append((sample, message.note, message.velocity if message.type == "note_on" else 0))
    if not events:
        raise ValueError("No notes on selected channel")
    return events


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("channel", type=int, choices=range(16), help="Zero-based MIDI channel")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    notes = collect(args.source, args.channel)
    with args.output.open("w", encoding="ascii") as sink:
        print(SAMPLES, file=sink)
        for entry in notes:
            print(*entry, file=sink)
