import SwiftUI
import WebKit
import UniformTypeIdentifiers

@main
struct SiyaApp: App {
    var body: some Scene {
        WindowGroup { Client() }
    }
}

struct Client: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> FileController { FileController() }
    func updateUIViewController(_ controller: FileController, context: Context) {}
}

// The custom scheme only serves files in the read-only application bundle.
final class Assets: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.bundleURL.appendingPathComponent("web", isDirectory: true)
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "localhost",
              task.request.httpMethod == "GET" else {
            task.didFailWithError(URLError(.unsupportedURL))
            return
        }
        let file = root.appendingPathComponent(url.path == "/" ? "index.html" : url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"),
              let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let types = ["js":"text/javascript","mjs":"text/javascript","css":"text/css",
                     "html":"text/html","woff2":"font/woff2","wasm":"application/wasm",
                     "svg":"image/svg+xml","gz":"application/octet-stream"]
        let type = types[file.pathExtension] ?? UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        task.didReceive(URLResponse(url: url, mimeType: type, expectedContentLength: data.count,
                                    textEncodingName: type.hasPrefix("text/") ? "utf-8" : nil))
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class FileController: UIViewController, WKNavigationDelegate, WKUIDelegate, UIDocumentPickerDelegate {
    private var browser: WKWebView!
    private let exporter = Exporter()
    override func loadView() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(Assets(), forURLScheme: "siya")
        exporter.owner = self
        config.userContentController.addScriptMessageHandler(exporter, contentWorld: .page, name: "siyaExport")
        browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        view = browser
        NotificationCenter.default.addObserver(self, selector: #selector(pauseVoice),
            name: UIApplication.didEnterBackgroundNotification, object: nil)
        browser.load(URLRequest(url: URL(string: "siya://localhost/")!))
    }

    @objc private func pauseVoice() { browser.evaluateJavaScript("window.siyaPause?.()") }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        decisionHandler(url?.scheme == "siya" && url?.host == "localhost" && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let dialog = UIAlertController(title: "Siya", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        dialog.addAction(UIAlertAction(title: "Continue", style: .default) { _ in completionHandler(true) })
        present(dialog, animated: true)
    }
    func presentCopy(_ url: URL) {
        let picker = UIDocumentPickerViewController(forExporting: [url], asCopy: true)
        picker.delegate = self
        present(picker, animated: true)
    }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { exporter.clear() }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { exporter.clear() }

    #if targetEnvironment(simulator)
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard ProcessInfo.processInfo.arguments.contains("--verify-offline") else { return }
        let check = """
        const sleep=()=>new Promise(done=>setTimeout(done,200))
        async function waitFor(get) {
          for(let i=0;i<140;i++){const el=get();if(el)return el;await sleep()}
          throw Error('UI timeout: '+document.body.innerText.slice(0,350))
        }
        const button=name=>waitFor(()=>Array.from(document.querySelectorAll('.panel button')).find(b=>b.innerText.trim()===name||b.getAttribute('aria-label')===name))
        await waitFor(()=>document.querySelectorAll('.segment').length===6)
        ;(await button('Notch')).click()
        ;(await button('Try a sample')).click()
        ;(await button('Add another sample')).click()
        await waitFor(()=>document.querySelectorAll('.panel .item').length===2)
        ;(await waitFor(()=>document.querySelector('.run .primary:not(:disabled)'))).click()
        await waitFor(()=>document.querySelector('.result')?.innerText.includes('Ready to save'))
        return 'offline-merge-ok'
        """
        webView.callAsyncJavaScript(check, arguments: [:], in: nil, in: .page) { result in
            let report: String
            switch result {
            case .success(let value): report = String(describing: value)
            case .failure(let error): report = String(describing: error)
            }
            let path = FileManager.default.temporaryDirectory.appendingPathComponent("smoke.txt")
            try? report.write(to: path, atomically: true, encoding: .utf8)
        }
    }
    #endif
}

final class Exporter: NSObject, WKScriptMessageHandlerWithReply {
    weak var owner: FileController?
    private var file: URL?
    private var handle: FileHandle?
    private var remaining = 0
    private let directory = FileManager.default.temporaryDirectory.appendingPathComponent("SiyaExport", isDirectory: true)
    override init() { super.init(); clear() }
    func clear() {
        try? handle?.close()
        handle = nil
        file = nil
        try? FileManager.default.removeItem(at: directory)
    }
    func userContentController(_ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == "siya",
              let payload = message.body as? [String: Any], let owner = owner else {
            replyHandler(nil, "Invalid source")
            return
        }
        do {
            switch payload["action"] as? String {
            case "begin":
                guard file == nil, let name = payload["name"] as? String, !name.isEmpty,
                      name != ".", name != "..", !name.contains("/"),
                      let size = payload["size"] as? Int, (1...220000000).contains(size)
                else { replyHandler(nil, "Cannot begin export"); return }
                remaining = size
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
                let dest = directory.appendingPathComponent(name)
                try Data().write(to: dest, options: [.withoutOverwriting, .completeFileProtection])
                file = dest
                handle = try FileHandle(forWritingTo: dest)
            case "append":
                guard let handle = handle, let text = payload["data"] as? String,
                      text.utf8.count <= 65536, let data = Data(base64Encoded: text), data.count <= remaining
                else { throw CocoaError(.fileWriteInvalidFileName) }
                try handle.write(contentsOf: data)
                remaining -= data.count
            case "finish":
                guard remaining == 0, let file = file, let handle = handle, owner.presentedViewController == nil
                else { throw CocoaError(.fileWriteUnknown) }
                try handle.close()
                self.handle = nil
                owner.presentCopy(file)
            case "cancel": clear()
            default: replyHandler(nil, "Unknown request"); return
            }
            replyHandler(true, nil)
        } catch {
            clear()
            replyHandler(nil, "Export failed")
        }
    }
}
