#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out modern tests
export OPENBLAS_NUM_THREADS=1
blender -b -t 3 -noaudio --python-exit-code 1 -P build.py -- "$@"
blender -b -t 3 -noaudio --python-exit-code 1 -P pose.py -- master "$@"

# Preserve Surface coordinates and place the native 4K bake in Atlas4K.
if [[ " $* " == *" modern "* ]]; then
    mkdir -p ../Ninja4K
    blender -b -t 2 modern/Ninja-Modern.blend --python-exit-code 1 -P atlas_charts.py -- ../Ninja4K
    python3 atlas_4k.py ../Ninja4K
    python3 atlas_export.py modern modern ../Ninja4K
    blender -b -t 2 modern/Ninja-Modern.blend --python-exit-code 1 -P atlas_blend.py -- ../Ninja4K modern/Ninja-Modern.blend
fi
