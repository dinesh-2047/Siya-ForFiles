# Delivery checklist

- **Implemented and tested** — Packaged Linux offline merge, export and synthetic voice, iPhone simulator merge, downloads and docs site, local browser test harness, shared quick surfaces, three-file paths, scoped shortcuts, offline local tools and synthetic Vosk wake tests. See [results](docs/TESTING.md).
- **Implemented but unverified** — Windows, macOS and Android runtime behavior, desktop tray and gestures, mobile bridges and advanced document paths. See [matrix](docs/CAPABILITIES.md).
- **Blocked with a specific reason** — Physical microphone and native runtime checks need the target OS, hardware and SDKs. Physical iOS deployment needs Apple signing. Public desktop distribution requires trusted signing credentials.
- **Unsupported with a working alternative** — Use local pickers, explicit drafts, archive copies, in-app gestures and local Office export for the gaps described in the matrix.

## Follow-up engineering
1. Verify native focus, background audio, screen locking and drag/drop scopes before enabling a wider rollout.
2. Add device-level share receivers, lifecycle restoration and host-specific overlay bounds.
3. Harden archive parsing and isolate additional heavy edits. Add richer Office invariants, mixed-content PDF tests and a broader device benchmark.
4. Add stronger review tools for scan corners, page-level diff, application rules and searchable text alignment.
