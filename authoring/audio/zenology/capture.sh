#!/bin/bash
# Run in a private session folder. Nothing from this folder belongs in dist.
set -euo pipefail
if [ "$#" -ne 3 ]; then
    echo "Usage: capture.sh runtime-root ZENOLOGY.vst3 new-work-folder" >&2
    exit 2
fi
src="$(cd "$(dirname "$0")" && pwd)"
root="$(realpath "$1")"
instrument="$(realpath "$2")"
test -f "$instrument"
test "${instrument##*/}" = ZENOLOGY.vst3
vendor="${instrument%/*}"
mkdir -m700 -- "$3"
cd "$3"
work="$(mktemp -d "$PWD/guest.XXXXXXXX")"
trap 'rm -rf -- "$work"; rm -f -- controls.in controls.out' EXIT
mkfifo -m600 controls.in controls.out
cp -a -- "$root/base" "$work/boot"
install -m755 "$src/capture-init.sh" "$work/boot/init"
dest="$work/source/Roland Cloud/ZENOLOGY"
mkdir -p "$dest"
cp -- "$instrument" "$dest/"
for folder in Patch Script Fonts; do
    test -d "$vendor/$folder"
    test ! -L "$vendor/$folder"
    cp -rP -- "$vendor/$folder" "$dest/"
done
if find "$work/source" ! -type f ! -type d -print -quit | grep -q .; then
    echo 'Instrument resources must be regular files' >&2
    exit 1
fi
mksquashfs "$work/source" "$work/plug.sq" -quiet -noappend -no-progress -processors 1 -mem 32M -comp zstd -Xcompression-level 1
rm -rf -- "$work/source"
x86_64-w64-mingw32-g++-posix -Wall -O2 -static -std=c++17 -s -I"$root" \
    "$src/capture.cpp" -o "$work/boot/work/render.exe" -lole32 -luuid -lgdi32
(cd "$work/boot" && find . -print0 | cpio --owner=0:0 -0 -H newc -o --quiet | gzip -1 >../boot.gz)
truncate -s96M output.img
truncate -s840M "$work/swap.img"
timeout 2400 qemu-system-x86_64 -L "$root/tools/usr/share/qemu" \
    -bios "$root/tools/usr/share/seabios/bios-256k.bin" -nodefaults -no-user-config \
    -accel tcg,tb-size=28 -cpu max -m 615M -smp 2 -display none -no-reboot \
    -nic none -monitor none -serial stdio -chardev pipe,id=keys,path=controls -serial chardev:keys \
    -kernel "$root"/kernel-root/boot/vmlinuz-* -initrd "$work/boot.gz" \
    -append 'console=ttyS0 panic=-1 quiet' \
    -drive "file=$root/small.sq,format=raw,if=virtio,readonly=on" \
    -drive file=output.img,format=raw,if=virtio \
    -drive "file=$work/plug.sq,format=raw,if=virtio,readonly=on" \
    -drive "file=$work/swap.img,format=raw,if=virtio" >capture.log 2>&1
