package studio.shiyun.earth;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.widget.*;
public class Main extends Activity {
 public void onCreate(Bundle b){
  super.onCreate(b);
  TextView label=new TextView(this);
  label.setText("正在开启地球观测站…");label.setGravity(17);setContentView(label);
  try {
   Host.bind();
   startForegroundService(new Intent(this,Host.class));
   startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(Host.url())).setPackage("com.pico.browser").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
   finish();
  } catch(Exception e){label.setText("无法启动 "+e);}
 }
}
