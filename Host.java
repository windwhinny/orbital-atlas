package studio.shiyun.earth;
import android.app.*;
import android.content.*;
import android.os.*;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
public class Host extends Service {
 static ServerSocket server;
 static String token;
 static synchronized void bind() throws IOException{
  if(server==null||server.isClosed()){
   server=new ServerSocket(0,16,InetAddress.getByName("127.0.0.1"));
   token="/"+java.util.UUID.randomUUID()+"/";
  }
  last=SystemClock.elapsedRealtime();
 }
 static String url(){return "http://127.0.0.1:"+server.getLocalPort()+token;}
 static volatile long last;
 ExecutorService pool=Executors.newFixedThreadPool(4);
 public IBinder onBind(Intent i){return null;}
 public int onStartCommand(Intent i,int flags,int id){return START_NOT_STICKY;}
 public void onCreate(){
  super.onCreate();
  NotificationManager nm=getSystemService(NotificationManager.class);
  nm.createNotificationChannel(new NotificationChannel("earth","地球观测",NotificationManager.IMPORTANCE_LOW));
  startForeground(1,new Notification.Builder(this,"earth").setSmallIcon(android.R.drawable.ic_menu_compass).setContentTitle("星野 · 地球").build());
  if(server==null){stopSelf();return;}
  final ServerSocket ss=server;
  new Thread(()->{
   try{
    ss.setSoTimeout(15000);
    while(!ss.isClosed()){
     try{Socket s=ss.accept(); pool.execute(()->serve(s));}
     catch(SocketTimeoutException e){if(SystemClock.elapsedRealtime()-last>180000){stopSelf();break;}}
    }
   }catch(IOException ignored){}
  }).start();
 }
 void serve(Socket client){
  try(Socket s=client){
   s.setSoTimeout(4000);
   BufferedReader reader=new BufferedReader(new InputStreamReader(s.getInputStream()));
   String line=reader.readLine();
   if(line==null||!line.startsWith("GET "+token))return;
   String name=line.split(" ")[1].substring(token.length());
   while((line=reader.readLine())!=null&&!line.isEmpty()){}
   if(name.isEmpty())name="index.html";
   if(!name.matches("index[.]html|three[.]js|app[.]js|(daymap|nightmap|clouds|sea|moon|relief|sky|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto)[.]jpg|(climate|saturn-rings)[.]png|ping"))return;
   last=SystemClock.elapsedRealtime();
   String type=name.endsWith("png")?"image/png":name.endsWith("jpg")?"image/jpeg":name.endsWith("js")?"application/javascript":"text/html";
   OutputStream out=s.getOutputStream();
   out.write(("HTTP/1.1 200 OK\r\nContent-Type: "+type+"\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes());
   if(!name.equals("ping"))try(InputStream in=getAssets().open(name)){
    byte[] buf=new byte[65536];int n;
    while((n=in.read(buf))>0)out.write(buf,0,n);
   }
   out.flush();
  }catch(IOException ignored){}
 }
 public void onDestroy(){try{if(server!=null)server.close();}catch(Exception ignored){}pool.shutdownNow();super.onDestroy();}
}
