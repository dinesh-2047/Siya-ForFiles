#!/usr/bin/env bash
set -euo pipefail
# Run from the project root after generating apps/web/out/ with npm run build:app.
sdk="${ANDROID_HOME:-$HOME/Android/Sdk}"
tools="${BUILD_TOOLS:-$sdk/build-tools/35.0.0}"
api="${ANDROID_JAR:-$sdk/platforms/android-35/android.jar}"
: "${SIYA_KEYSTORE:?Set SIYA_KEYSTORE to your private PKCS12 file}"
: "${SIYA_STOREPASS:?Set SIYA_STOREPASS to your signing password}"
test -f apps/web/out/index.html
mkdir -p build release
temp="$(mktemp -d "$PWD/build/android-XXXXXX")"
trap 'rm -rf -- "$temp"' EXIT
cp -R apps/android/res "$temp/res"
mkdir -p "$temp/res/drawable-nodpi"
cp apps/web/public/512.png "$temp/res/drawable-nodpi/icon.png"
mkdir -p "$temp/classes" "$temp/dex" "$temp/assets"
cp -R apps/web/out "$temp/assets/web"
"$tools/aapt2" compile --dir "$temp/res" -o "$temp/resources.zip"
"$tools/aapt2" link -o "$temp/base.apk" --manifest apps/android/AndroidManifest.xml -I "$api" "$temp/resources.zip"
# Add assets via zip because aapt may otherwise exclude Next's _next directory.
(cd "$temp" && zip -qr base.apk assets)
if test -n "${ECJ_JAR:-}"; then
 java -jar "$ECJ_JAR" -proc:none -1.8 -bootclasspath "$api:$tools/core-lambda-stubs.jar" -d "$temp/classes" apps/android/MainActivity.java
else
 javac -source 8 -target 8 -bootclasspath "$api:$tools/core-lambda-stubs.jar" -d "$temp/classes" apps/android/MainActivity.java
fi
"$tools/d8" --min-api 26 --lib "$api" --output "$temp/dex" "$temp"/classes/app/siya/local/*.class
(cd "$temp/dex" && zip -q ../base.apk classes.dex)
"$tools/zipalign" -f 4 "$temp/base.apk" "$temp/aligned.apk"
"$tools/apksigner" sign --ks "$SIYA_KEYSTORE" --ks-key-alias siya --ks-pass env:SIYA_STOREPASS --out release/Siya-Android.apk "$temp/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs release/Siya-Android.apk
