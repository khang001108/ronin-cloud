package app.ronin;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;

public class Main extends Activity {
    static final String HOME = "https://ronin-cloud.vercel.app";
    WebView web;
    ValueCallback<Uri[]> picking;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(this, "RoninApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith(HOME)) return false;
                open(url); return true;
            }
            @Override public void onPageFinished(WebView v, String url) {
                // Ghi nhớ tên file trước mỗi lần web bấm tải xuống
                v.evaluateJavascript("(function(){if(window.__r)return;window.__r=1;var c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__dl=this.download;return c.call(this)}})()", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                startActivityForResult(i, 1);
                return true;
            }
        });
        web.setDownloadListener(new DownloadListener() {
            @Override public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                if (!url.startsWith("blob:")) { open(url); return; }
                web.evaluateJavascript("fetch('" + url + "').then(function(r){return r.blob()}).then(function(b){var n=window.__dl||'ronin-file',i=0,id=RoninApp.create(n);(function next(){if(i>=b.size){RoninApp.done(id);return}var f=new FileReader();f.onload=function(){RoninApp.append(id,f.result.split(',')[1]);i+=1048576;next()};f.readAsDataURL(b.slice(i,i+1048576))})()})", null);
            }
        });
        if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[] { Manifest.permission.WRITE_EXTERNAL_STORAGE }, 2);
        if (b == null) web.loadUrl(HOME); else web.restoreState(b);
    }

    void open(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { toast("Không mở được liên kết"); }
    }
    void toast(final String s) {
        runOnUiThread(new Runnable() { public void run() { Toast.makeText(Main.this, s, Toast.LENGTH_LONG).show(); } });
    }

    // Ghi từng khối 1 MB, không dồn cả file vào bộ nhớ Java
    @JavascriptInterface public String create(String name) {
        name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
        File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        dir.mkdirs();
        File f = new File(dir, name);
        for (int n = 1; f.exists(); n++) f = new File(dir, "(" + n + ") " + name);
        try { f.createNewFile(); } catch (IOException e) { toast("Không lưu được: " + e.getMessage()); }
        busy(true);
        return f.getPath();
    }
    @JavascriptInterface public void append(String path, String data) {
        try (FileOutputStream o = new FileOutputStream(path, true)) { o.write(Base64.decode(data, Base64.DEFAULT)); }
        catch (IOException e) { toast("Không lưu được: " + e.getMessage()); }
    }
    @JavascriptInterface public void done(String path) {
        MediaScannerConnection.scanFile(this, new String[] { path }, null, null);
        busy(false);
        notify("Đã lưu vào Download: " + new File(path).getName());
    }
    @JavascriptInterface public void busy(boolean on) {
        Intent i = new Intent(this, Keep.class);
        if (on) startService(i); else stopService(i);
    }
    @JavascriptInterface public void notify(String text) {
        PendingIntent tap = PendingIntent.getActivity(this, 0, new Intent(this, Main.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new Notification.Builder(this).setSmallIcon(R.drawable.icon).setContentTitle("Ronin Share").setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(tap).setAutoCancel(true).setDefaults(Notification.DEFAULT_ALL).build();
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify((int) System.currentTimeMillis(), n);
    }

    @Override protected void onActivityResult(int code, int result, Intent d) {
        if (code != 1 || picking == null) return;
        Uri[] out = null;
        if (result == RESULT_OK && d != null) {
            if (d.getClipData() != null) {
                out = new Uri[d.getClipData().getItemCount()];
                for (int i = 0; i < out.length; i++) out[i] = d.getClipData().getItemAt(i).getUri();
            } else if (d.getData() != null) out = new Uri[] { d.getData() };
        }
        picking.onReceiveValue(out);
        picking = null;
    }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
