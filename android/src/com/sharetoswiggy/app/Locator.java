package com.sharetoswiggy.app;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationManager;
import java.util.List;
import java.util.Locale;

// The phone's location for the page, which asks for it through the AndroidApp bridge:
// the page is served over plain http, where Android's WebView won't give it out.
final class Locator {
    private Locator() {}

    private static volatile String latest = "";

    static boolean allowed(Context c) {
        return c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    // "lat,lng" once known, "" while waiting for a fix, "off" when location is denied or switched off.
    static String latest() { return latest; }

    // The freshest fix the phone already has, at once, then a current one.
    static void start(Context c) {
        if (!allowed(c)) { latest = "off"; return; }
        LocationManager lm = c.getSystemService(LocationManager.class);
        List<String> providers = lm.getProviders(true);
        Location best = null;
        try {
            for (String p : providers) {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
        } catch (SecurityException e) {
            latest = "off";
            return;
        }
        if (best != null) latest = format(best);
        else if ("off".equals(latest)) latest = "";

        String provider = providers.contains("fused") ? "fused"
            : providers.contains(LocationManager.NETWORK_PROVIDER) ? LocationManager.NETWORK_PROVIDER
            : providers.contains(LocationManager.GPS_PROVIDER) ? LocationManager.GPS_PROVIDER : null;
        if (provider == null || !lm.isLocationEnabled()) {
            if (best == null) latest = "off";
            return;
        }
        try {
            lm.getCurrentLocation(provider, null, c.getMainExecutor(), l -> {
                if (l != null) latest = format(l);
                else if (latest.isEmpty()) latest = "off";
            });
        } catch (RuntimeException e) { // SecurityException if revoked meanwhile, IllegalArgumentException for an odd provider
            if (latest.isEmpty()) latest = "off";
        }
    }

    private static String format(Location l) {
        return String.format(Locale.US, "%.6f,%.6f", l.getLatitude(), l.getLongitude());
    }
}
