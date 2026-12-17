package app.atlas;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.MutableContextWrapper;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.ViewGroup;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final String BASE = "https://atlas.app/";
    private static final String AUTH_SCHEME = "com.googleusercontent.apps.620562103906-rq15sul4kemd46nqrsmci2gfbus330m3";
    private static String pendingAuth = null;
    private static boolean loaded = false;
    static WebView web;
    static MainActivity act;
    static WebView agent;
    static boolean agentLoading = false;
    static android.speech.SpeechRecognizer sr;
    static android.speech.tts.TextToSpeech tts;
    static boolean ttsReady = false;
    static WebView printKeep;
    static void voiceEv(String ev, String text) { runJs("window.__atlasVoice && __atlasVoice(" + JSONObject.quote(ev) + "," + JSONObject.quote(text) + ")"); }
    private static final ExecutorService pool = Executors.newFixedThreadPool(8);
    private static final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        act = this;
        ensureWeb(this);
        ((MutableContextWrapper) web.getContext()).setBaseContext(this);
        if (web.getParent() != null) ((ViewGroup) web.getParent()).removeView(web);
        setContentView(web);
        handleIntent(getIntent());
    }

    static final java.util.ArrayList<String> pendingJs = new java.util.ArrayList<>();
    /** Run JS in the app WebView now, or as soon as the page has loaded. */
    static void runJs(final String js) {
        ui.post(() -> { if (web != null && loaded) web.evaluateJavascript(js, null); else pendingJs.add(js); });
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    static void ensureWeb(Context base) {
        if (web != null) return;
        web = new WebView(new MutableContextWrapper(base.getApplicationContext()));
        web.setBackgroundColor(Color.WHITE);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "AtlasNative");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, android.webkit.ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (act == null) { cb.onReceiveValue(null); return true; }
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "application/pdf", "text/*", "application/json"});
                    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    act.startActivityForResult(Intent.createChooser(i, "Attach"), 51);
                } catch (Exception e) { fileCb = null; cb.onReceiveValue(null); }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                loaded = true;
                if (pendingAuth != null) { deliverAuth(pendingAuth); pendingAuth = null; }
                for (String js : pendingJs) view.evaluateJavascript(js, null);
                pendingJs.clear();
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                if (!req.isForMainFrame()) return false;
                String url = req.getUrl().toString();
                if (url.startsWith(BASE) || url.startsWith("about:")) return false;
                open(url);
                return true;
            }
        });
        web.loadDataWithBaseURL(BASE, readAsset(base, "index.html"), "text/html", "utf-8", null);
    }
    static android.webkit.ValueCallback<Uri[]> fileCb;

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != 51 || fileCb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount(); out = new Uri[n];
                for (int k = 0; k < n; k++) out[k] = data.getClipData().getItemAt(k).getUri();
            } else if (data.getData() != null) out = new Uri[]{data.getData()};
        }
        fileCb.onReceiveValue(out); fileCb = null;
    }

    @Override
    protected void onResume() { super.onResume(); runJs("window.Atlas && Atlas.onResume && Atlas.onResume()"); }

    @Override
    protected void onDestroy() {
        if (act == this) act = null;
        if (web != null && !isChangingConfigurations()) {
            if (web.getParent() != null) ((ViewGroup) web.getParent()).removeView(web);
            ((MutableContextWrapper) web.getContext()).setBaseContext(getApplicationContext());
        }
        super.onDestroy();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        String a = intent.getAction();
        if (Intent.ACTION_SEND.equals(a) || Intent.ACTION_SEND_MULTIPLE.equals(a)) {
            final Intent in = intent;
            setIntent(new Intent(this, MainActivity.class));
            pool.execute(() -> runJs("window.Atlas && Atlas.onShare(" + JSONObject.quote(shareJson(in)) + ")"));
            return;
        }
        String act2 = intent.getStringExtra("atlas_action");
        if (act2 != null) { intent.removeExtra("atlas_action"); runJs("window.Atlas && Atlas.onAction(" + JSONObject.quote(act2) + ")"); return; }
        if (intent.getData() == null) return;
        Uri d = intent.getData();
        if (!AUTH_SCHEME.equals(d.getScheme())) return;
        if (loaded) deliverAuth(d.toString()); else pendingAuth = d.toString();
    }

    private String shareJson(Intent in) {
        try {
            JSONObject o = new JSONObject();
            CharSequence t = in.getCharSequenceExtra(Intent.EXTRA_TEXT);
            String sub = in.getStringExtra(Intent.EXTRA_SUBJECT);
            o.put("text", t == null ? "" : t.toString());
            o.put("subject", sub == null ? "" : sub);
            java.util.ArrayList<Uri> uris = new java.util.ArrayList<>();
            if (Intent.ACTION_SEND_MULTIPLE.equals(in.getAction())) { java.util.ArrayList<Uri> l = in.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) uris.addAll(l); }
            else { Uri u = in.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) uris.add(u); }
            org.json.JSONArray files = new org.json.JSONArray();
            ContentResolver cr = getContentResolver();
            for (Uri u : uris) {
                if (files.length() >= 6) break;
                try {
                    String mime = cr.getType(u); if (mime == null) mime = in.getType() == null ? "application/octet-stream" : in.getType();
                    String name = "file";
                    try (android.database.Cursor cur = cr.query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) { if (cur != null && cur.moveToFirst()) name = cur.getString(0); } catch (Exception ignored) {}
                    byte[] b; try (InputStream is = cr.openInputStream(u)) { b = readAll(is); }
                    if (b.length > 15 * 1024 * 1024) continue;
                    JSONObject f = new JSONObject(); f.put("name", name); f.put("mime", mime); f.put("data", "data:" + mime + ";base64," + Base64.encodeToString(b, Base64.NO_WRAP));
                    files.put(f);
                } catch (Exception ignored) {}
            }
            o.put("files", files);
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }

    private static void deliverAuth(String url) {
        web.evaluateJavascript("window.__atlasAuth && window.__atlasAuth(" + JSONObject.quote(url) + ")", null);
    }

    private static Uri writeDownload(String name, String mime, byte[] data) throws Exception {
        ContentResolver cr = appCtx().getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.DISPLAY_NAME, name);
        v.put(MediaStore.Downloads.MIME_TYPE, mime);
        v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Atlas");
        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new Exception("insert failed");
        try (OutputStream os = cr.openOutputStream(uri)) { os.write(data); }
        return uri;
    }

    private static void open(String url) {
        try {
            Context c = act != null ? act : web.getContext().getApplicationContext();
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            if (act == null) i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception ignored) {}
    }

    private static String readAsset(Context c, String name) {
        try (InputStream in = c.getAssets().open(name)) {
            return new String(readAll(in), StandardCharsets.UTF_8);
        } catch (Exception e) { return "<p>Could not load Atlas.</p>"; }
    }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384]; int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return out.toByteArray();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.Atlas && window.Atlas.onBack) ? window.Atlas.onBack() : false", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
        });
    }

    private static void callback(final int id, final int status, final String text) {
        final String js = "window.__atlasCb(" + id + "," + status + "," + JSONObject.quote(text == null ? "" : text) + ")";
        ui.post(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }
    private static Context appCtx() { return web.getContext().getApplicationContext(); }
    static void postNote(String title, String body) {
        try {
            Context c = appCtx();
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("atlas_done", "Atlas updates", NotificationManager.IMPORTANCE_DEFAULT));
            Intent i = new Intent(c, MainActivity.class); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi = PendingIntent.getActivity(c, 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification n = new Notification.Builder(c, "atlas_done").setSmallIcon(R.mipmap.ic_launcher).setContentTitle(title).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(pi).setAutoCancel(true).build();
            nm.notify((int) (System.currentTimeMillis() % 100000), n);
        } catch (Exception ignored) {}
    }
    @SuppressWarnings("SetJavaScriptEnabled")
    private static void ensureAgent() {
        if (agent != null) return;
        agent = new WebView(appCtx());
        WebSettings s = agent.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setUserAgentString("Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36");
        agent.layout(0, 0, 1080, 2200);
        agent.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) { agentLoading = true; }
            @Override public void onPageFinished(WebView v, String url) { agentLoading = false; }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String sc = r.getUrl().getScheme();
                return !("http".equals(sc) || "https".equals(sc));
            }
        });
    }

    private static class Bridge {
        @JavascriptInterface
        public void request(final int id, final String method, final String url, final String headersJson, final String body) {
            pool.execute(() -> {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod(method);
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(180000);
                    c.setUseCaches(false);
                    JSONObject h = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
                    Iterator<String> it = h.keys();
                    boolean binary = false;
                    while (it.hasNext()) { String k = it.next(); if ("X-Atlas-Binary".equalsIgnoreCase(k)) { binary = true; continue; } c.setRequestProperty(k, h.getString(k)); }
                    c.setInstanceFollowRedirects(true);
                    if (body != null && !body.isEmpty() && !"GET".equals(method)) {
                        c.setDoOutput(true);
                        byte[] b = body.getBytes(StandardCharsets.UTF_8);
                        c.setFixedLengthStreamingMode(b.length);
                        try (OutputStream os = c.getOutputStream()) { os.write(b); }
                    }
                    int code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    byte[] raw = in == null ? new byte[0] : readAll(in);
                    String text;
                    if (binary && code < 400) {
                        String ct = c.getContentType(); if (ct == null) ct = "application/octet-stream";
                        text = "data:" + ct.split(";")[0] + ";base64," + Base64.encodeToString(raw, Base64.NO_WRAP);
                    } else text = new String(raw, StandardCharsets.UTF_8);
                    callback(id, code, text);
                } catch (Exception e) {
                    callback(id, 0, String.valueOf(e.getMessage()));
                } finally {
                    if (c != null) c.disconnect();
                }
            });
        }

        @JavascriptInterface
        public boolean saveFile(String name, String mime, String b64) {
            try { writeDownload(name, mime, Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public boolean shareFile(String name, String mime, String b64) {
            try {
                Uri uri = writeDownload(name, mime, Base64.decode(b64, Base64.DEFAULT));
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, uri);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent ch = Intent.createChooser(i, "Share " + name); ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); appCtx().startActivity(ch);
                return true;
            } catch (Exception e) { return false; }
        }

        private static java.net.ServerSocket loop;
        /* Loopback OAuth callback (Sign in with ChatGPT needs http://127.0.0.1:PORT/auth/callback). Returns the bound port or -1. */
        @JavascriptInterface
        public int loopbackStart(int port) {
            try { if (loop != null) loop.close(); } catch (Exception e) {}
            java.net.ServerSocket ss = null;
            int[] ports = {port, 1455, 1456, 1457, 54321, 0};
            for (int pt : ports) {
                try { ss = new java.net.ServerSocket(pt, 4, java.net.InetAddress.getByName("127.0.0.1")); break; } catch (Exception e) { ss = null; }
            }
            if (ss == null) return -1;
            loop = ss;
            final java.net.ServerSocket srv = ss;
            new Thread(() -> {
                long until = System.currentTimeMillis() + 15 * 60 * 1000;
                try {
                    srv.setSoTimeout(30000);
                    while (System.currentTimeMillis() < until && !srv.isClosed()) {
                        java.net.Socket sk;
                        try { sk = srv.accept(); } catch (java.net.SocketTimeoutException te) { continue; }
                        try {
                            sk.setSoTimeout(5000);
                            java.io.BufferedReader rd = new java.io.BufferedReader(new java.io.InputStreamReader(sk.getInputStream(), StandardCharsets.UTF_8));
                            String line = rd.readLine();
                            String path = line == null ? "" : line.split(" ").length > 1 ? line.split(" ")[1] : "";
                            boolean hit = path.startsWith("/auth/callback");
                            String html = hit
                                ? "<!doctype html><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;background:#F6F5F1;color:#151515;display:grid;place-items:center;height:90vh;text-align:center'><div><h2>You're signed in</h2><p style='color:#6B675C'>ChatGPT is connected to Atlas.</p><a href='atlasapp://signed-in' style='display:inline-block;margin-top:14px;padding:12px 22px;border-radius:999px;background:#151515;color:#fff;text-decoration:none'>Open Atlas</a></div><script>setTimeout(function(){location.href='atlasapp://signed-in'},400)</script>"
                                : "Not found";
                            byte[] b = html.getBytes(StandardCharsets.UTF_8);
                            OutputStream os = sk.getOutputStream();
                            os.write(("HTTP/1.1 " + (hit ? "200 OK" : "404 Not Found") + "\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + b.length + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8));
                            os.write(b); os.flush(); sk.close();
                            if (hit) {
                                final String full = "http://127.0.0.1:" + srv.getLocalPort() + path;
                                runJs("window.__atlasLoop && __atlasLoop(" + JSONObject.quote(full) + ")");
                                ui.post(() -> { try { Intent i = new Intent(appCtx(), MainActivity.class); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT); appCtx().startActivity(i); } catch (Exception e) {} });
                                break;
                            }
                        } catch (Exception e) { try { sk.close(); } catch (Exception x) {} }
                    }
                } catch (Exception e) {}
                try { srv.close(); } catch (Exception e) {}
            }, "atlas-loopback").start();
            keepAlive(1, "Waiting for ChatGPT sign-in…");
            return ss.getLocalPort();
        }
        @JavascriptInterface
        public void authOpen(final String url, final String prefix) {
            ui.post(() -> {
                if (act == null) { open(url); return; }
                final android.app.Dialog d = new android.app.Dialog(act, android.R.style.Theme_Material_Light_NoActionBar);
                final WebView w = new WebView(act);
                WebSettings st = w.getSettings();
                st.setJavaScriptEnabled(true); st.setDomStorageEnabled(true);
                st.setUserAgentString(st.getUserAgentString().replace("; wv", "").replaceAll("Version/[0-9.]+ ", ""));
                android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(w, true);
                final boolean[] got = {false};
                w.setWebViewClient(new WebViewClient() {
                    boolean grab(String u) {
                        if (u == null || !u.startsWith(prefix) || got[0]) return u != null && u.startsWith(prefix);
                        got[0] = true;
                        runJs("window.__atlasLoop && __atlasLoop(" + JSONObject.quote(u) + ")");
                        ui.post(() -> { try { d.dismiss(); } catch (Exception e) {} });
                        return true;
                    }
                    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                        String u = r.getUrl().toString();
                        if (grab(u)) return true;
                        String sc = r.getUrl().getScheme();
                        return !("http".equals(sc) || "https".equals(sc));
                    }
                    @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap f) {
                        if (grab(u)) { v.stopLoading(); return; }
                        super.onPageStarted(v, u, f);
                    }
                });
                d.setContentView(w);
                d.setOnDismissListener(x -> { try { w.destroy(); } catch (Exception e) {} if (!got[0]) runJs("window.__atlasAuthClosed && __atlasAuthClosed()"); });
                d.show();
                w.loadUrl(url);
            });
        }
        @JavascriptInterface
        public void loopbackStop() { try { if (loop != null) loop.close(); } catch (Exception e) {} }

        @JavascriptInterface
        public void openUrl(String url) { ui.post(() -> open(url)); }

        @JavascriptInterface
        public void keepAlive(int n, String text) {
            ui.post(() -> {
                Context c = appCtx();
                Intent i = new Intent(c, WorkService.class);
                if (n > 0) {
                    i.putExtra("text", text);
                    if (Build.VERSION.SDK_INT >= 33 && act != null && act.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) act.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7);
                    try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception ignored) {}
                } else c.stopService(i);
            });
        }

        @JavascriptInterface
        public void notify(String title, String body) { if (act == null || !act.hasWindowFocus()) postNote(title, body); }

        @JavascriptInterface
        public void browserOpen(String url) {
            if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) return;
            ui.post(() -> { ensureAgent(); agentLoading = true; agent.loadUrl(url); });
        }

        @JavascriptInterface
        public void browserBack() { ui.post(() -> { ensureAgent(); if (agent.canGoBack()) { agentLoading = true; agent.goBack(); } }); }

        @JavascriptInterface
        public boolean browserLoading() { return agentLoading; }

        @JavascriptInterface
        public void browserEval(final int id, final String js) {
            ui.post(() -> { ensureAgent(); agent.evaluateJavascript(js, v -> callback(id, 200, v)); });
        }


        /* ---- voice in ---- */
        @JavascriptInterface
        public void voiceStart(final String lang) {
            ui.post(() -> {
                if (act == null) { voiceEv("error", "closed"); return; }
                if (act.checkSelfPermission("android.permission.RECORD_AUDIO") != PackageManager.PERMISSION_GRANTED) {
                    act.requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 9); voiceEv("error", "perm"); return;
                }
                if (!android.speech.SpeechRecognizer.isRecognitionAvailable(act)) { voiceEv("error", "unavailable"); return; }
                if (sr != null) sr.destroy();
                sr = android.speech.SpeechRecognizer.createSpeechRecognizer(act);
                sr.setRecognitionListener(new android.speech.RecognitionListener() {
                    public void onReadyForSpeech(Bundle b) { voiceEv("ready", ""); }
                    public void onBeginningOfSpeech() {}
                    public void onRmsChanged(float v) { voiceEv("level", String.valueOf(v)); }
                    public void onBufferReceived(byte[] b) {}
                    public void onEndOfSpeech() { voiceEv("end", ""); }
                    public void onError(int e) { voiceEv("error", String.valueOf(e)); }
                    public void onResults(Bundle b) { java.util.ArrayList<String> r = b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION); voiceEv("final", r != null && !r.isEmpty() ? r.get(0) : ""); }
                    public void onPartialResults(Bundle b) { java.util.ArrayList<String> r = b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION); if (r != null && !r.isEmpty()) voiceEv("partial", r.get(0)); }
                    public void onEvent(int t, Bundle b) {}
                });
                Intent i = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, lang == null || lang.isEmpty() ? "en-IN" : lang);
                i.putExtra(android.speech.RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                sr.startListening(i);
            });
        }
        @JavascriptInterface
        public void voiceStop() { ui.post(() -> { if (sr != null) sr.stopListening(); }); }

        /* ---- voice out ---- */
        @JavascriptInterface
        public void speak(final String text, final String lang) {
            ui.post(() -> {
                final Runnable go = () -> {
                    java.util.Locale loc = java.util.Locale.forLanguageTag(lang == null || lang.isEmpty() ? "en-IN" : lang);
                    if (tts.isLanguageAvailable(loc) >= 0) tts.setLanguage(loc);
                    String t = text.length() > 3900 ? text.substring(0, 3900) : text;
                    tts.speak(t, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "atlas");
                };
                if (tts != null && ttsReady) { go.run(); return; }
                tts = new android.speech.tts.TextToSpeech(appCtx(), st -> { ttsReady = st == android.speech.tts.TextToSpeech.SUCCESS; if (ttsReady) {
                    tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
                        public void onStart(String id) {} public void onDone(String id) { voiceEv("spoken", ""); } public void onError(String id) { voiceEv("spoken", ""); } });
                    go.run(); } else voiceEv("spoken", ""); });
            });
        }
        @JavascriptInterface
        public void speakStop() { ui.post(() -> { if (tts != null) tts.stop(); }); }

        /* ---- app lock ---- */
        @JavascriptInterface
        public boolean canAuth() {
            try { android.app.KeyguardManager km = (android.app.KeyguardManager) appCtx().getSystemService(Context.KEYGUARD_SERVICE); return km != null && km.isDeviceSecure(); } catch (Exception e) { return false; }
        }
        @JavascriptInterface
        public void authenticate() {
            ui.post(() -> {
                if (act == null) { runJs("window.__atlasLock && __atlasLock(false,'closed')"); return; }
                try {
                    android.hardware.biometrics.BiometricPrompt.Builder b = new android.hardware.biometrics.BiometricPrompt.Builder(act).setTitle("Unlock Atlas").setSubtitle("Use your fingerprint or screen lock");
                    if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                    else b.setDeviceCredentialAllowed(true);
                    b.build().authenticate(new android.os.CancellationSignal(), act.getMainExecutor(), new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) { runJs("window.__atlasLock && __atlasLock(true,'')"); }
                        @Override public void onAuthenticationError(int code, CharSequence msg) { runJs("window.__atlasLock && __atlasLock(false," + JSONObject.quote(String.valueOf(msg)) + ")"); }
                    });
                } catch (Exception e) { runJs("window.__atlasLock && __atlasLock(false," + JSONObject.quote(String.valueOf(e.getMessage())) + ")"); }
            });
        }

        /* ---- export as PDF (system print) ---- */
        @JavascriptInterface
        public void printHtml(final String name, final String html) {
            ui.post(() -> {
                if (act == null) return;
                final WebView pw = new WebView(act);
                pw.setWebViewClient(new WebViewClient() {
                    @Override public void onPageFinished(WebView v, String u) {
                        android.print.PrintManager pm = (android.print.PrintManager) act.getSystemService(Context.PRINT_SERVICE);
                        if (pm != null) pm.print(name, v.createPrintDocumentAdapter(name), new android.print.PrintAttributes.Builder().setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4).build());
                        printKeep = v;
                    }
                });
                pw.loadDataWithBaseURL(BASE, html, "text/html", "utf-8", null);
            });
        }

        /* ---- automations ---- */
        @JavascriptInterface
        public void alarmSet(String id, double at) { Alarms.set(appCtx(), id, (long) at); }
        @JavascriptInterface
        public void alarmCancel(String id) { Alarms.cancel(appCtx(), id); }
        @JavascriptInterface
        public void notifyAlways(String title, String body) { postNote(title, body); }

        @JavascriptInterface
        public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) appCtx().getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Atlas", text));
        }

        @JavascriptInterface
        public String paste() {
            try {
                ClipboardManager cm = (ClipboardManager) appCtx().getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm == null || !cm.hasPrimaryClip()) return "";
                CharSequence t = cm.getPrimaryClip().getItemAt(0).coerceToText(appCtx());
                return t == null ? "" : t.toString();
            } catch (Exception e) { return ""; }
        }
    }
}
