#!/bin/bash
# Run in a fresh runtime folder with Debian binaries under tools/usr, a
# matching kernel in kernel-root, and the Steinberg pluginterfaces headers.
set -euo pipefail
export PATH="$PWD/tools/usr/bin:$PATH"
export LD_LIBRARY_PATH="$PWD/tools/usr/lib/x86_64-linux-gnu"
wine=tools/usr/lib/x86_64-linux-gnu/wine
test -x tools/usr/bin/busybox
test -f "$wine/x86_64-windows/zlib1.dll"
test -f pluginterfaces/base/funknown.h
test ! -e base && test ! -e small.sq || exit 2
mkdir -p base/{bin,sbin,proc,sys,dev,usr,lib64,etc,tmp,var,root,run,home,work}
cp tools/usr/bin/busybox base/bin/
ln -s busybox base/bin/sh
ln -s usr/lib base/lib
ld=ld-linux-x86-64.so.2
ln -s "/usr/lib/$ld" "base/lib64/$ld"
for mod in virtio_blk squashfs; do
    xzcat "$(find kernel-root -name "$mod.ko.xz" -print -quit)" >"base/$mod.ko"
done
cp -rL /etc/fonts base/etc/
printf 'root:x:0:0:root:/root:/bin/sh\n' >base/etc/passwd
printf 'root:x:0:\n' >base/etc/group
printf '127.0.0.1 localhost\n' >base/etc/hosts
cp "$wine/x86_64-windows/zlib1.dll" base/work/
# Use stripped copies of Debian's Wine runtime to keep its first-run prefix small.
tree="$(mktemp -d)"
trap 'rm -rf -- "$tree"' EXIT
win="$tree/lib/x86_64-linux-gnu/wine/x86_64-windows"
mkdir -p "$tree"/{bin,lib,share/fonts} "$win"
cp -ar tools/usr/lib/wine "$tree/lib/"
cp -ar "$wine/x86_64-unix" "$tree/lib/x86_64-linux-gnu/wine/"
for f in "$wine"/x86_64-windows/*; do
    target="$win/${f##*/}"
    x86_64-w64-mingw32-strip -g "$f" -o "$target" 2>/dev/null || cp -L "$f" "$target"
done
cp -ar tools/usr/share/{wine,X11} "$tree/share/"
cp -a tools/usr/bin/{Xvfb,xkbcomp} "$tree/bin/"
cp -rL /usr/share/fonts/truetype/dejavu "$tree/share/fonts/"
libs=(/usr/lib/x86_64-linux-gnu/lib{X11,Xcomposite,Xext,Xfixes,Xrender,Xrandr,Xcursor,Xi,Xinerama,Xau,Xdmcp,fontconfig,freetype,gnutls}.so.*)
while read -r f; do
    test -f "$f" && cp -nL "$f" "$tree/lib/"
done < <(ldd "$wine"/x86_64-unix/*.so "$tree"/lib/wine/wine*64 "$tree"/bin/* "${libs[@]}" 2>/dev/null | awk '/=> \//{print $3}' | sort -u)
for f in /lib64/$ld "${libs[@]}";do
    if test -f "$f";then cp -nL "$f" "$tree/lib/";fi
done
mksquashfs "$tree" small.sq -quiet -noappend -no-progress -processors 2 -mem 64M -comp zstd -Xcompression-level 2
