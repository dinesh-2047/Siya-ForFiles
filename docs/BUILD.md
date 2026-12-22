# Offline applications · 0.2.0 preview

Start from the repository root with Node 24, npm and curl. Run `npm ci` and `npm run build:app` before packaging. This downloads build dependencies and verifies the local speech model. For a disconnected rebuild, prepare the model first with `npm run voice -- /path/to/vosk-model-small-en-us-0.15.zip` and cache npm and Electron downloads. An optional `ELECTRON_ZIP_DIR` can contain official Electron 45.8.2 archives named electron-v45.8.2-PLATFORM-ARCH.zip. Verify those against the upstream SHASUMS256.txt.

The packaging scripts embed `apps/web/out` into the applications. No Vercel deployment, Node installation, local server or account is required at runtime. In Voice setup, **Install offline English** activates a private copy of the bundled model. Removing that copy leaves the original bundled file intact. Each application has its own local preferences and optional drafts.

## Desktop

| Target | Package command and build tools | Installation |
| --- | --- | --- |
| Windows 10/11 x64 | `npm run package:windows` with MinGW-w64 GCC and NSIS 3. Set MINGW_CC and MAKENSIS for nonstandard executable paths. Can cross-build on Linux. | Run Siya-Windows-x64-Setup.exe. It installs under the current user's Programs directory with Start and desktop shortcuts. Quit an existing instance before updating or uninstalling. |
| Apple silicon and Intel Mac | `npm run package:macos` with Bash and Xcode tools on macOS or rcodesign and zip on Linux. Use RCODESIGN for a custom path. | Pick Siya-Mac-arm64.zip for Apple silicon or Siya-Mac-x64.zip for Intel. Extract the ZIP and move Siya.app to Applications. |
| Debian/Ubuntu amd64 | `npm run package:linux` with Bash and dpkg-deb. | Run `sudo apt install ./Siya-Linux-amd64.deb` and open Siya from Applications. Install any missing desktop libraries before going offline. |

All outputs go to `release/`. Windows Setup is unsigned. Mac builds use ad hoc signing and lack Apple notarization. OS security checks may block installation. Keep system protection enabled. Obtain a trusted build or compile from reviewed source if blocked.

**Controls.** Launch into Orbit. Use the center to add files, or drop them onto the wheel. Lock requests always-on-top. Drag the top grip while unlocked. Use Expand for Studio and Minimize for a badge. Close on Orbit hides the window while preserving work. The tray or menu bar opens each view and can stop the microphone. Launch Siya again if the tray is unavailable. Quit ends the session, so save important work first.

In Settings register a global keyboard shortcut or enable the optional Windows Ctrl + middle click helper. The helper polls only Control and the middle mouse button, never consumes the gesture and stops on disable or quit. A very short click may be missed. Double-space works inside Siya. Login launch is available on Windows and macOS. Window placement, transparency and shortcuts depend on compositor support, especially on Wayland.

## Android

Use Bash, zip, a JDK, Android SDK platform 35 and Build Tools 35.0.0. Set ANDROID_HOME or provide BUILD_TOOLS and ANDROID_JAR. ECJ_JAR optionally selects Eclipse Java compilation. Prepare a private signing key outside the checkout and keep a secure backup for updates.

```sh
export SIYA_KEYSTORE="$HOME/siya.p12"
read -r -s -p "Signing password " SIYA_STOREPASS
export SIYA_STOREPASS
# Only for the first build with a new key
keytool -genkeypair -keystore "$SIYA_KEYSTORE" -alias siya -storepass:env SIYA_STOREPASS -storetype PKCS12 -keyalg RSA -keysize 3072 -validity 10500 -dname "CN=Siya"
npm run package:android
unset SIYA_STOREPASS
```

Open Siya-Android.apk on Android 8+ with a current Android System WebView. The local preview has a test signature. A build signed by another key cannot replace it in place. Export work before changing signatures. The app opens Android's document picker and Create Document sheet. It requests microphone access on demand. No Internet permission or all-files permission is declared. Providers selected by the user may sync files independently. Select a local folder for offline use.

## iPhone and iPad

The website only contains downloads and documentation. There is no signed IPA in the preview. The iOS source target embeds the offline tool bundle and requires Apple signing.

Extract the [prepared Xcode project](https://github.com/dinesh-2047/Siya-ForFiles/releases/download/v0.2.1-ios-preview/Siya-iOS-Xcode.zip), or run `npm ci` and `npm run package:ios` from source to populate `build/Siya-iOS`. Open `Siya.xcodeproj` on a Mac with Xcode. Select your team and a unique identifier under Signing & Capabilities. Choose an iOS 17+ device or simulator and run. The SwiftUI app loads its tools from the bundled web folder and exports copies with the native Files picker. [More about the Xcode project](../apps/ios/README.md).

The alternate Tauri 2 project remains under apps/native. Follow the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) with stable Rust. Run `npm run native -- dev` or `npm run native -- build` on a desktop host. To experiment with Tauri on iOS, use macOS, Xcode, CocoaPods and Rust iOS targets, then `node scripts/mobile.mjs ios`, configure the development team and run `npm run native -- ios build`. Generated projects are local and ignored.
