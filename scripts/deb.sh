#!/usr/bin/env bash
set -euo pipefail
pkg="$(mktemp -d build/deb-XXXXXX)"
trap 'rm -rf -- "$pkg"' EXIT
mkdir -p "$pkg"/{DEBIAN,opt/siya,usr/bin,usr/share/applications,usr/share/icons/hicolor/512x512/apps}
cp -a release/Siya-linux-x64/. "$pkg/opt/siya/"
ln -s /opt/siya/siya "$pkg/usr/bin/siya"
cp apps/web/public/512.png "$pkg/usr/share/icons/hicolor/512x512/apps/siya.png"
cat > "$pkg/usr/share/applications/siya.desktop" <<'DESKTOP'
[Desktop Entry]
Name=Siya
Comment=Work with files offline
Type=Application
Exec=/opt/siya/siya
Icon=siya
Categories=Office;Utility;
Terminal=false
DESKTOP
cat > "$pkg/DEBIAN/control" <<'CONTROL'
Package: siya
Version: 0.2.0
Architecture: amd64
Maintainer: Siya contributors
Section: utils
Priority: optional
Depends: libc6, libgtk-3-0 | libgtk-3-0t64, libnss3, libxss1, libasound2 | libasound2t64, libgbm1, libnotify4, libxtst6, libx11-6, libdrm2, libatk-bridge2.0-0 | libatk-bridge2.0-0t64
Description: Offline document and image tools
CONTROL
chmod -R a+rX "$pkg"
chmod 4755 "$pkg/opt/siya/chrome-sandbox"
dpkg-deb -Zxz -z3 --root-owner-group --build "$pkg" release/Siya-Linux-amd64.deb
