# Third-party components

Siya uses dependencies under their own licenses. See package-lock.json and apps/native/Cargo.lock for exact versions. The build copies installed JS and font notices into runtime/NOTICE.txt. PDF.js assets include the CMap, Foxit and Liberation license files. Keep those notices when distributing a build.

| Component | Terms and use |
| --- | --- |
| Next.js, React, Tailwind CSS, pdf-lib, fflate | MIT. App shell, UI, PDF transformation and archives |
| Lucide React | ISC with upstream MIT notices. Icons |
| Geist, Instrument Serif | SIL Open Font License 1.1. Local font files via Fontsource |
| PDF.js | Apache-2.0. Rendering, font assets, codecs and independent PDF reading. Preserve third-party notices in its asset directories |
| Tesseract.js and tesseract.js-core | Apache-2.0. Local OCR WebAssembly. The English and Hindi data packages have MIT wrappers for upstream Tesseract data |
| Vosk Browser and [Vosk US English small 0.15](https://alphacephei.com/vosk/models) | Apache-2.0. The original 41,205,931-byte ZIP is checked, then repackaged locally as a deterministic tar.gz without changing the model |
| idb-keyval | Apache-2.0. Optional local storage |
| Tauri and Tauri plugins | MIT or Apache-2.0. Native shell and scoped bridges |
| Microsoft WebView2Loader.dll | Microsoft WebView2 SDK license. Windows portable build includes license and notices from Microsoft.Web.WebView2 1.0.3800.47 |
| Vitest, Playwright, Sharp, FFmpeg | Development and tests only. No FFmpeg binary or speaker recording is shipped |

The original folded S, folder, trails and paper elements are SVG drawings. The UI UX Pro Max skill guided the design review. Its database and scripts are not part of the application. Verify native transitive licenses, platform SDK requirements and store terms before a public binary release. No domain, trademark or store availability is implied.

Desktop bundles use Electron 45.8.2 under MIT with Chromium notices included. Desktop and Android packaging scripts, manifest and asset loading adapt [TimeBranch](https://github.com/dinesh-2047/timebranch) under [its MIT license](TimeBranch-LICENSE.txt). Electron Packager, 7zip-bin, resedit, NSIS, Apple codesign tools and Android SDK build tools are used for packaging. The WebView2 notes above concern the alternate Tauri build.

The public site uses the platform and GitHub marks from the TimeBranch project. The marks identify their respective platforms and belong to their owners. The installation UI, documentation and animated folder artwork were created for Siya. Font, icon and TimeBranch notices are available at /licenses.txt on the site.
