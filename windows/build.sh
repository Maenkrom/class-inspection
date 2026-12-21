#!/bin/sh
# Χτίσιμο ClassInspection_Windows_v<έκδοση>.exe (Linux, clang/lld-link/llvm-rc 18).
# Χρήση (από τον φάκελο windows/): ./build.sh 1.11 ../dist/ClassInspection_v1.11.html ../out
set -e
V=${1:?έκδοση}; HTML=${2:?html}; OUT=${3:-.}
cd "$(dirname "$0")"
LLVM_SUFFIX=${LLVM_SUFFIX:-}
command -v llvm-rc >/dev/null 2>&1 || LLVM_SUFFIX=-18
# x.y[.z] -> x.y.z.0 και x,y,z,0
V4=$(echo "$V.0.0.0" | cut -d. -f1-4); VC=$(echo "$V4" | tr . ,)
sed "s/@V4@/$V4/g" app.manifest > app.manifest.out
sed "s/@V4@/$V4/g; s/@VC@/$VC/g; s/@V@/$V/g" app.rc > app.out.rc
sed "s/__LVER__/$V/" ClassInspection-Launcher.ps1 > launcher.ps1.out
cp "$HTML" builtin.html.out
for l in kernel32 user32; do llvm-dlltool$LLVM_SUFFIX -m i386 -k -d $l.def -l $l.lib; done
llvm-rc$LLVM_SUFFIX -no-preprocess -C 65001 -FO app.res app.out.rc
clang --target=i686-pc-windows-msvc -Os -ffreestanding -fno-builtin -fno-stack-protector -mno-stack-arg-probe -Wall -c launcher.c -o launcher.obj
lld-link /nologo /entry:start /subsystem:windows,6.0 /nodefaultlib /dynamicbase /nxcompat /largeaddressaware /opt:ref /out:"$OUT/ClassInspection_Windows_v$V.exe" launcher.obj app.res kernel32.lib user32.lib
rm -f app.manifest.out app.out.rc launcher.ps1.out builtin.html.out app.res launcher.obj kernel32.lib user32.lib kernel32.exp user32.exp
echo "OK $OUT/ClassInspection_Windows_v$V.exe"
