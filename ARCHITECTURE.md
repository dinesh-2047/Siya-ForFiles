# Implementation notes

The site in apps/site is a separate static build. It has no document tools, microphone access or processing routes. A retirement worker clears only the previous public build’s asset caches. It leaves local drafts alone and unregisters itself. GitHub Releases serves versioned binaries and checksums.

For the installed apps, Next.js exports a shared static client. Electron serves it from app.asar through a local HTTPS protocol handler. Android WebView intercepts the same internal origin and reads APK assets. Each starts with the bundled app offline. The optional Tauri host also embeds static files. The separate local browser test harness uses a service worker. There is no account, remote processing endpoint or telemetry SDK.

## Runtime boundaries

| Directory | Responsibility |
| --- | --- |
| apps/site | Public downloads, platform selection and documentation |
| apps/web | Shell, offline manifest, event routing, native feature detection and original artwork |
| apps/desktop | Electron main process, isolated preload, tray, pointer hit regions, file writes and Windows gesture helper |
| apps/ios | SwiftUI host, local WebKit scheme, bounded output transfer and Files export |
| apps/android | Java Activity, asset interception, permission handling and document picker |
| apps/native | One Tauri window, optional desktop tray, global shortcut, login integration, file dialogs and Windows mouse adapter |
| packages/ui | Shared React views, signature canvas, comparison, application rules and settings |
| packages/session | External snapshot store with per-task references, bounded undo history, parked tasks and AbortControllers |
| packages/quick-access | Gesture eligibility, folder drops, monitor bounds and bridge to granted native files |
| packages/commands | Allowlisted English and typed Hinglish phrases, task and reference scope, confidence and clarification |
| packages/voice | Vosk WASM, local model validation, microphone device lifetime, wake and command timers |
| packages/engine | Page operations, rendering, OCR, size trials, image geometry and file checks |
| packages/workers | Worker-backed archive jobs and cancellation. PDF.js, Vosk and Tesseract also manage their own workers. |
| packages/recipes | Application requirement parsing, size rules, image fitting and output verification |

One task owns the ordered file references and active job across view switches. Edits cancel stale work. A late completion is addressed to its originating task. Parking a task keeps it alive in memory. This is a single-window design, avoiding duplicate document buffers in separate windows. PDF editing and canvas work still use the main thread between yield points. Cancellation is cooperative and may wait for a codec. Large files can consume substantial memory, especially when several tasks are parked.

## Files and fitting

Use explicit Preview to avoid decoding on every slider movement. Values convert to whole bytes with integer arithmetic. Fit tries the original where applicable, then bounded trials starting from original inputs. For PDFs, pdf-lib writes object streams and replaces eligible unmasked DeviceRGB JPEG streams when smaller. PDF.js independently checks the resulting format and page count. A separate, explicitly enabled scan-style path renders pages. That path loses interactive and accessible document features. Office optimization validates required ZIP entries and rechecks each rewritten package entry. It cannot establish semantic equivalence of arbitrary Office documents.

For mixed inputs and series operations, the requested size applies to the final emitted artifact. Each-file and merged modes have separate semantics. ZIP mode divides the budget equally before checking the final archive. Oversized candidates carry a warning. A candidate is never padded to meet a minimum. Compression is a bounded search, with no guarantee of optimality or readability. Human review remains necessary. Page-copy editing does not preserve every catalog entry. Keep original signatures and forms.

## Privacy and trust

- Source files are read as local File objects. Browser saves use short-lived object URLs. Desktop saves request a new path, reject existing destinations and compare written bytes. Only user-authorized picker and drop paths are intended to be readable. The native shell executes no document macros, embedded scripts or arbitrary commands.
- The service worker caches a build-time allowlist of application assets only. The optional English pack is installed into IndexedDB after a SHA-256 check. Microphone buffers are transient and never sent to an API. No audio files or transcripts are saved by the voice adapter. The host browser controls permission persistence.
- Preferences and manually saved recipe fields use localStorage. A single opt-in draft uses IndexedDB. It stores inputs and options, excluding signature and watermark images. Drafts and recipes are not encrypted. Remove them from Sessions on a shared machine. Private mode masks visible names, thumbnails and recognized output, and does not protect files on disk. There is no automatic recovery or account synchronization.
- File extensions alone are insufficient. The readers inspect bytes, deny protected PDFs, constrain page counts and canvas dimensions, and limit aggregate imports and ZIP expansion. These checks cannot protect against every malicious or malformed file. Do not treat this build as a hardened sandbox for hostile inputs. Metadata cleanup is partial. Irreversible redaction is unavailable.


Desktop IPC checks the main frame and local origin. The sandboxed renderer has no Node access. The app blocks external web requests and arbitrary navigation. The optional model bridge reads a single fixed file. A generated worker URL limits Vosk dynamic code generation to the dedicated worker in packaged shells. The Android bridge receives bounded chunks and stages one private cache file for export through a user-selected document provider. It removes the temporary file after transfer or cancellation and checks for leftovers at startup. Android does not independently read back provider output.
