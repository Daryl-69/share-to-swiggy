package com.sharetoswiggy.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore;
import java.io.File;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

// The web app from the laptop in a WebView, doing what a browser would: Swiggy links open outside
// (in the Swiggy app when it's installed), "Add a screenshot" opens the picker, and the page gets the
// phone's location through the AndroidApp bridge.
public class WebActivity extends Activity {
    private static final int PICK = 7, SCAN = 8;
    WebView web;
    private ValueCallback<Uri[]> picking;

    WebView makeWeb(String address) {
        WebView w = new WebView(this);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        w.addJavascriptInterface(new Bridge(), "AndroidApp");
        final Uri home = Uri.parse(address);
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (sameServer(u, home)) return false;
                openOutside(u);
                return true;
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) offline(String.valueOf(error.getDescription()));
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picking != null) picking.onReceiveValue(null);
                picking = callback;
                try {
                    if (params.isCaptureEnabled()) { // "Scan a dish or product": straight to the camera
                        new File(getCacheDir(), "scan.jpg").delete();
                        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, Scans.SCAN)
                            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        camera.setClipData(ClipData.newRawUri("", Scans.SCAN)); // carries the write grant to the camera app
                        startActivityForResult(camera, SCAN);
                    } else {
                        startActivityForResult(params.createIntent(), PICK);
                    }
                    return true;
                } catch (ActivityNotFoundException e) {
                    picking = null;
                    return false;
                }
            }
        });
        web = w;
        return w;
    }

    static boolean sameServer(Uri a, Uri b) {
        return a.getHost() != null && a.getHost().equalsIgnoreCase(b.getHost())
            && a.getPort() == b.getPort() && String.valueOf(a.getScheme()).equals(b.getScheme());
    }

    // The laptop didn't answer; each screen says so in its own way.
    void offline(String why) {}

    void openOutside(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No app on this phone opens " + u, Toast.LENGTH_LONG).show();
        }
    }

    void openSetup() {
        startActivity(new Intent(this, MainActivity.class).putExtra(MainActivity.SETUP, true));
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (picking == null) return;
        if (request == PICK) picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        if (request == SCAN) {
            boolean took = result == RESULT_OK && new File(getCacheDir(), "scan.jpg").length() > 0;
            picking.onReceiveValue(took ? new Uri[] { Scans.SCAN } : null);
        }
        picking = null;
    }

    @Override public void onBackPressed() {
        if (web != null && web.isAttachedToWindow() && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    public final class Bridge {
        @JavascriptInterface public String location() { return Locator.latest(); }

        @JavascriptInterface public void openSetup() { WebActivity.this.openSetup(); }

        @JavascriptInterface public void close() { runOnUiThread(WebActivity.this::finish); }
    }
}
