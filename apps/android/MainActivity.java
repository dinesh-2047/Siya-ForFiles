package app.siya.local;

import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;

public final class MainActivity extends Activity {
    private static final String HOST = "siya.local";
    private static final int PICK = 1, SAVE = 2, MIC = 3;
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private PermissionRequest microphone;
    private final Exporter exporter = new Exporter();

    private boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());
    }
    private WebResourceResponse resource(Uri uri) {
        try {
            String path = uri.getPath();
            if (!local(uri) || path == null || path.contains("..") || path.contains("\\")) throw new IOException();
            if (path.equals("/")) path = "/index.html";
            String ext = path.substring(path.lastIndexOf('.') + 1);
            String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            if (ext.equals("js") || ext.equals("mjs")) type = "text/javascript";
            if (ext.equals("svg")) type = "image/svg+xml";
            if (ext.equals("wasm")) type = "application/wasm";
            if (ext.equals("woff2")) type = "font/woff2";
            if (type == null) type = "application/octet-stream";
            Map<String,String> headers = new HashMap<>();
            headers.put("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; worker-src 'self' blob:; connect-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'");
            if (path.equals("/runtime/vosk.worker.js")) headers.put("Content-Security-Policy","default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src blob:");
            return new WebResourceResponse(type,type.startsWith("text/") ? "UTF-8" : null,200,"OK",headers,getAssets().open("web" + path));
        } catch (Exception e) {
            return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
        }
    }
    private void message(String text) {
        runOnUiThread(() -> Toast.makeText(this, text, Toast.LENGTH_SHORT).show());
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        File[] old = getCacheDir().listFiles((dir,name) -> name.startsWith("siya-export-"));
        if (old != null) for (File file : old) file.delete();
        web = new WebView(this);
        web.setOnApplyWindowInsetsListener((v,insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return resource(request.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(i,PICK); }
                catch (ActivityNotFoundException error) { picker = null; cb.onReceiveValue(null); message("No file picker available"); }
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                String[] resources = request.getResources();
                if (!local(request.getOrigin()) || microphone != null || resources.length != 1 ||
                    !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])) { request.deny(); return; }
                if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
                    request.grant(resources);
                else {
                    microphone = request;
                    requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},MIC);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == microphone) microphone = null;
            }
        });
        web.addJavascriptInterface(exporter,"siyaAndroid");
        web.loadUrl("https://" + HOST + "/");
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        if (code == MIC && microphone != null) {
            if (results.length == 1 && results[0] == PackageManager.PERMISSION_GRANTED)
                microphone.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else microphone.deny();
            microphone = null;
        }
    }
    private static boolean content(Uri uri) {return uri != null && "content".equals(uri.getScheme());}
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == PICK && picker != null) {
            List<Uri> files = new ArrayList<>();
            ClipData clip = result == RESULT_OK && data != null ? data.getClipData() : null;
            if (clip != null) {
                for(int i=0;i<clip.getItemCount();i++){
                    Uri file = clip.getItemAt(i).getUri();
                    if (content(file)) files.add(file);
                }
            } else if (content(uri)) files.add(uri);
            picker.onReceiveValue(files.isEmpty()?null:files.toArray(new Uri[0]));
            picker = null;
        }
        if (code == SAVE) {
            if (content(uri)) new Thread(() -> exporter.write(uri)).start();
            else exporter.discard();
        }
    }

    // Javascript never receives a path or URI. Only a user-created document can receive output.
    public final class Exporter {
        private File temp;
        private FileOutputStream out;
        private String name,type;
        private long bytes;
        @JavascriptInterface public synchronized boolean begin(String title,String mime) {
            if (temp != null || title == null || title.contains("/") || title.contains("\\")) return false;
            name = title;
            type = mime != null && mime.matches("[a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+") ? mime : "application/octet-stream";
            try {
                temp = File.createTempFile("siya-export-",".tmp",getCacheDir());
                out = new FileOutputStream(temp);
                bytes = 0;
                return true;
            } catch (IOException e) {discard();return false;}
        }
        @JavascriptInterface public synchronized boolean append(String data) {
            if (data == null || data.length() > 65536 || out == null) return false;
            try {
                byte[] chunk = Base64.decode(data,Base64.NO_WRAP);
                bytes += chunk.length;
                if (bytes > 220000000) return false;
                out.write(chunk);
                return true;
            } catch (Exception e) {return false;}
        }
        @JavascriptInterface public synchronized boolean finish() {
            if (out == null) return false;
            try {out.close(); out = null;} catch (IOException e) {return false;}
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(type).putExtra(Intent.EXTRA_TITLE,name);
            runOnUiThread(() -> {
                try {startActivityForResult(intent,SAVE);}
                catch (ActivityNotFoundException e) {discard();message("No document provider available");}
            });
            return true;
        }
        synchronized void write(Uri uri) {
            if (temp == null) return;
            try (InputStream src = new FileInputStream(temp);
                 OutputStream dest = getContentResolver().openOutputStream(uri,"w")) {
                if (dest == null) throw new IOException();
                byte[] buffer = new byte[65536];
                int n;
                while ((n=src.read(buffer)) != -1) dest.write(buffer,0,n);
            } catch (Exception e) {message("Save failed. Check free space and try again.");return;}
            finally {discard();}
            message("Copy saved");
        }
        @JavascriptInterface public synchronized void discard() {
            if (out != null) try {out.close();} catch(IOException ignored) {}
            if (temp != null) temp.delete();
            temp = null;
            out = null;
        }
    }
    @Override protected void onStop() {
        web.evaluateJavascript("window.siyaPause?.()",null);
        super.onStop();
    }
    @Override protected void onDestroy() {
        exporter.discard();
        web.destroy();
        super.onDestroy();
    }
}
