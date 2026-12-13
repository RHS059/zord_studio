#!/bin/bash
# Run on a private build machine. Keep the plug-in, guest files, and renders outside dist.
set -euo pipefail
if [ "$#" -ne 5 ]; then
    echo "Usage: $0 runtime-root instrument.vst3 film.mid channel output.wav" >&2
    exit 2
fi
here="$(cd "$(dirname "$0")" && pwd)"
root="$(realpath "$1")"
instrument="$(realpath "$2")"
midi="$(realpath "$3")"
channel="$4"
out="$(realpath -m "$5")"
test -f "$instrument"
test -f "$midi"
test ! -e "$out"
job="$(mktemp -d)"
trap 'rm -rf -- "$job"' EXIT
cd "$job"
cp -r "$root/base" boot
mkdir -p boot/work
install -m755 "$here/guest-init.sh" boot/init
# The ordinary path only passes the single binary. For ZENOLOGY keep the
# adjacent bank data exactly where the processor expects it. Leave all other
# files, including uninstallers, out of the guest. No network, shared directory
# or persistent Wine profile is exposed.
extra=()
ram=512
limit=260
if [ "${instrument##*/}" = ZENOLOGY.vst3 ]; then
    bundle="${instrument%/*}"
    dest="resources/Roland Cloud/ZENOLOGY"
    mkdir -p "$dest"
    cp -- "$instrument" "$dest/"
    for part in Patch Script Fonts; do
        test -d "$bundle/$part" && test ! -L "$bundle/$part" || {
            echo "Missing ZENOLOGY resource folder $part" >&2
            exit 1
        }
        cp -rP -- "$bundle/$part" "$dest/"
    done
    if find resources ! -type f ! -type d -print -quit | grep -q .; then
        echo "Instrument resources must be regular files" >&2
        exit 1
    fi
    mksquashfs resources plugin.sq -quiet -noappend -no-progress -processors 1 -mem 32M -comp zstd -Xcompression-level 1
    rm -rf -- resources
    truncate -s840M swap.img
    extra=(-drive file=plugin.sq,format=raw,if=virtio,readonly=on -drive file=swap.img,format=raw,if=virtio)
    ram=615
    limit=1200
else
    cp "$instrument" boot/work/instrument.vst3
fi
python3 "$here/score_events.py" "$midi" "$channel" boot/work/score.txt
x86_64-w64-mingw32-g++-posix -Wall -O2 -static -std=c++17 -s -I"$root" \
    "$here/render.cpp" -o boot/work/render.exe -lole32 -luuid
(cd boot && find . -print0 | cpio --owner=0:0 -0 -H newc -o --quiet | gzip -1 >../initrd.gz)
truncate -s32M out.img
timeout "$limit" qemu-system-x86_64 -L "$root/tools/usr/share/qemu" \
    -bios "$root/tools/usr/share/seabios/bios-256k.bin" -nodefaults -no-user-config \
    -accel tcg,tb-size=28 -cpu max -m "${ram}M" -smp 2 -display none -no-reboot \
    -nic none -monitor none -serial stdio -kernel "$root"/kernel-root/boot/vmlinuz-* \
    -initrd initrd.gz -append 'console=ttyS0 panic=-1 quiet' \
    -drive "file=$root/small.sq,format=raw,if=virtio,readonly=on" \
    -drive file=out.img,format=raw,if=virtio "${extra[@]}" 2>&1 | tee guest.log
python3 "$here/finish.py" out.img guest.log "$out"
