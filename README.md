# Siya — For your files.

[Downloads](https://siya-for-files.vercel.app/#downloads) · [Documentation](https://siya-for-files.vercel.app/docs) · [GitHub release and checksums](https://github.com/dinesh-2047/Siya-ForFiles/releases/tag/v0.2.0)

Siya is an offline document toolkit for Windows, macOS, Linux and Android. Install once, then disconnect before launching. The desktop apps and Android APK include the document tools, OCR data and optional English speech model. There is no account or processing server. The public website only serves documentation and download links.

| System | Offline preview |
| --- | --- |
| Windows 10/11 x64 | [Download Setup.exe](https://github.com/dinesh-2047/Siya-ForFiles/releases/download/v0.2.0/Siya-Windows-x64-Setup.exe) |
| macOS 13 or newer | [Apple silicon](https://github.com/dinesh-2047/Siya-ForFiles/releases/download/v0.2.0/Siya-Mac-arm64.zip) · [Intel](https://github.com/dinesh-2047/Siya-ForFiles/releases/download/v0.2.0/Siya-Mac-x64.zip) |
| Linux amd64 | [Debian or Ubuntu](https://github.com/dinesh-2047/Siya-ForFiles/releases/download/v0.2.0/Siya-Linux-amd64.deb) |
| Android 8+ | [Download APK](https://github.com/dinesh-2047/Siya-ForFiles/releases/download/v0.2.0/Siya-Android.apk) |
| iOS and iPadOS 17+ | [Xcode project for Mac](https://github.com/dinesh-2047/Siya-ForFiles/releases/download/v0.2.1-ios-preview/Siya-iOS-Xcode.zip) · Requires Apple signing |

Windows is unsigned, Mac builds have ad hoc signatures without notarization, and Android uses a preview signing key. Keep OS security controls enabled. No signed iOS release is available yet. See the [installation guide](docs/BUILD.md), [capability matrix](docs/CAPABILITIES.md) and [test results](docs/TESTING.md).

![Siya Orbit showing a locked three-file merge](docs/Orbit.png)

## Website and Vercel

Use Node 24 and npm at the repository root. Run `npm ci` and `npm run dev` to work on the public website. Run `npm run build` followed by `npm start` to serve its production build at http://localhost:3000. The website is a static project in `apps/site`. Its routes are `/`, `/#downloads`, `/#faq` and `/docs`. Vercel uses the root vercel.json and publishes only `apps/site/out`. Keep the project root at the repository root and leave framework and build settings to the file.

All installer links use the pinned GitHub prerelease in `apps/site/releases.mjs`. For a new preview create an empty draft prerelease, run the **Build offline preview** workflow on main with its tag, review the files and checksums, then publish the draft and update the website. The workflow generates a single-use Android test key. A stable Android distribution needs a securely managed persistent signing key.

## Offline application development

The separate Next.js client in `apps/web` is embedded into each offline package. Its development server is available with `npm run dev:app`. Build the local client with `npm run build:app`, then use the packaging commands in [BUILD.md](docs/BUILD.md). `npm run start:app` serves its static export locally for tests. Installed users do not run these commands or use the website to process files.

The build verifies a pinned English speech archive from Alpha Cephei. Set `SIYA_NO_VOICE=1` on a fresh checkout to omit the download, or prepare an existing archive with `npm run voice -- /path/to/vosk-model-small-en-us-0.15.zip`. Activation and microphone use are opt-in.

## Three-file demo

1. Launch the installed app and select **Merge PDF**. For a clean shortcut test click a neutral page area and press and release Space twice within 320 ms. For Orbit, Ctrl + middle click near the pointer. Release Ctrl and click **Lock**.
2. Add A. Cancel the next picker. Add B, switch to Orbit or the notch, then drop C. Drag C to the first position or use the arrow buttons twice.
3. Turn on **Fit to size**. Enter 500 KB, move the slider to 450 KB, then back to 500. Choose **Preview**. In Studio, inspect pages and use the comparison slider and zoom. The left portion is the generated copy. The other side is the pre-fit document.
4. Choose **Merge & fit**. Review the actual bytes, then **Save a copy**. A result over 500,000 bytes needs review. The typed command “merge these under 500 KB” uses a strict ceiling of 499,999 bytes. Use **Sessions** to park the tray or explicitly save a local input draft.
5. For separate uploads, choose **Application Pack**. Review the editable internship example, select files in order, inspect readability, then **Prepare all**. The sample limits are illustrative. Only passing outputs are included. The optional report is separate. For one combined application, use **One combined PDF** instead.

### Offline voice

Select the microphone, install English, then enable **Hey Siya**. Wait for **Listening for Hey Siya**. Disconnect, say “Hey See-yaa” and pause. The notch opens on partial recognition. Wait ten seconds. The panel should remain available. Say “Hey Siya”, pause briefly, then “open Studio”. Use the microphone or tray to stop. On mobile, keep the app in the foreground. Quick access also offers a six-second microphone test and a press-to-talk option. A noisy environment or unsupported pronunciation may require a retry. Every operation is available without voice.

## Verification

```sh
npm run lint
npm test
npm run fixtures
npx playwright install chromium
npm run build && npm run test:site
npm run build:app
# With npm run start:app running in another terminal
OFFLINE=1 npm run e2e
npm run source
```

On PowerShell use `$env:OFFLINE = '1'` before the test command. Speech tests require FFmpeg with the flite filter and the local model archive. Fixtures are synthetic and generated into tests/fixtures. The source archive contains tracked files at HEAD.

- [Build native targets](docs/BUILD.md)
- [Design, security and architecture](ARCHITECTURE.md)
- [Testing and manual acceptance](docs/TESTING.md)
- [Dependency and licensing inventory](docs/NOTICE.md)
- [Remaining work](TASKS.md)
