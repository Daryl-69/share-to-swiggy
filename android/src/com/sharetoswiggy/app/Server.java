package com.sharetoswiggy.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

// The Share to Swiggy server on the laptop: its address, and sending it a share.
final class Server {
    private Server() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    static boolean saved(Context c) { return prefs(c).contains("server"); }

    // What was typed, key included, e.g. "https://abc.trycloudflare.com/?key=XYZ".
    static String typed(Context c) { return prefs(c).getString("server", Defaults.SERVER); }

    static String address(Context c) { return base(typed(c)); }

    static void save(Context c, String typed) { prefs(c).edit().putString("server", typed.trim()).apply(); }

    // "10.0.0.5:3000/?key=X" becomes "http://10.0.0.5:3000".
    static String base(String typed) {
        Uri u = Uri.parse(withScheme(typed));
        return u.getScheme() + "://" + u.getEncodedAuthority();
    }

    static String key(String typed) {
        String k = Uri.parse(withScheme(typed)).getQueryParameter("key");
        return k == null ? "" : k;
    }

    // A page or API address on the server, with the access key when there is one.
    static String withKey(String typed, String path) {
        String url = base(typed) + path, k = key(typed);
        return k.isEmpty() ? url : url + (url.contains("?") ? "&" : "?") + "key=" + Uri.encode(k);
    }

    private static String withScheme(String typed) {
        String s = typed.trim();
        return s.startsWith("http://") || s.startsWith("https://") ? s : "http://" + s;
    }

    // Null when the server answers, otherwise what went wrong.
    static String check(String typed) {
        String address = base(typed);
        try {
            HttpURLConnection c = open(withKey(typed, "/api/status"));
            int code = c.getResponseCode();
            c.disconnect();
            if (code == 401) return "The server wants its key: paste the whole link, with ?key=… at the end.";
            return code == 200 ? null : "The server answered with error " + code + ".";
        } catch (IOException e) {
            return "Can't reach " + address + ". Is the server running, and is the address right?";
        }
    }

    // Posts the share the way the web app's share target does, and returns the page to open, like "/?share=…".
    static String share(String typed, String title, String text, byte[] jpeg) throws IOException {
        String b = "----ShareToSwiggy" + System.nanoTime();
        HttpURLConnection c = open(withKey(typed, "/share"));
        c.setInstanceFollowRedirects(false);
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + b);
        try (OutputStream o = c.getOutputStream()) {
            field(o, b, "title", title);
            field(o, b, "text", text);
            if (jpeg != null) {
                o.write(("--" + b + "\r\nContent-Disposition: form-data; name=\"image\"; filename=\"reel.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n").getBytes(StandardCharsets.UTF_8));
                o.write(jpeg);
                o.write("\r\n".getBytes(StandardCharsets.UTF_8));
            }
            o.write(("--" + b + "--\r\n").getBytes(StandardCharsets.UTF_8));
        }
        int code = c.getResponseCode();
        String page = c.getHeaderField("Location");
        c.disconnect();
        if (code == 401) throw new IOException("The server wants its key: in Settings, paste the whole link, with ?key=… at the end.");
        if (code != 303 || page == null) throw new IOException("The server answered with error " + code + ".");
        return page;
    }

    private static void field(OutputStream o, String b, String name, String value) throws IOException {
        if (value == null) return;
        o.write(("--" + b + "\r\nContent-Disposition: form-data; name=\"" + name + "\"\r\n\r\n" + value + "\r\n").getBytes(StandardCharsets.UTF_8));
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(4000);
        c.setReadTimeout(20000);
        return c;
    }
}
