import { repo, version, binaries, iosProject, iosFiles } from './releases.mjs'
export const sections = [
  [
    'install',
    'Install Siya',
    `<p><a href="/#downloads">Choose the package for your device</a>. The download includes the file tools, OCR data and optional English speech model. Once installed, Siya can start offline.</p>
 <h3 id="windows">Windows</h3><p>On 64-bit Windows 10 or 11, run <code>Siya-Windows-x64-Setup.exe</code>. Open Siya from the Start menu or desktop shortcut. Quit an existing instance from the tray before updating.</p>
 <h3 id="mac">macOS</h3><p>Open the Apple menu and choose About This Mac. For an Apple M-series chip, download Apple silicon. For an Intel processor, choose Intel. Both require macOS 13 or newer. Extract the ZIP and move Siya.app into Applications.</p>
 <h3 id="linux">Linux</h3><p>For 64-bit Debian or Ubuntu on Intel or AMD, open a terminal in your download folder and run the following command. Install any missing system libraries before disconnecting.</p>
 <pre><code>sudo apt install ./Siya-Linux-amd64.deb</code></pre>
 <h3 id="android">Android</h3><p>Use Android 8 or later with an updated Android System WebView. Open the downloaded APK in Files and follow the system installer. Choose local documents in the file picker. A preview signed with a different key cannot update an existing installation in place. Export your work before switching builds.</p>
 <h3 id="ios">iPhone and iPad</h3><p>The iOS 17+ developer preview includes the offline app and its local assets. You need a Mac with Xcode and an Apple signing team. There is no signed IPA or direct installation from Safari.</p>
 <ol><li>On your Mac, <a href="${iosProject}">download the Xcode project</a>, check its <a href="${iosFiles}SHA256SUMS.txt">SHA-256 checksum</a> and extract the ZIP.</li><li>Open <code>Siya.xcodeproj</code>. Choose the Siya target and open Signing &amp; Capabilities. Select your team and a unique bundle identifier.</li><li>Choose your connected iPhone or iPad and press Run. After installation you can launch Siya without a connection.</li></ol>
 <p>The iPhone simulator merged two sample documents. Physical devices, microphone permissions and Files exports still need testing.</p>`,
  ],
  [
    'verify',
    'Check your download',
    `<p>These packages are previews. Windows Setup is unsigned. Both Mac builds use ad hoc signatures without Apple notarization. Android uses a preview key. If the system blocks installation, keep its protections enabled and wait for a trusted build or compile the reviewed source.</p>
 <p>Use <a href="${binaries}SHA256SUMS.txt">SHA256SUMS.txt</a> to check for an incomplete or changed download. Find your exact filename, compute its SHA-256 value locally and compare all 64 characters. If they differ, discard the file. Matching hashes alone cannot verify the publisher.</p>
 <h3>Windows PowerShell</h3><pre><code>Get-FileHash .\\Siya-Windows-x64-Setup.exe -Algorithm SHA256</code></pre>
 <h3>Mac or Linux terminal</h3><p>Use the name of the file you downloaded.</p><pre><code>shasum -a 256 Siya-Mac-arm64.zip</code></pre><pre><code>sha256sum Siya-Linux-amd64.deb</code></pre>`,
  ],
  [
    'orbit',
    'Use the Orbit dial',
    `<p>Open the installed app. Choose a tool around the wheel, then select <strong>Add files</strong> in the center or drag documents onto the dial. Add more files from a different folder without losing the first selection.</p>
 <figure><img src="/assets/orbit.png" width="790" height="765" alt="Orbit with three PDFs in the tray and the Merge PDF panel open"><figcaption>The desktop app with a locked tray and three PDFs ready to merge.</figcaption></figure>
 <p>Use <strong>Lock</strong> to keep the dial in place. <strong>Expand</strong> opens Studio with the same files. Minimize keeps the tray in a small badge. On desktop, restore a hidden dial from the tray or menu bar. Save a copy before quitting.</p>`,
  ],
  [
    'merge',
    'Merge and compress',
    `<ol><li>Choose <strong>Merge PDF</strong>. Add your documents and use the thumbnail arrows to put them in order.</li><li>Enable <strong>Fit to size</strong> and set a limit, for example 500 KB. Move the slider to adjust it.</li><li>Choose <strong>Preview</strong>. Expand to Studio and zoom in on small print, signatures and stamps.</li><li>Choose <strong>Merge &amp; fit</strong> and check the measured size and page count. If it exceeds the limit, change the settings or remove pages.</li><li>Use <strong>Save a copy</strong> and choose a new filename. Reopen the output before sending it.</li></ol><p>Keep your originals. Editing can invalidate digital signatures and change interactive forms. The Sign tool adds a visible mark.</p>`,
  ],
  [
    'shortcuts',
    'Shortcuts and voice',
    `<p>Tap and release <kbd>Space</kbd> twice outside a control in Siya to open the notch. Use <kbd>Ctrl</kbd> + middle click to open Orbit. The system-wide mouse option requires Windows and explicit activation in Settings. You can also register a keyboard shortcut or use the tray menu.</p>
 <p>For voice, select the microphone, choose <strong>Install offline English</strong>, then <strong>Enable Hey Siya</strong>. This activates the model already in the package. Allow microphone access when prompted. Say “Hey Siya”, pause, then say “open Studio”. Use the microphone control to stop listening.</p>`,
  ],
  [
    'privacy',
    'Privacy and storage',
    `<p>Siya processes files on your device. This website provides downloads and instructions. It has no file upload, editor or microphone control.</p>
 <p>Active trays use memory. Preferences, recipes and explicitly saved drafts stay in local storage. Drafts are unencrypted. Remove them from Sessions on a shared device. Your system may sync files saved in a cloud folder. Use a local destination for offline work.</p>
 <p>See <a href="${repo}/blob/main/docs/CAPABILITIES.md">all limitations</a> or <a href="${repo}/issues">report a problem</a>. Include the app version and operating system. Leave out private documents and identifiers.</p>`,
  ],
]
export const guide = `<span class="eyebrow">Siya · ${version} preview</span><h1>Documentation</h1><p class="intro">Install Siya, set up shortcuts and work with your first files offline.</p>${sections.map(([id, title, html]) => `<section id="${id}"><h2>${title}</h2>${html}</section>`).join('')}`
