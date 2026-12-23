package com.dokankhata.app;
import android.app.Activity; import android.content.*; import android.net.Uri; import android.os.Bundle;
import android.print.PrintManager; import android.webkit.*; import android.widget.Toast; import java.io.OutputStream;

public class MainActivity extends Activity {
 WebView web, printer; String pending; ValueCallback<Uri[]> chooser;
 @Override protected void onCreate(Bundle b){
  super.onCreate(b); web=new WebView(this); setContentView(web);
  getWindow().setStatusBarColor(0xffffc25e); getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
  web.getSettings().setJavaScriptEnabled(true); web.getSettings().setDomStorageEnabled(true);
  web.addJavascriptInterface(this,"Android");
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if("https".equals(r.getUrl().getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(Exception e){Toast.makeText(MainActivity.this,"No app can open this link",0).show();}return true;}});
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> c,FileChooserParams p){
    if(chooser!=null)chooser.onReceiveValue(null); chooser=c;
    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),2); return true;}});
  speak("",false);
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
  android.speech.SpeechRecognizer ear; String lang;
 @JavascriptInterface public void listen(String l){ runOnUiThread(()->{lang=l;
  if(checkSelfPermission("android.permission.RECORD_AUDIO")!=0){requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},3);return;} hear();}); }
 @Override public void onRequestPermissionsResult(int q,String[] p,int[] g){ if(q==3){if(g.length>0&&g[0]==0)hear();else js("heardError","Microphone permission denied");} }
 void js(String f,String v){web.evaluateJavascript(f+"("+org.json.JSONObject.quote(v)+")",null);}
 void hear(){
  if(offline&&Llm.voiceReady(this)){Llm.listen(this,lang,m->runOnUiThread(()->js("aiNote",m)),t->runOnUiThread(()->js("heard",t)),e->runOnUiThread(()->js("heardError",e)));return;}
  if(!android.speech.SpeechRecognizer.isRecognitionAvailable(this)){js("heardError","No speech service on this phone. Type instead.");return;}
  if(ear!=null)ear.destroy(); ear=android.speech.SpeechRecognizer.createSpeechRecognizer(this);
  ear.setRecognitionListener(new android.speech.RecognitionListener(){
   public void onResults(Bundle b){java.util.ArrayList<String> r=b.getStringArrayList("results_recognition");if(r!=null&&!r.isEmpty())js("heard",r.get(0));else js("heardError","Heard nothing");}
   public void onError(int e){js("heardError","Voice error "+e+". For offline use, download this language in phone speech settings.");}
   public void onReadyForSpeech(Bundle b){} public void onBeginningOfSpeech(){} public void onRmsChanged(float f){} public void onBufferReceived(byte[] b){} public void onEndOfSpeech(){} public void onPartialResults(Bundle b){} public void onEvent(int t,Bundle b){}});
  ear.startListening(new Intent("android.speech.action.RECOGNIZE_SPEECH").putExtra("android.speech.extra.LANGUAGE_MODEL","free_form").putExtra("android.speech.extra.LANGUAGE",lang).putExtra("android.speech.extra.PREFER_OFFLINE",true).putExtra("android.speech.extras.SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS",2500).putExtra("android.speech.extras.SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS",2500));
 }
  android.speech.tts.TextToSpeech tts;
 @JavascriptInterface public void speak(String t,boolean bn){runOnUiThread(()->{
  if(tts==null){tts=new android.speech.tts.TextToSpeech(this,s->{});return;}
  tts.setLanguage(java.util.Locale.forLanguageTag(bn?"bn-BD":"en-US")); tts.speak(t,0,null,"a");});}
 boolean offline=true;
 @JavascriptInterface public void offlineVoice(boolean v){offline=v;}
 @JavascriptInterface public boolean voiceReady(){return Llm.voiceReady(this);}
 @JavascriptInterface public void aiInstall(){Llm.install(this,m->runOnUiThread(()->js("aiNote",m)));}
 @JavascriptInterface public boolean aiReady(){return Llm.ready(this);}
 @JavascriptInterface public void aiDownload(){Llm.download(this,m->runOnUiThread(()->js("aiNote",m)));}
 @JavascriptInterface public void aiAsk(String q){Llm.ask(this,q,r->runOnUiThread(()->js("aiResult",r)));}
 @Override public void onDestroy(){if(tts!=null)tts.shutdown();if(ear!=null)ear.destroy();super.onDestroy();}
 @Override public void onBackPressed(){
  web.evaluateJavascript("(()=>{if(window.back&&back())return 1;if(document.querySelector('#modalbg.show')){closeModal();return 1}if(page!=='dashboard'){go('dashboard');return 1}return 0})()",v->{if(!"1".equals(v))finish();});
 }
}
