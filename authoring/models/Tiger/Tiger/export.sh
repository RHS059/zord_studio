#!/bin/bash
# Rebuild a selected edition or all three with Blender 4.3.2.
set -euo pipefail
cd "$(dirname "$0")"
if [ "$#" = 0 ]; then set -- Classic Enamel Modern; fi
for e in "$@"; do
    case "$e" in Classic|Enamel|Modern) ;; *) echo "Expected Classic, Enamel or Modern";exit 1;; esac
    blender -b -t 3 --python-exit-code 1 -P build.py -- "$e"
done
