package com.sharetoswiggy.app;

import android.Manifest;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONException;
import org.json.JSONObject;

// The app icon opens this: the setup the first time (server link, automatic screenshots, location), then the web app.
// The setup is a page in the app (assets/setup.html) in the same design as the web app; it talks to Android through Setup.
public class MainActivity extends WebActivity {
    static final String SETUP = "setup";
    static final String[] LOCATION = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION };

    private boolean inSetup;
    private String problem;   // why the web app didn't open, shown on the setup page
    private String loaded;    // the link the web app was opened from

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(0xFFFF5200);
        if (getIntent().getBooleanExtra(SETUP, false) || !Server.saved(this)) showSetup();
        else showWeb();
    }

    @Override protected void onResume() {
        super.onResume();
        if (inSetup) refreshSetup(); // back from Android's settings: show what changed
        else if (loaded != null && !loaded.equals(Server.typed(this))) showWeb(); // the link changed in settings
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        Locator.start(this);
        if (inSetup) refreshSetup();
    }

    private void showWeb() {
        String t = Server.typed(this);
        setContentView(makeWeb(Server.base(t)));
        inSetup = false;
        loaded = t;
        if (Locator.allowed(this)) Locator.start(this);
        web.loadUrl(Server.withKey(t, "/"));
    }

    @Override void offline(String why) {
        if (inSetup) return; // the setup page is the fallback itself: never reload it in a loop
        problem ="Couldn't open Share to Swiggy from " + Server.address(this) + " (" + why + "). Is the server running, and is the link right?";
        showSetup();
    }

    private void showSetup() {
        WebView w = makeWeb("file:///android_asset/");
        w.addJavascriptInterface(new Setup(), "Setup");
        setContentView(w);
        inSetup = true;
        loaded = null;
        w.loadUrl("file:///android_asset/setup.html");
    }

    private void refreshSetup() {
        if (web != null) web.evaluateJavascript("window.refresh && refresh()", null);
    }

    private boolean shotsOn() {
        if (ShotService.running != null) return true;
        String on = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        ComponentName me = new ComponentName(this, ShotService.class);
        return on != null && (on.contains(me.flattenToString()) || on.contains(me.flattenToShortString()));
    }

    // What the setup page can ask of Android. Called on a background thread.
    public final class Setup {
        @JavascriptInterface public String state() {
            JSONObject s = new JSONObject();
            try {
                s.put("typed", Server.typed(MainActivity.this));
                s.put("shots", shotsOn());
                s.put("location", Locator.allowed(MainActivity.this));
                if (problem != null) s.put("problem", problem);
            } catch (JSONException ignored) {}
            problem = null;
            return s.toString();
        }

        @JavascriptInterface public void check(String typed) {
            String result = Server.check(typed);
            runOnUiThread(() -> { if (web != null) web.evaluateJavascript("onCheck(" + JSONObject.quote(result == null ? "" : result) + ")", null); });
        }

        @JavascriptInterface public void openAccessibility() { startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); }

        @JavascriptInterface public void openAppInfo() {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
        }

        @JavascriptInterface public void askLocation() { runOnUiThread(() -> requestPermissions(LOCATION, 1)); }

        @JavascriptInterface public void open(String typed) {
            Server.save(MainActivity.this, typed);
            runOnUiThread(() -> {
                if (isTaskRoot()) showWeb();
                else finish(); // opened from the app or a pop-up: go back there
            });
        }
    }
}
