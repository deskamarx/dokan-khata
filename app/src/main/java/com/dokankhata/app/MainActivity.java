package com.dokankhata.app;
import android.app.Activity; import android.content.*; import android.net.Uri; import android.os.Bundle;
import android.print.PrintManager; import android.webkit.*; import android.widget.Toast; import java.io.OutputStream;

public class MainActivity extends Activity {
 WebView web, printer; String pending; ValueCallback<Uri[]> chooser;
 @Override protected void onCreate(Bundle b){
  super.onCreate(b); web=new WebView(this); setContentView(web);
  web.getSettings().setJavaScriptEnabled(true); web.getSettings().setDomStorageEnabled(true);
  web.addJavascriptInterface(this,"Android");
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}});
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> c,FileChooserParams p){
    if(chooser!=null)chooser.onReceiveValue(null); chooser=c;
    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),2); return true;}});
  web.loadUrl("file:///android_asset/index.html");
 }
 @JavascriptInterface public void save(String name,String text,String type){
  runOnUiThread(()->{pending=text; startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE,name),1);});
 }
 @JavascriptInterface public void print(String html){
  runOnUiThread(()->{printer=new WebView(this);
   printer.setWebViewClient(new WebViewClient(){@Override public void onPageFinished(WebView v,String u){
    ((PrintManager)getSystemService(PRINT_SERVICE)).print("Receipt",v.createPrintDocumentAdapter("Receipt"),null);}});
   printer.loadDataWithBaseURL(null,html,"text/html","UTF-8",null);});
 }
 @Override protected void onActivityResult(int q,int res,Intent d){
  if(q==2&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res,d));chooser=null;}
  if(q==1&&res==RESULT_OK&&d!=null&&pending!=null){
   try(OutputStream o=getContentResolver().openOutputStream(d.getData())){o.write(pending.getBytes("UTF-8"));Toast.makeText(this,"File saved",0).show();}
   catch(Exception e){Toast.makeText(this,"Save failed",1).show();}}
 }
 @Override public void onBackPressed(){
  web.evaluateJavascript("(()=>{if(document.querySelector('#modalbg.show')){closeModal();return 1}if(page!=='dashboard'){go('dashboard');return 1}return 0})()",v->{if(!"1".equals(v))finish();});
 }
}
