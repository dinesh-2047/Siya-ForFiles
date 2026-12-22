# Verification record

Local run on Linux x64 with two CPU equivalents and an 8 GiB container limit. Node 24.22.3, Chromium 156.0.8078.79, Playwright and FFmpeg flite. The production static export was served at the origin root. Browser offline tests disconnect via Playwright after the service worker and the explicitly installed pack are available.

| Check | Observed result |
| --- | --- |
| npm run lint, npm run build:app | Clean lint and static export |
| npm test | 17 passed. Exact byte boundaries, non-integer targets, page selections, file names, intent clarification, pack rules and ZIP contents |
| OFFLINE=1 npm run e2e | 16 passed. Includes locked and unlocked Orbit and notch, typed commands, tray parking, 320–1440 px viewport checks, invalid documents, 100 pages and offline actions |
| Three-file merge | PDF.js independently reopened the download and checked C, A, B content in order and three pages under the ceiling |
| Generated JPEG-heavy PDF | 296,247 bytes under 500 KB. A 1 KB target was correctly reported as unmet |
| Offline OCR | Read LOCAL DOCUMENT from the generated PNG, added a visual date mark in preview, merged and downloaded offline |
| Voice | Two synthetic positive trials and one unrelated utterance in the full run. Two wakes, one recognized “open Studio”, no wake from “hello friend”. Empty tray stayed open after 10 seconds. Locked tray retained the original file and 200 KB. One observed warm wake took about 1.36 s from scheduled audio onset to visible notch. Initial model loading and audio pre-roll took about 9.3 s through first visible wake. Small synthetic sample, no human accuracy or latency claim. No isolated model memory measurement. |
| Windows | Cargo check and cross-linked x86_64-pc-windows-gnu custom-protocol development build. No Windows execution. The new preview uses a separate Electron installer. Native tests are provided for a compatible host. |

## Distribution website

Run `npm run build && npm run test:site` to test the public build. Six browser tests check platform links, documentation, narrow layouts and the absence of processing routes. The offline package workflow builds from source separately from the site. Its checksums refer to the GitHub release. Local test builds can differ in build ID, signature and archive timestamps.

## Packaged preview

A separate Linux x64 smoke test ran the packaged application in Xvfb. With Playwright offline, it loaded Orbit, locked the tray, imported three generated PDFs, counted their pages, merged them, switched to Studio and wrote a real new file. The test supplies a temporary destination in place of interacting with the system save dialog. pdf-lib reopened all three pages. The packaged English model also recognized the synthetic wake audio. A second run started from a minimized empty tray, expanded into six tools on wake, survived ten seconds of silence and accepted Compress. A separate packaged OCR check read LOCAL DOCUMENT from the generated image.

The preview built from d5e7d3b passed the packaging checks below. Both Mac ZIPs have executable permissions and framework links. The 14 Mach-O binaries in each build have matching ad hoc code page hashes. There is no publisher CMS signature or notarization. The DEB contains the launcher, executable and bundled assets. The Windows installer CRC and the embedded executable, app and gesture helper match the staging files. NSIS creates the uninstaller at install time. Android v2 and v3 signatures verified and every bundled web asset matched the static export. Only RECORD_AUDIO is declared. These checks do not establish native functionality on Windows, macOS or a physical Android device.

Run the browser suite first to generate wake.wav. Then run `npm run package:linux` followed by `xvfb-run -a node scripts/test-desktop.mjs` in an isolated test environment. The automation uses a temporary profile, synthetic microphone and a test-only no-sandbox flag. No installer disables sandboxing. To check archives after building all targets on Linux with Python 3.11 or newer, run `python3 scripts/verify-bundles.py`. Android signing verification also runs during packaging.

## iOS developer preview

The [iPhone simulator run](https://github.com/dinesh-2047/Siya-ForFiles/actions/runs/50919875170) built the SwiftUI app and launched the local client. It opened Orbit, switched to the notch, added two sample PDFs and merged them. The result showed two pages and 1,767 bytes. Xcode also built the iOS device target with signing disabled. This does not validate a physical device, Files export or microphone access.

## Physical acceptance still required

1. Start the installed Windows application. Confirm no microphone request on launch, icon activation or file drop. Enable English and opt into Hey Siya. Collapse to the top tab, disconnect the network and focus Explorer. Say only “Hey Siya” with a consented speaker. Time detection separately from model startup. Check six tools, Add files, Lock and Collapse before silence expires. Wait ten seconds, press Lock, choose Compress, drop a PDF and preview at 200 KB. Repeat the wake with the locked tray intact.
2. Try unrelated conversations, accents, a noisy room, mute, unplug, denied access, power changes, sleep, lock, unlock, tray stop and explicit quit. Confirm device release. Record failures and peak memory, without private input names, transcripts or recordings. Monitor requests while listening and exporting.
3. Repeat the README journey from three real Explorer folders using global Ctrl + middle, then the icon and in-app double-space. Check a normal typing surface, IME, an editor and password input. Check conflict recovery, Ctrl-drag copy, secondary displays, 200% DPI, disconnect, preview cancellation, low disk and read-only directories. Check output bytes, order and link/form behavior in another PDF reader.
4. On macOS try Finder, the menu bar and displays with and without a cutout. On Linux test X11 and Wayland separately. On Android and iOS test two picker visits, camera, rotation, backgrounding, foreground recovery, microphone release and save/share. Responsive browser results cannot establish native device behavior.
5. Use representative Office files with formulas, images, links and embedded fonts. Open copies in the original application. Review every page of a completed pack, including faint marks, dimensional checks and minimum sizes. Treat unverified paths as experimental.
