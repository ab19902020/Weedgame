package uk.greencounty.online0081;
import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.*;
public class Play extends Activity {
 private static final String SITE="https://runthecounty.netlify.app/";
 private WebView game;
 private void immersive(){
  getWindow().getDecorView().setSystemUiVisibility(5894);
 }
 @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  immersive();
  game=new WebView(this);
  game.setBackgroundColor(0xff0d100c);
  setContentView(game);
  WebSettings settings=game.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setMediaPlaybackRequiresUserGesture(false);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  game.setWebChromeClient(new WebChromeClient());
  game.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
    return !req.getUrl().toString().startsWith(SITE);
   }
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
    String url=req.getUrl().toString();
    if(url.startsWith(SITE)){
     String path=req.getUrl().getPath();
     if(path==null)return null;
     if(path.equals("/"))path="/index.html";
     String type;
     switch(path){
      case "/index.html":type="text/html";break;
      case "/worker.js":case "/app.js":type="application/javascript";break;
      case "/hud.css":type="text/css";break;
      case "/world/manifest.json":type="application/json";break;
      default:return null;
     }
     try{return new WebResourceResponse(type,"UTF-8",getAssets().open(path.substring(1)));}
     catch(IOException missing){return null;}
    }
    if(url.startsWith("https://raw.githubusercontent.com/ab19902020/Weedgame/"))return null;
    return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",null,new ByteArrayInputStream(new byte[0]));
   }
  });
  game.loadUrl(SITE);game.requestFocus();
 }
 @Override protected void onPause(){game.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();game.onResume();game.requestFocus();}
 @Override protected void onDestroy(){game.destroy();super.onDestroy();}
}
