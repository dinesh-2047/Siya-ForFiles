# Packaging Siya

The root npm lockfile and apps/native/Cargo.lock pin the tested dependency graph. Use Node 24, npm 11 and stable Rust. Tested with rustc 1.100.1, the Windows GNU target and MinGW GCC 14. The Tauri 2 CLI runs in apps/native via `npm run native -- <command>`. For desktop development use `npm run native -- dev`. Web assets are always the same Next static export.

Follow the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for the host. Run `npm ci` from the repository root before these steps.

| Target | Build steps | Runtime requirements and limits |
| --- | --- | --- |
| Windows x64 | Install Visual Studio C++ build tools and Rust MSVC. Run `npm run package:windows`. | Target Windows 10/11 and a current Evergreen WebView2. The portable engineering build needs WebView2Loader.dll beside siya.exe. Extract the ZIP before launching. Local packaging produces an unsigned NSIS installer. |
| macOS | Install Xcode tools and Rust. Run `npm run package:macos`. | Target recent Sonoma or newer with a current WebKit. Review microphone descriptions and signing entitlements. Test each Intel or ARM build separately. |
| Linux | Install WebKitGTK 4.1 development packages, appindicator, librsvg, OpenSSL and build tools per Tauri. Run `npm run package:linux`. | Target Ubuntu 24.04 or similar. Test X11 and Wayland separately. Compositor rules can override position, shortcut and pin requests. |
| Android | Install Android Studio SDK, NDK, JDK 17 and Rust Android targets. Set JAVA_HOME, ANDROID_HOME and NDK_HOME. Run `node scripts/mobile.mjs android`, then `npm run package:android`. | Configuration targets API 26+, with a current Android System WebView. Check microphone and camera permissions in the generated manifest and WebChromeClient. |
| iOS | On macOS, install Xcode, CocoaPods and Rust iOS targets per Tauri. Run `node scripts/mobile.mjs ios`, then `npm run package:ios`. | Target recent iOS with supported WebKit APIs. The configuration floor of 16 does not establish runtime compatibility. Configure a development team and check the generated Info.plist. |

Generated mobile host projects are local to the SDK and ignored by Git. The script initializes them and adds usage descriptions. Test file picker URIs, save dialogs and OS permission prompts on device before distribution. The app can share out via the Web Share file API if the host supports it. There is no native share extension or Android share receiver yet.

For a Linux-to-Windows engineering build, install the x86_64-w64-mingw32 GCC and binutils toolchain, then run

```sh
rustup target add x86_64-pc-windows-gnu
npm run build
cargo build --manifest-path apps/native/Cargo.toml --locked --features custom-protocol --target x86_64-pc-windows-gnu
```

Use the executable and WebView2Loader.dll from apps/native/target/x86_64-pc-windows-gnu/debug. This custom-protocol build embeds assets. No development server is needed. Do not disable OS security controls to run an unsigned package. Local toolchains are free. Certificates, notarization and store accounts may cost money. No package here is signed or store validated.

## Desktop controls

Use the tray icon or menu for Notch, Orbit, Studio, Stop microphone and Quit. Closing the native window hides it. Quit ends the process and clears in-memory tasks. Save a draft or a copy first. In Settings choose the display, position, lock, global chord and optional Windows Ctrl + middle button listener. When a shortcut cannot register, the old binding remains. Global double-space is deliberately unavailable to protect other apps' input. Restore a missing window using the tray, then Reset window position.

The primary platform references are [Tauri tray](https://v2.tauri.app/learn/system-tray/), [window and monitor APIs](https://v2.tauri.app/reference/javascript/api/namespacewindow/), [global shortcut plugin](https://v2.tauri.app/plugin/global-shortcut/) and [Microsoft GetAsyncKeyState](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getasynckeystate). The mouse listener polls the high bits of the middle button and Control only while enabled. It does not consume Ctrl-drag or record keys. This prototype can miss very short clicks. Secure desktop access failure is a best-effort privacy signal.
