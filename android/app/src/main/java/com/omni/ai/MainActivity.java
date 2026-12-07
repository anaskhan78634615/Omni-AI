package com.omni.ai;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;

public class MainActivity extends Activity {
 private WebView web;
 private ValueCallback<Uri[]> files;
 private static final String HOME = "https://omni-ai-neon.vercel.app/";
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  web = new WebView(this); setContentView(web);
  WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebViewClient(new WebViewClient() {
   @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
    Uri u=r.getUrl(); return !("https".equals(u.getScheme()) && "omni-ai-neon.vercel.app".equals(u.getHost()));
   }
  });
  web.setWebChromeClient(new WebChromeClient() {
   @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
    if(files!=null) files.onReceiveValue(null); files=cb;
    try { startActivityForResult(p.createIntent(), 42); } catch(Exception e) { files.onReceiveValue(null); files=null; }
    return true;
   }
   @Override public void onPermissionRequest(PermissionRequest request) { request.deny(); }
  });
  if(state==null || web.restoreState(state)==null) web.loadUrl(HOME);
 }
 @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
 @Override protected void onActivityResult(int req,int result,Intent data) {
  super.onActivityResult(req,result,data); if(req==42 && files!=null) { files.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data)); files=null; }
 }
 @Override public void onBackPressed() { if(web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
