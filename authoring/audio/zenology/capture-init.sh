#!/bin/sh
export PATH=/bin:/sbin:/usr/bin:/usr/lib/wine
/bin/busybox --install -s /bin
mount -t proc proc /proc
mount -t sysfs sysfs /sys
mount -t devtmpfs devtmpfs /dev
mount -t tmpfs -o size=900m tmpfs /root
mkdir -p /dev/shm /dev/pts /var/cache /var/lib/xkb /var/log /var/tmp /tmp/.X11-unix
mount -t devpts devpts /dev/pts
insmod /virtio_blk.ko
insmod /squashfs.ko
sleep .2
mkswap /dev/vdd && swapon /dev/vdd || { echo SWAPFAIL; poweroff -f; }
mount -t squashfs -o ro /dev/vda /usr || { echo MOUNTFAIL;poweroff -f; }
export LANG=C HOME=/root WINEPREFIX=/root/wine WINELOADER=/usr/lib/wine/wine64 WINESERVER=/usr/lib/wine/wineserver64
export LD_LIBRARY_PATH=/usr/lib:/usr/lib/x86_64-linux-gnu:/usr/lib/x86_64-linux-gnu/wine/x86_64-unix
export WINEDLLPATH=/usr/lib/x86_64-linux-gnu/wine:/usr/lib/x86_64-linux-gnu/wine/x86_64-windows
export WINEDEBUG=-all,err+all DISPLAY=:1 WINEDLLOVERRIDES='mscoree,mshtml,winemenubuilder.exe='
mkdir -p /assets
mount -t squashfs -o ro /dev/vdc /assets || { echo plugin-data-failed; poweroff -f; }
echo 'Guest ready'
Xvfb :1 -screen 0 1440x945x24 -nolisten tcp >/tmp/xlog 2>&1 &
cd /work
export WINEPATH="Z:\work"
wine64 --version
wine64 cmd /c ver
cp zlib1.dll /root/wine/drive_c/windows/system32/zlib1.dll
echo "Runtime initialized"
wine64 cmd /c ver
cat /tmp/xlog
root=/root/wine/drive_c
mkdir -p "$root/Program Files/Common Files/VST3/Roland"
ln -s /assets/'Roland Cloud' "$root/Program Files/Roland Cloud"
ln -s /assets/'Roland Cloud'/ZENOLOGY "$root/Program Files/Common Files/VST3/Roland/ZENOLOGY"
ln -s /assets/'Roland Cloud'/ZENOLOGY/ZENOLOGY.vst3 "$root/Program Files/Common Files/VST3/Roland/ZENOLOGY.vst3"
# Read numeric instrument controls from the dedicated, guest-only serial port.
touch controls.txt
stty -F /dev/ttyS1 115200 raw -echo || { echo 'Serial controls unavailable'; poweroff -f; }
(while IFS= read -r action; do
 printf '%s\n' "$action" >>controls.txt
 echo "Received music control"
done </dev/ttyS1) &
status=0
wine64 render.exe >host.log 2>host.err &
pid=$!
while kill -0 $pid 2>/dev/null; do
 sleep 1
 if [ -s editor.raw ];then
   dd if=editor.raw of=/dev/vdb bs=65536 conv=notrunc 2>/dev/null && sync && rm -f editor.raw && echo 'New editor capture'
 fi
 for f in note*.raw;do
  [ -s "$f" ] || continue
  n="${f#note}"
  n="${n%.raw}"
  case "$n" in *[!0-9]*) continue;; esac
  [ "$n" -ge 1 ] && [ "$n" -lt 80 ] || continue
  dd if="$f" of=/dev/vdb bs=65536 seek="$(((8+n)*16))" conv=notrunc 2>/dev/null && sync && rm -f "$f" && echo "Exported note $n"
 done
 tail -1 host.log
 if grep -q 'WineDbg attached' host.log; then tail -3 host.err;poweroff -f;fi
done
wait $pid || status=$?
echo "host status $status"
tail -6 host.log
tail -2 host.err
echo FINISHED
poweroff -f
