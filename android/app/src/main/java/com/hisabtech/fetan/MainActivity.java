package com.hisabtech.fetan;
import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.net.Uri;
import android.content.Intent;
import android.webkit.*;
import android.widget.*;
import android.view.View;
import android.view.Gravity;
import android.view.WindowInsets;
public class MainActivity extends Activity {
 private WebView web; private LinearLayout error; private boolean failed;
 private final String origin=BuildConfig.ORIGIN;
 private boolean allowed(Uri uri){return uri!=null&&"https".equals(uri.getScheme())&&Uri.parse(origin).getHost().equalsIgnoreCase(uri.getHost())&&(uri.getPort()==-1||uri.getPort()==443)&&uri.getUserInfo()==null;}
 @Override public void onCreate(Bundle b){
  super.onCreate(b);getWindow().setStatusBarColor(Color.BLACK);getWindow().setNavigationBarColor(Color.BLACK);
  FrameLayout root=new FrameLayout(this);root.setBackgroundColor(Color.rgb(12,12,15));
  root.setOnApplyWindowInsetsListener((v,insets)->{if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars());v.setPadding(i.left,i.top,i.right,i.bottom);}else{v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());}return insets;});
  web=new WebView(this);root.addView(web,new FrameLayout.LayoutParams(-1,-1));
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSupportMultipleWindows(false);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  error=new LinearLayout(this);error.setOrientation(LinearLayout.VERTICAL);error.setGravity(Gravity.CENTER);error.setPadding(32,32,32,32);error.setBackgroundColor(Color.rgb(12,12,15));error.setVisibility(View.GONE);
  TextView label=new TextView(this);label.setText("FETAN\nConnection unavailable");label.setTextColor(Color.WHITE);label.setGravity(Gravity.CENTER);label.setTextSize(22);error.addView(label);
  Button retry=new Button(this);retry.setText("Retry");retry.setOnClickListener(v->{failed=false;error.setVisibility(View.GONE);web.loadUrl(origin);});error.addView(retry);root.addView(error,new FrameLayout.LayoutParams(-1,-1));
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){Uri u=request.getUrl();if(allowed(u))return false;if(request.isForMainFrame()&&"https".equals(u.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}return true;}
   @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())showError();}
   @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse e){if(r.isForMainFrame()&&e.getStatusCode()>=400)showError();}
   @Override public void onReceivedSslError(WebView v,SslErrorHandler h,android.net.http.SslError e){h.cancel();showError();}
   @Override public void onPageFinished(WebView v,String url){if(!failed)error.setVisibility(View.GONE);}
  });
  setContentView(root);web.loadUrl(origin);
 }
 private void showError(){failed=true;error.setVisibility(View.VISIBLE);}
 @Override public void onBackPressed(){if(web!=null&&web.canGoBack()&&!failed)web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(web!=null){web.stopLoading();web.destroy();}super.onDestroy();}
}
