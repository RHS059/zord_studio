# ZENOLOGY score session

This optional Windows VST3 host uses the synth's own editor to choose sounds and renders short, pitched passages for arranging the Ninja score. It uses the offline runtime described in the parent audio README. Use a private working directory outside the site and a trusted, authorized installation. Keep the synth, resource folders, session folder, instrument screenshots, temporary note captures, and local arrangement files private. The player only needs the mixed musical bed.

The launcher gives QEMU two read-only images containing the guest runtime and the selected instrument with its Patch, Script and Fonts folders. It uses a disposable Wine prefix and temporary swap disk. There is no guest network adapter. The editor opens on a private Xvfb display. A dedicated serial channel accepts numeric mouse and musical controls. The guest exports a preview and stereo PCM through an output disk. No account setup or installer runs here.

## Running a session

The dependencies are those of the parent host plus Pillow. Allow at least 1.5 GiB of free temporary disk space. The session path must be new. In the first terminal, run the launcher with the absolute paths for the prepared runtime, installed x64 instrument and a private session directory.

```sh
bash "$tools/capture.sh" "$runtime" "$vendor/Roland Cloud/ZENOLOGY/ZENOLOGY.vst3" "$session"
```

In a second terminal, enter the session directory and wait for the first editor image.

```sh
cd "$session"
python3 "$tools/take.py" screen
```

The guest opens Browse in the default compact 1440 × 945 desktop. If Browse is closed, use a click on the visible Browse tab. Each click returns a new screenshot. Check the selected bank, category and tone on the left before capturing. The coordinates below are for the observed editor size and initial factory ordering. Use the displayed positions if another installation differs. Run each command separately and wait for the updated image before the next action.

```sh
python3 "$tools/take.py" click 661 101
python3 "$tools/take.py" take bass 1 26 30 34 38 42
python3 "$tools/take.py" click 659 154
python3 "$tools/take.py" take lead 6 52 57 62 67 72
python3 "$tools/take.py" click 659 83
python3 "$tools/take.py" take brass 11 40 45 50 55 60 65 70
python3 "$tools/take.py" click 659 487
python3 "$tools/take.py" take harmony 18 47 52 57 62 67 72
python3 "$tools/take.py" click 357 485
```

In the Dist.Guitar category, select the second filtered row and verify PRST_A 139 Dist Guitar 2. The other four parts use Bit Subby, Fat Mask Lead, Bit Brass and Juno Poly Stack, in order of capture. Finish only after the last take and screenshot are complete.

```sh
python3 "$tools/take.py" click 658 83
python3 "$tools/take.py" take guitar 24 40 45 50 55 60 65 70 74
python3 "$tools/take.py" finish
```

The first number after the role is a starting disk slot. Each successive MIDI pitch uses the following slot. The guest accepts 79 slots. The helper writes stereo 32-bit float WAVs in the session's takes directory and refuses to overwrite earlier notes. Each file contains 96,000 frames at 48 kHz. The note starts at frame 2,400 and releases at frame 72,000 at velocity 105. The audio processor receives all-sound-off and all-notes-off controls before each new pitch. Short residual effect tails can remain. Check tuning and leading silence before arranging. PRST_A 003 Bit Subby plays one octave below the MIDI pitch and needs octave compensation in the score.

The output disk and editor previews remain in the private session directory after shutdown. The launcher removes the guest resources, local FIFO controls and swap image on exit. Delete the temporary session outputs after verifying the final musical mix.

## Rendering the music stem

The parent folder contains the offline renderer. Run it with the original Power-Rangers.mid arrangement at 200 BPM, the private capture folder and a fresh output path. It requires NumPy, SciPy, mido and FFmpeg with libmp3lame.

```sh
python3 "$tools/../render_music.py" "$score/Power-Rangers.mid" "$session/takes" "$session/music.mp3"
```

The render uses the 11 melodic tracks, applies the bass register correction, and matches the original section levels. It produces 2,690,000 stereo frames at 48 kHz. From the site source root, check all five films against both drum choices with the existing effects.

```sh
python3 authoring/audio/headroom.py "$session/music.mp3"
```

Use only the checked MP3 for audio/music.mp3. Keep both drum beds and all effect triggers separate.
