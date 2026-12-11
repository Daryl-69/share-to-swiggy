package com.sharetoswiggy.app;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.graphics.Bitmap;
import android.hardware.HardwareBuffer;
import android.view.Display;
import android.view.accessibility.AccessibilityEvent;
import java.util.function.Consumer;

// Takes a screenshot when a reel is shared to the app, because Instagram passes on only the link.
// Its settings (res/xml/shot_service.xml) give it no window content and no other app's events.
public class ShotService extends AccessibilityService {
    static volatile ShotService running;

    @Override protected void onServiceConnected() { running = this; }

    @Override public boolean onUnbind(Intent intent) {
        running = null;
        return super.onUnbind(intent);
    }

    @Override public void onDestroy() {
        running = null;
        super.onDestroy();
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent event) {}

    @Override public void onInterrupt() {}

    // Hands over the screen as a normal bitmap, or null if Android refused (a protected window, or too soon after the last one).
    void shoot(Consumer<Bitmap> done) {
        takeScreenshot(Display.DEFAULT_DISPLAY, getMainExecutor(), new TakeScreenshotCallback() {
            @Override public void onSuccess(ScreenshotResult result) {
                HardwareBuffer buffer = result.getHardwareBuffer();
                Bitmap shared = Bitmap.wrapHardwareBuffer(buffer, result.getColorSpace());
                Bitmap copy = shared == null ? null : shared.copy(Bitmap.Config.ARGB_8888, false);
                buffer.close();
                done.accept(copy);
            }

            @Override public void onFailure(int errorCode) { done.accept(null); }
        });
    }
}
