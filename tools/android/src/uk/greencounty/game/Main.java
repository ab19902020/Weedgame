package uk.greencounty.game;

import android.app.Activity;
import android.app.GameManager;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.view.Display;
import android.view.WindowManager.LayoutParams;
import android.view.View;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.os.CombinedVibration;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.content.Intent;
import android.content.ContentValues;
import android.net.Uri;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.io.FileInputStream;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Hosts the game in a WebView. Assets are served from a virtual https origin
 * (https://appassets.androidplatform.net/) so ES modules, workers, fetch() and WebGPU's
 * secure-context requirement work.
 */
public class Main extends Activity {
  static final String ORIGIN = "https://appassets.androidplatform.net/";
  static final int PICK = 41;
  WebView web;
  ValueCallback<Uri[]> picking;
  @Override protected void onActivityResult(int req, int res, Intent data) {
    if (req == PICK && picking != null) {
      Uri u = res == RESULT_OK && data != null ? data.getData() : null;
      picking.onReceiveValue(u == null ? null : new Uri[] { u }); picking = null; return;
    }
    super.onActivityResult(req, res, data);
  }

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
    setContentView(web);
    immersive();
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.addJavascriptInterface(new Bridge(), "GCNative");
    // (v1.7.14) a page's file picker (Settings › Import a save file): the phone's own document picker
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picking != null) picking.onReceiveValue(null);
        picking = cb;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*");
        try { startActivityForResult(Intent.createChooser(i, "Choose a save file"), PICK); } catch (Exception e) { picking = null; return false; }
        return true;
      }
    });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
        String url = req.getUrl().toString();
        if (!url.startsWith(ORIGIN)) return null;
        String path = req.getUrl().getPath();
        if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
        try {
          if(path.endsWith(".mp4"))return episode(path, req.getRequestHeaders().get("Range"));
          // (v1.7.14) the map from the downloaded world pack, kept in the app's own storage; the APK's copy if it has one
          InputStream in = null;
          if (path.startsWith("/world/") && !path.contains("..")) { File f = new File(getFilesDir(), "pack" + path); if (f.isFile()) in = new FileInputStream(f); }
          if (in == null) in = getAssets().open("www" + path);
          Map<String, String> h = new HashMap<>();
          h.put("Cache-Control", "no-cache");
          return new WebResourceResponse(mime(path), mime(path).startsWith("text") || mime(path).contains("javascript") ? "utf-8" : null, 200, "OK", h, in);
        } catch (Exception e) {
          return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), null);
        }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
        String u = req.getUrl().toString();
        return !u.startsWith(ORIGIN);
      }
    });
    web.loadUrl(ORIGIN + "index.html");
  }

  // (v1.4.1) a game controller's buttons are the game's (the Gamepad API in the page reads them): handed to the
  // WebView and kept there. Left unhandled, Android turns a pad's B button (Circle on a DualShock, the one for back,
  // reload and melee) into Back, and Back closed the game. A pad that sends Back itself is treated the same.
  static boolean fromPad(KeyEvent e) {
    int s = e.getSource();
    return KeyEvent.isGamepadButton(e.getKeyCode()) || (s & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (s & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
  }
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    if (web != null && fromPad(e)) { web.dispatchKeyEvent(e); return true; }
    return super.dispatchKeyEvent(e);
  }
  // the phone's own Back: the pause menu (or out of whatever's open), as the pad's Options does, never out of the game
  @Override public void onBackPressed() {
    if (web == null) { super.onBackPressed(); return; }
    web.evaluateJavascript("(function(){try{var G=window.GC;if(!G||!G.hud||!G.hud.menu)return;var M=G.hud.menu,H=G.hud;"
      + "if(G.radio&&G.radio.opened){G.radio.close();return;}if(G.phone&&G.phone.open){G.phone.toggle(false);return;}"
      + "if(!M.el.hidden)M.close();else if(!H.el('map').hidden)H.toggleMap(false);else M.open();}catch(e){}})()", null);
  }

  private WebResourceResponse episode(String path, String range) throws java.io.IOException {
    android.content.res.AssetFileDescriptor asset = getAssets().openFd("www"+path);
    long size=asset.getLength(), start=0, end=size-1;
    Map<String,String> headers=new HashMap<>();
    headers.put("Accept-Ranges","bytes");
    if(range!=null){
      try {
        if(!range.matches("bytes=[0-9]+-[0-9]*"))throw new NumberFormatException();
        String[] pair=range.substring(6).split("-",-1);
        start=Long.parseLong(pair[0]);
        if(!pair[1].isEmpty())end=Math.min(end,Long.parseLong(pair[1]));
        if(start>end)throw new NumberFormatException();
      }catch(NumberFormatException invalid){
        asset.close();headers.put("Content-Range","bytes */"+size);
        return new WebResourceResponse("video/mp4",null,416,"Range Not Satisfiable",headers,null);
      }
      headers.put("Content-Range","bytes "+start+"-"+end+"/"+size);
    }
    long length=end-start+1;
    headers.put("Content-Length",Long.toString(length));
    android.content.res.AssetFileDescriptor slice=new android.content.res.AssetFileDescriptor(
        asset.getParcelFileDescriptor(),asset.getStartOffset()+start,length);
    return new WebResourceResponse("video/mp4",null,range==null?200:206,range==null?"OK":"Partial Content",headers,slice.createInputStream());
  }

  static String mime(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "application/javascript";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".json")) return "application/json";
    if (p.endsWith(".wasm")) return "application/wasm";
    if (p.endsWith(".png")) return "image/png";
    if (p.endsWith(".jpg")) return "image/jpeg";
    if (p.endsWith(".svg")) return "image/svg+xml";
    if (p.endsWith(".ogg")) return "audio/ogg";
    if (p.endsWith(".glb")) return "model/gltf-binary";
    return "application/octet-stream";
  }

  void immersive() {
    web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) {
    immersive();
    web.evaluateJavascript("window.dispatchEvent(new Event('gcdevicechange'))", null);
  } }
  @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.GC&&GC.save&&GC.save.now()", null); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("window.GC&&GC.audio&&GC.audio.wake&&GC.audio.wake(true)", null); }

  class Bridge {
    @JavascriptInterface public String gameMode() {
      if (Build.VERSION.SDK_INT >= 31) {
        GameManager manager = getSystemService(GameManager.class);
        if (manager != null) switch (manager.getGameMode()) {
          case GameManager.GAME_MODE_PERFORMANCE: return "performance";
          case GameManager.GAME_MODE_BATTERY: return "battery";
          case GameManager.GAME_MODE_STANDARD: return "standard";
          case 4: return "custom";
          default: break;
        }
      }
      return "unavailable";
    }
    @JavascriptInterface public String chipset() { return Build.VERSION.SDK_INT >= 31 ? Build.SOC_MODEL : ""; }
    @JavascriptInterface public float refreshRate() { return getWindowManager().getDefaultDisplay().getRefreshRate(); }
    // (v1.0) how close the phone is to thermal throttling, forecast 10 s ahead: 0 cool, 1.0 where it throttles hard
    // (PowerManager.getThermalHeadroom, Android 11+). -1 when there's no forecast. The game trims its render scale a
    // little from about 0.6 (gfxLab.js ThermalGov) so the GPU's clock is never cut from under it.
    @JavascriptInterface public float thermalHeadroom() {
      if (Build.VERSION.SDK_INT < 30) return -1f;
      try {
        PowerManager pm = getSystemService(PowerManager.class);
        if (pm == null) return -1f;
        float h = pm.getThermalHeadroom(10);
        if (Float.isNaN(h)) {
          // (no forecast on this phone: the current thermal status, mapped onto the same scale)
          int st = pm.getCurrentThermalStatus();
          return st <= PowerManager.THERMAL_STATUS_NONE ? 0.2f : st == PowerManager.THERMAL_STATUS_LIGHT ? 0.7f : st == PowerManager.THERMAL_STATUS_MODERATE ? 0.9f : 1.1f;
        }
        return h;
      } catch (Exception ex) { return -1f; }
    }
    // (v1.0) the frame rate the game is pacing to: the display switches to the lowest mode of the same size whose
    // refresh rate is a whole multiple of it (60 fps on a 120 Hz LTPO panel: 60 Hz, even pacing and less battery; 90
    // or 120 fps: 90 or 120 Hz). 0 hands the choice back to the system.
    @JavascriptInterface public boolean setFrameRate(final float fps) {
      runOnUiThread(new Runnable() { public void run() {
        try {
          Display d = getWindowManager().getDefaultDisplay();
          LayoutParams lp = getWindow().getAttributes();
          if (fps <= 0) { lp.preferredDisplayModeId = 0; lp.preferredRefreshRate = 0; getWindow().setAttributes(lp); return; }
          Display.Mode cur = d.getMode(), best = null;
          for (Display.Mode m : d.getSupportedModes()) {
            if (m.getPhysicalWidth() != cur.getPhysicalWidth() || m.getPhysicalHeight() != cur.getPhysicalHeight()) continue;
            float r = m.getRefreshRate(), k = r / fps;
            if (r + 0.5f < fps || Math.abs(k - Math.round(k)) > 0.03f) continue;
            if (best == null || r < best.getRefreshRate()) best = m;
          }
          if (best != null) { lp.preferredDisplayModeId = best.getModeId(); lp.preferredRefreshRate = best.getRefreshRate(); getWindow().setAttributes(lp); }
        } catch (Exception ex) { /* a display that won't switch */ }
      } });
      return true;
    }
    // a game controller's own rumble motors (DualShock 4, DualSense or any pad with them, over Bluetooth or USB):
    // strong is the low, heavy motor, weak the high one, 0..1, for ms milliseconds. False when there's no pad that can
    @JavascriptInterface public boolean rumble(float strong, float weak, int ms) {
      if (Build.VERSION.SDK_INT < 26 || ms <= 0) return false;
      int a = Math.round(Math.max(0f, Math.min(1f, strong)) * 255), b = Math.round(Math.max(0f, Math.min(1f, weak)) * 255);
      for (int id : InputDevice.getDeviceIds()) {
        InputDevice d = InputDevice.getDevice(id);
        if (d == null) continue;
        int src = d.getSources();
        if ((src & InputDevice.SOURCE_GAMEPAD) != InputDevice.SOURCE_GAMEPAD && (src & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK) continue;
        try {
          if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager vm = d.getVibratorManager();
            int[] ids = vm.getVibratorIds();
            if (ids.length == 0) continue;
            if (a == 0 && b == 0) { vm.cancel(); return true; }
            if (ids.length >= 2) {
              CombinedVibration.ParallelCombination c = CombinedVibration.startParallel();
              if (a > 0) c.addVibrator(ids[0], VibrationEffect.createOneShot(ms, a));
              if (b > 0) c.addVibrator(ids[1], VibrationEffect.createOneShot(ms, b));
              vm.vibrate(c.combine());
            } else vm.vibrate(CombinedVibration.createParallel(VibrationEffect.createOneShot(ms, Math.max(a, b))));
            return true;
          }
          Vibrator v = d.getVibrator();
          if (v != null && v.hasVibrator()) { v.vibrate(VibrationEffect.createOneShot(ms, Math.max(1, Math.max(a, b)))); return true; }
        } catch (Exception ex) { /* a pad that won't rumble */ }
      }
      return false;
    }
    // (v1.7.14) the world pack (tools/packWorld.mjs): the map isn't in the APK; it's downloaded once from the game's
    // website, unpacked into the app's own storage and served from there (shouldInterceptRequest, above)
    @JavascriptInterface public String packInfo() { return Pack.info(getFilesDir(), Pack.want(Main.this)); }
    @JavascriptInterface public void packStart() { Pack.start(getFilesDir(), Pack.want(Main.this)); }
    // (v1.7.14) the error report out through the phone's share sheet (email, WhatsApp, ...)
    @JavascriptInterface public void shareText(final String title, final String text) {
      runOnUiThread(new Runnable() { public void run() {
        Intent i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_SUBJECT, title);
        i.putExtra(Intent.EXTRA_TEXT, text.length() > 90000 ? text.substring(text.length() - 90000) : text);
        try { startActivity(Intent.createChooser(i, title)); } catch (Exception e) { }
      } });
    }
    // (v1.7.14) a save exported into the phone's Downloads folder (Android 10+), else the app's own files folder
    @JavascriptInterface public String saveFile(String name, String text) {
      try {
        byte[] b = text.getBytes("UTF-8");
        if (Build.VERSION.SDK_INT >= 29) {
          ContentValues v = new ContentValues();
          v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
          v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/Run the County");
          Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
          java.io.OutputStream o = getContentResolver().openOutputStream(u); o.write(b); o.close();
          return "Downloads/Run the County/" + name;
        }
        File f = new File(getExternalFilesDir(null), name); FileOutputStream o = new FileOutputStream(f); o.write(b); o.close();
        return f.getAbsolutePath();
      } catch (Exception ex) { return "error: " + ex.getMessage(); }
    }
    @JavascriptInterface public String savePerf(String json) {
      try {
        File dir = getExternalFilesDir(null);
        File f = new File(dir, "perf-" + System.currentTimeMillis() + ".json");
        FileOutputStream o = new FileOutputStream(f); o.write(json.getBytes("UTF-8")); o.close();
        return f.getAbsolutePath();
      } catch (Exception ex) { return "error: " + ex; }
    }
  }

  // The world pack's download: the parts one after another (each resumed where it stopped if the connection drops),
  // unpacked into pack-new/, then swapped in for pack/ with its hash written last, so a half-done download never counts
  static class Pack {
    static volatile String state = "idle", error = ""; static volatile long got = 0, total = 0; static Thread thread;
    static JSONObject want(Activity a) {
      try { InputStream in = a.getAssets().open("www/world-pack.json"); BufferedReader r = new BufferedReader(new InputStreamReader(in, "UTF-8"));
        StringBuilder b = new StringBuilder(); String l; while ((l = r.readLine()) != null) b.append(l); r.close(); return new JSONObject(b.toString()); }
      catch (Exception e) { return null; }
    }
    static String have(File dir) {
      try { File f = new File(dir, "pack/version"); if (!f.isFile()) return ""; BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(f), "UTF-8")); String v = r.readLine(); r.close(); return v == null ? "" : v.trim(); }
      catch (Exception e) { return ""; }
    }
    static String info(File dir, JSONObject w) {
      try {
        JSONObject o = new JSONObject();
        String h = have(dir);
        boolean need = w != null && !w.optString("hash").equals(h);
        if (need && "done".equals(state)) need = false;
        o.put("need", need); o.put("hash", w == null ? "" : w.optString("hash")); o.put("have", h);
        o.put("state", state); o.put("error", error); o.put("got", got); o.put("total", total == 0 && w != null ? w.optLong("zipBytes", 0) : total);
        return o.toString();
      } catch (Exception e) { return "{\"need\":false}"; }
    }
    static synchronized void start(final File dir, final JSONObject w) {
      if (thread != null && thread.isAlive()) return;
      state = "run"; error = "";
      thread = new Thread(new Runnable() { public void run() {
        try { download(dir, w); state = "done"; }
        catch (Exception e) { error = String.valueOf(e.getMessage() == null ? e : e.getMessage()); state = "error"; }
      } });
      thread.start();
    }
    static void rm(File f) { if (f.isDirectory()) { File[] l = f.listFiles(); if (l != null) for (File c : l) rm(c); } f.delete(); }
    static void download(File dir, JSONObject w) throws Exception {
      if (w == null) throw new Exception("no pack list in the app");
      String hash = w.getString("hash"); JSONArray parts = w.getJSONArray("parts"), bases = w.getJSONArray("base");
      File tmp = new File(dir, "pack-dl-" + hash); tmp.mkdirs();
      long sum = 0; for (int i = 0; i < parts.length(); i++) sum += parts.getJSONObject(i).getLong("size");
      total = sum; got = 0;
      for (int i = 0; i < parts.length(); i++) {
        JSONObject p = parts.getJSONObject(i); String name = p.getString("name"); long size = p.getLong("size");
        File f = new File(tmp, name);
        if (f.length() != size) {
          Exception last = null; boolean ok = false;
          for (int b = 0; b < bases.length() && !ok; b++) for (int tries = 0; tries < 4 && !ok; tries++) {
            try { fetch(bases.getString(b) + "packs/world-" + hash + "/" + name, f, size); ok = true; }
            catch (Exception e) { last = e; try { Thread.sleep(1500L * (tries + 1)); } catch (InterruptedException ie) { } }
          }
          if (!ok) throw last != null ? last : new Exception("download failed");
        } else got += size;
      }
      state = "unpack";
      File dst = new File(dir, "pack-new"); rm(dst); dst.mkdirs();
      byte[] buf = new byte[1 << 16];
      for (int i = 0; i < parts.length(); i++) {
        ZipInputStream z = new ZipInputStream(new java.io.BufferedInputStream(new FileInputStream(new File(tmp, parts.getJSONObject(i).getString("name"))), 1 << 16));
        ZipEntry e;
        while ((e = z.getNextEntry()) != null) {
          String n = e.getName(); if (n.contains("..") || e.isDirectory()) continue;
          File out = new File(dst, n); out.getParentFile().mkdirs();
          FileOutputStream o = new FileOutputStream(out); int k; while ((k = z.read(buf)) > 0) o.write(buf, 0, k); o.close();
          z.closeEntry();   // (a part that arrived damaged fails its check here)
        }
        z.close();
      }
      FileOutputStream v = new FileOutputStream(new File(dst, "version")); v.write(hash.getBytes("UTF-8")); v.close();
      File cur = new File(dir, "pack"); rm(cur);
      if (!dst.renameTo(cur)) throw new Exception("couldn't move the map into place");
      rm(tmp);
    }
    // one part into f, carrying on from what's already there (a Range request), its size checked at the end
    static void fetch(String url, File f, long size) throws Exception {
      long have = f.isFile() ? f.length() : 0; if (have > size) { f.delete(); have = 0; }
      HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
      c.setConnectTimeout(15000); c.setReadTimeout(30000);
      if (have > 0) c.setRequestProperty("Range", "bytes=" + have + "-");
      int code = c.getResponseCode();
      if (code == 200) have = 0; else if (code != 206) throw new Exception("the map server answered " + code);
      RandomAccessFile o = new RandomAccessFile(f, "rw"); o.setLength(have); o.seek(have);
      long base = got; got = base + have;
      InputStream in = c.getInputStream(); byte[] buf = new byte[1 << 16]; int k;
      try { while ((k = in.read(buf)) > 0) { o.write(buf, 0, k); have += k; got = base + have; } }
      finally { o.close(); in.close(); c.disconnect(); }
      if (have != size) throw new Exception("the download stopped early");
    }
  }
}
