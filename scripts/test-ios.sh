#!/bin/bash
set -euo pipefail
cd build/Siya-iOS
bundle=app.siya.forfiles
device=$(xcrun simctl list devices available -j | python3 -c 'import sys,json; print(next(d["udid"] for runtime, devices in sorted(json.load(sys.stdin)["devices"].items(),reverse=True) if "iOS" in runtime for d in devices if d["name"].startswith("iPhone")))')
xcrun simctl boot "$device"
xcodebuild -quiet -project Siya.xcodeproj -target Siya -sdk iphonesimulator -configuration Release CONFIGURATION_BUILD_DIR="$PWD/simulator" CODE_SIGNING_ALLOWED=NO build
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" simulator/Siya.app
xcrun simctl launch "$device" "$bundle" --verify-offline
dir=$(xcrun simctl get_app_container "$device" "$bundle" data)
for attempt in {1..120}; do
  if [[ -f "$dir/tmp/smoke.txt" ]]; then break; fi
  sleep 1
done
xcrun simctl io "$device" screenshot ../ios.png
cat "$dir/tmp/smoke.txt"
grep -q offline-merge-ok "$dir/tmp/smoke.txt"
xcodebuild -quiet -project Siya.xcodeproj -target Siya -sdk iphoneos -configuration Release CONFIGURATION_BUILD_DIR="$PWD/iphone" CODE_SIGNING_ALLOWED=NO build
