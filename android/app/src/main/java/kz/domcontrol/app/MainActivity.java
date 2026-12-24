package kz.domcontrol.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebChromeClient;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
    // Основной режим: интерфейс загружается с сайта DomControl, поэтому любые
    // изменения (новые кнопки, экраны, стили) приходят сразу после деплоя сайта
    // без переустановки APK. Локальная копия в assets используется как офлайн-резерв.
    private static final String REMOTE_URL = "https://domcontrol-chi.vercel.app/?native=android&v=6";
    private static final String LOCAL_URL = "https://appassets.androidplatform.net/assets/DomControl.html?native=android&v=6";
    private static final String MANIFEST_URL = "https://domcontrol-chi.vercel.app/app-version.json";
    private static final String APK_URL = "https://domcontrol-chi.vercel.app/DomControl-Android.apk";

    private WebView webView;
    private boolean localFallback = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(11, 11, 15));
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportMultipleWindows(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        // Всегда читаем свежий HTML из assets после обновления APK,
        // иначе WebView может показать старую закэшированную сборку.
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        webView.clearCache(true);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String host = url.getHost();
                if ("domcontrol-chi.vercel.app".equals(host)
                        || "appassets.androidplatform.net".equals(host)) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (Exception ignored) {
                    // внешнее приложение не найдено
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                // Нет интернета или сайт недоступен — открываем встроенную офлайн-копию.
                if (request != null && request.isForMainFrame() && !localFallback) {
                    localFallback = true;
                    view.loadUrl(LOCAL_URL);
                }
            }
        });

        webView.addJavascriptInterface(new ReceiptBridge(), "AndroidFiles");
        webView.setWebChromeClient(new WebChromeClient());
        webView.loadUrl(REMOTE_URL);
        checkForUpdates();
    }

    /** Автообновление APK: проверяем app-version.json и предлагаем установить новую версию. */
    private void checkForUpdates() {
        new Thread(() -> {
            try {
                URL url = new URL(MANIFEST_URL + "?t=" + System.currentTimeMillis());
                HttpURLConnection connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(8000);
                connection.setRequestProperty("User-Agent", "DomControl-Android/" + BuildConfig.VERSION_NAME);
                connection.setRequestProperty("Cache-Control", "no-cache");
                if (connection.getResponseCode() != 200) return;
                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) body.append(line);
                }
                connection.disconnect();
                JSONObject android = new JSONObject(body.toString()).optJSONObject("android");
                if (android == null) return;
                int code = android.optInt("versionCode", BuildConfig.VERSION_CODE);
                if (code <= BuildConfig.VERSION_CODE) return;
                final String versionName = android.optString("versionName", "");
                final String apkUrl = android.optString("url", APK_URL);
                runOnUiThread(() -> new AlertDialog.Builder(MainActivity.this)
                        .setTitle("Доступно обновление DomControl")
                        .setMessage("Новая версия " + versionName
                                + " уже доступна. Скачать и установить обновление? Вход и данные сохранятся.")
                        .setPositiveButton("Обновить", (dialog, which) -> {
                            try {
                                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)));
                            } catch (Exception ignored) {
                                // браузер не найден
                            }
                        })
                        .setNegativeButton("Позже", null)
                        .show());
            } catch (Exception ignored) {
                // нет интернета или манифест недоступен — продолжаем работу
            }
        }).start();
    }

    /** Сохранение чека, CSV-экспорта и других файлов из WebView в «Загрузки». */
    private class ReceiptBridge {
        @JavascriptInterface
        public void saveFile(String base64, String filename, String mime) {
            saveToDownloads(base64, filename, mime, "Файл сохранён в папку «Загрузки»: ");
        }

        @JavascriptInterface
        public void saveReceipt(String base64, String filename, String mime) {
            saveToDownloads(base64, filename, mime, "Чек сохранён в папку «Загрузки»: ");
        }

        private void saveToDownloads(String base64, String filename, String mime, String prefix) {
            String safeName = filename == null ? "domcontrol.txt" : filename.replaceAll("[\\\\/:*?\"<>|]", "_");
            String safeMime = (mime == null || mime.isEmpty()) ? "application/octet-stream" : mime;
            try {
                byte[] data = Base64.decode(base64, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri uri = getContentResolver().insert(
                            MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) throw new IllegalStateException("Не удалось создать файл");
                    try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                        if (out == null) throw new IllegalStateException("Нет доступа к файлу");
                        out.write(data);
                    }
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir == null) dir = getFilesDir();
                    if (!dir.exists()) dir.mkdirs();
                    File file = new File(dir, safeName);
                    try (FileOutputStream out = new FileOutputStream(file)) {
                        out.write(data);
                    }
                }
                runOnUiThread(() -> Toast.makeText(
                        MainActivity.this,
                        prefix + safeName,
                        Toast.LENGTH_LONG).show());
            } catch (Exception error) {
                runOnUiThread(() -> Toast.makeText(
                        MainActivity.this,
                        "Не удалось сохранить файл: " + error.getMessage(),
                        Toast.LENGTH_LONG).show());
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
        }
        super.onDestroy();
    }
}
