# Siya — For your files.

A local document toolkit. Collect files from different folders, set a byte limit, preview a real candidate, then save a new copy. No account or document server.

**Offline application preview** · Windows x64 Setup, macOS Apple silicon and Intel apps, Linux amd64 DEB and Android APK. Each package includes the document tools, OCR data and optional English voice model. Open Siya directly into Orbit. Drop three files, lock the dial, choose Merge PDF and save a copy.

[Installation and build guide](docs/BUILD.md) · [Verified features and limitations](docs/CAPABILITIES.md) · [Test results](docs/TESTING.md)

Desktop and Android run without hosting. On iPhone and iPad, install the web app from Safari after loading it online. No signed iOS binary is provided.

![Siya Orbit showing a locked three-file merge](docs/Orbit.png)

## Run

Use Node 24, npm 11 and curl. Run commands at the repository root.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The first build prepares a local English speech archive from the pinned Alpha Cephei Vosk ZIP. Set the environment variable `SIYA_NO_VOICE=1` to omit downloading the model on a fresh build. You can also prepare it with `npm run voice -- /path/to/vosk-model-small-en-us-0.15.zip`. No model is committed. Setup requires dependency access once. At runtime a person chooses whether to install English in this browser and whether to enable the microphone.

### Static web app

```sh
npm run build
npm start
```

For Vercel, keep the repository root as the project root. The checked-in vercel.json selects a static build with framework detection disabled and publishes `apps/web/out`. Remove any dashboard overrides pointing to `.next`. Next builds in apps/web and exports a static site. The desktop and mobile packages do not depend on this deployment.

Stop the development server first. Deploy the contents of `apps/web/out` at an HTTPS origin root. Serve .mjs as JavaScript, .wasm as application/wasm and .gz as raw binary without automatic decompression. Use short caching for sw.js and index.html. No API routes or runtime environment variables are needed. Install from the browser menu or the Install action where supported. Wait for **Privacy → Web tools cached** before disconnecting. Offline caching runs on the production build only. Clear site data to remove all browser storage.

## Three-file demo

1. Use **Try a sample**, or click the top tab and select **Merge PDF**. For a clean shortcut test click a neutral page area and press and release Space twice within 320 ms. For Orbit, Ctrl + middle click near the pointer. Release Ctrl and click **Lock**.
2. Add A. Cancel the next picker. Add B, switch to Orbit or the notch, then drop C. Drag C to the first position or use the arrow buttons twice.
3. Turn on **Fit to size**. Enter 500 KB, move the slider to 450 KB, then back to 500. Choose **Preview**. In Studio, inspect pages and use the comparison slider and zoom. The left portion is the generated copy. The other side is the pre-fit document.
4. Choose **Merge & fit**. Review the actual bytes, then **Save a copy**. A result over 500,000 bytes needs review. The typed command “merge these under 500 KB” uses a strict ceiling of 499,999 bytes. Use **Sessions** to park the tray or explicitly save a local input draft.
5. For separate uploads, choose **Application Pack**. Review the editable internship example, select files in order, inspect readability, then **Prepare all**. The sample limits are illustrative. Only passing outputs are included. The optional report is separate. For one combined application, use **One combined PDF** instead.

### Offline voice

Select the microphone, install English, then enable **Hey Siya**. Wait for **Listening for Hey Siya**. Disconnect, say “Hey See-yaa” and pause. The notch opens on partial recognition. Wait ten seconds. The panel should remain available. Say “Hey Siya”, pause briefly, then “open Studio”. Use the microphone or tray to stop. The browser must stay visible. Quick access also offers a six-second microphone test and a press-to-talk option. A noisy environment or unsupported pronunciation may require a retry. Every operation is available without voice.

## Verification

```sh
npm run lint
npm test
npm run fixtures
npx playwright install chromium
# With the production server running in another terminal
OFFLINE=1 npm run e2e
npm run source
```

On PowerShell use `$env:OFFLINE = '1'` before the test command. Speech tests require FFmpeg with the flite filter and the local model archive. Fixtures are synthetic and generated into tests/fixtures. The source archive contains tracked files at HEAD.

- [Build native targets](docs/BUILD.md)
- [Design, security and architecture](ARCHITECTURE.md)
- [Testing and manual acceptance](docs/TESTING.md)
- [Dependency and licensing inventory](docs/NOTICE.md)
- [Remaining work](TASKS.md)
