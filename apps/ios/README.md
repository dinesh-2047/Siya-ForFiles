# Siya for iPhone and iPad · Developer preview

This project uses SwiftUI and a WKWebView with an app-local URL scheme. It reads the web folder in the app bundle and uses the system picker to import files and export a new copy. The public download website is never loaded.

In a source checkout, run `npm ci` and `npm run package:ios` from the root with Node 24 and curl to prepare build/Siya-iOS. The prepared project ZIP already contains the client, so it does not need npm or a local server.

Open Siya.xcodeproj on a Mac with Xcode. Choose the Siya target, select your signing team under Signing & Capabilities and set a unique bundle identifier. Choose your iPhone or iPad running iOS 17 or later and run the app. Simulator builds can run without device signing. A project ZIP cannot be installed from Safari.

Keep originals and inspect saved files. Microphone support, document provider behavior, memory use and background transitions require physical device testing. No Apple distribution identity is included.
