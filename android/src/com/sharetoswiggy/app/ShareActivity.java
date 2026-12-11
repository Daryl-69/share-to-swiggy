package com.sharetoswiggy.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Size;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

// What "Share to Swiggy" in the share menu opens. It stays invisible while the share sheet closes,
// screenshots the reel (when automatic screenshots are on), and pops up over the app you shared from
// while the laptop reads the reel and finds it on Swiggy.
public class ShareActivity extends WebActivity {
    private static final long SETTLE_MS = 700; // the share sheet's closing animation, so the screenshot shows the reel

    private interface Picture { byte[] get() throws Exception; }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Intent in = getIntent();
        final String text = in.getStringExtra(Intent.EXTRA_TEXT);
        final String title = in.getStringExtra(Intent.EXTRA_SUBJECT);
        final Uri image = in.getParcelableExtra(Intent.EXTRA_STREAM);
        if (Locator.allowed(this)) Locator.start(this);

        final ShotService shots = ShotService.running;
        if (image != null) send(title, text, () -> jpeg(decode(image)));
        else if (shots != null && text != null) {
            new Handler(Looper.getMainLooper()).postDelayed(() -> shots.shoot(shot -> send(title, text, () -> jpeg(shot))), SETTLE_MS);
        } else send(title, text, () -> null);
    }

    // Shows the pop-up at once, then sends the share to the laptop and opens what it found.
    private void send(String title, String text, Picture picture) {
        if (isFinishing()) return;
        final String typed = Server.typed(this), address = Server.base(typed);
        popUp(makeWeb(address), 0.88f);
        web.loadDataWithBaseURL(ASSETS, page("<p><span class='spin'></span>Sending it to Share to Swiggy…</p>"), "text/html", "utf-8", null);
        if (!Locator.allowed(this)) requestPermissions(MainActivity.LOCATION, 1);
        new Thread(() -> {
            byte[] jpeg = null;
            try { jpeg = picture.get(); } catch (Exception ignored) {} // without a picture, the page asks for one
            String page = null, problem = null;
            try { page = Server.share(typed, title, text, jpeg); } catch (IOException e) { problem = e.getMessage(); }
            final String p = page, why = problem;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                if (p != null) web.loadUrl(Server.withKey(typed, p) + "&popup=1"); // the page's compact header, for a sheet
                else offline(why);
            });
        }).start();
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        Locator.start(this); // sets "off" if refused, so the page stops waiting
    }

    @Override public void onBackPressed() { finish(); } // the page has no pages to go back to, only the "Sending…" note

    // The server didn't answer: say so in the sheet, in the app's own design (assets/app.css).
    @Override void offline(String why) {
        web.loadDataWithBaseURL(ASSETS, page("<h2>Can't reach Share to Swiggy</h2><p>The server at " + esc(Server.address(this))
            + " didn't answer. Check the phone's internet connection. If it's your own laptop, is the server running, with the tunnel on away from its Wi-Fi?</p>"
            + (why == null ? "" : "<p>" + esc(why) + "</p>")
            + "<div class='row'><button class='btn' onclick='AndroidApp.openSetup();AndroidApp.close()'>Settings</button>"
            + "<button class='btn' onclick='AndroidApp.close()'>Close</button></div>"), "text/html", "utf-8", null);
    }

    private static final String ASSETS = "file:///android_asset/";

    private static String page(String body) {
        return "<!doctype html><meta name='viewport' content='width=device-width,initial-scale=1'><link rel='stylesheet' href='app.css'><div class='note'>" + body + "</div>";
    }

    private static String esc(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }

    // A sheet over the bottom of the screen; tapping above it closes it.
    private void popUp(View content, float share) {
        LinearLayout sheet = new LinearLayout(this);
        sheet.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        float r = dp(20);
        bg.setCornerRadii(new float[] { r, r, r, r, 0, 0, 0, 0 });
        sheet.setBackground(bg);
        View handle = new View(this);
        GradientDrawable pill = new GradientDrawable();
        pill.setColor(0xFFD6D6DB);
        pill.setCornerRadius(dp(3));
        handle.setBackground(pill);
        LinearLayout.LayoutParams hp = new LinearLayout.LayoutParams(dp(40), dp(5));
        hp.gravity = Gravity.CENTER_HORIZONTAL;
        hp.setMargins(0, dp(10), 0, dp(8));
        sheet.addView(handle, hp);
        sheet.addView(content, new LinearLayout.LayoutParams(-1, share > 0 ? 0 : -2, share > 0 ? 1f : 0f));

        Window w = getWindow();
        int height = share > 0 ? Math.round(getResources().getDisplayMetrics().heightPixels * share) : WindowManager.LayoutParams.WRAP_CONTENT;
        w.setLayout(WindowManager.LayoutParams.MATCH_PARENT, height);
        w.setGravity(Gravity.BOTTOM);
        w.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
        w.setDimAmount(0.5f);
        setContentView(sheet);
        setFinishOnTouchOutside(true);
    }

    // Phone screenshots are big; a 1800-pixel JPEG reads just as well and sends fast.
    private static byte[] jpeg(Bitmap b) {
        if (b == null) return null;
        float s = Math.min(1f, 1800f / Math.max(b.getWidth(), b.getHeight()));
        if (s < 1f) b = Bitmap.createScaledBitmap(b, Math.round(b.getWidth() * s), Math.round(b.getHeight() * s), true);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 85, out);
        return out.toByteArray();
    }

    private Bitmap decode(Uri uri) throws IOException {
        return ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), uri), (decoder, info, source) -> {
            Size size = info.getSize();
            float s = Math.min(1f, 1800f / Math.max(size.getWidth(), size.getHeight()));
            decoder.setTargetSize(Math.max(1, Math.round(size.getWidth() * s)), Math.max(1, Math.round(size.getHeight() * s)));
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
        });
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
