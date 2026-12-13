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
mount -t squashfs -o ro /dev/vda /usr || { echo MOUNTFAIL;poweroff -f; }
export LANG=C HOME=/root WINEPREFIX=/root/wine WINELOADER=/usr/lib/wine/wine64 WINESERVER=/usr/lib/wine/wineserver64
export LD_LIBRARY_PATH=/usr/lib:/usr/lib/x86_64-linux-gnu:/usr/lib/x86_64-linux-gnu/wine/x86_64-unix
export WINEDLLPATH=/usr/lib/x86_64-linux-gnu/wine:/usr/lib/x86_64-linux-gnu/wine/x86_64-windows
export WINEDEBUG=-all,err+all DISPLAY=:1 WINEDLLOVERRIDES='mscoree,mshtml,winemenubuilder.exe='
if [ -b /dev/vdd ]; then
 # This is a fresh, guest-only scratch image, discarded at shutdown.
 mkswap /dev/vdd && swapon /dev/vdd || { echo 'Guest swap unavailable'; poweroff -f; }
fi
if [ -b /dev/vdc ]; then
 mkdir -p /assets
 mount -t squashfs -o ro /dev/vdc /assets || { echo 'Instrument disk unavailable'; poweroff -f; }
fi
echo 'Guest ready'
Xvfb :1 -screen 0 800x600x24 -nolisten tcp >/tmp/xlog 2>&1 &
cd /work
export WINEPATH="Z:\work"
wine64 --version
wine64 cmd /c ver
cp zlib1.dll /root/wine/drive_c/windows/system32/zlib1.dll
if [ -f '/assets/Roland Cloud/ZENOLOGY/ZENOLOGY.vst3' ]; then
 win=/root/wine/drive_c
 mkdir -p "$win/Program Files/Common Files/VST3/Roland"
 ln -s '/assets/Roland Cloud' "$win/Program Files/Roland Cloud"
 ln -s '/assets/Roland Cloud/ZENOLOGY' "$win/Program Files/Common Files/VST3/Roland/ZENOLOGY"
 ln -s '/assets/Roland Cloud/ZENOLOGY/ZENOLOGY.vst3' "$win/Program Files/Common Files/VST3/Roland/ZENOLOGY.vst3"
 export NINJA_INSTRUMENT='C:\Program Files\Roland Cloud\ZENOLOGY\ZENOLOGY.vst3'
fi
echo "Runtime initialized"
wine64 cmd /c ver
df -h /root
cat /tmp/xlog
if [ -f render.exe ];then
 status=0
 wine64 render.exe >host.log 2>host.err &
 render_pid=$!
 while kill -0 "$render_pid" 2>/dev/null; do
  sleep 4
  if [ -s host.log ]; then tail -1 host.log; fi
 done
 wait "$render_pid" || status=$?
 echo "Host status $status"
 cat host.log
 tail -c 800 host.err
 echo
 if [ "$status" = 0 ] && [ -s result.raw ];then
  if dd if=result.raw of=/dev/vdb bs=65536 && sync; then
   echo "Length $(wc -c <result.raw)"
  fi
 fi
fi
echo FINISHED
poweroff -f
