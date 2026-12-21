#!/usr/bin/env bash
set -euo pipefail
arch="${1:?Specify arm64 or x64}"
cd "release/Siya-darwin-$arch"
if [[ "$(uname)" == Darwin ]];then
 codesign --force --deep --sign - Siya.app
 codesign --verify --deep --strict Siya.app
 ditto -c -k --keepParent Siya.app "../Siya-Mac-$arch.zip"
else
 "${RCODESIGN:-rcodesign}" sign Siya.app
 zip -qry "../Siya-Mac-$arch.zip" Siya.app LICENSE LICENSES.chromium.html
fi
