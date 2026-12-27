using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Reflection;
using System.Threading;
using System.Net;
using System.Net.Sockets;
using System.Net.NetworkInformation;
using System.Text;
using System.Linq;
using System.Collections.Generic;
namespace ZaBurta{
class WsClient : IDisposable {
    TcpClient tcp;
    NetworkStream ns;
    public WsClient(string host, int port) {
        tcp=new TcpClient();
        tcp.ReceiveTimeout=4000; tcp.SendTimeout=4000;
        tcp.Connect(host,port);
        ns=tcp.GetStream();
        string req="GET /play HTTP/1.1\r\nHost: "+host+":"+port+"\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nOrigin: http://"+host+":"+port+"\r\n\r\n";
        byte[] b=Encoding.ASCII.GetBytes(req);
        ns.Write(b,0,b.Length);
        var hdr=new StringBuilder(); int tail=0;
        for(int i=0;i<4096;i++){
            int c=ns.ReadByte(); if(c<0) throw new EndOfStreamException();
            hdr.Append((char)c); tail=(tail<<8)+c;
            if(tail==0x0d0a0d0a) break;
        }
        if(!hdr.ToString().Contains("101 Switching Protocols")) throw new Exception("WS handshake failed: "+hdr);
    }
    public void Send(string text) {
        byte[] data=Encoding.UTF8.GetBytes(text);
        var buf=new List<byte>();
        buf.Add(0x81);
        if(data.Length<126) buf.Add((byte)(0x80|data.Length));
        else { buf.Add(0x80|126); buf.Add((byte)(data.Length>>8)); buf.Add((byte)(data.Length&255)); }
        byte[] mask=new byte[]{0x12,0x34,0x56,0x78};
        buf.AddRange(mask);
        for(int i=0;i<data.Length;i++) buf.Add((byte)(data[i]^mask[i%4]));
        byte[] arr=buf.ToArray();
        ns.Write(arr,0,arr.Length);
    }
    public string Recv() {
        for(;;) {
            int a=ns.ReadByte(), b=ns.ReadByte();
            if(a<0 || b<0) return null;
            int op=a&15, len=b&127;
            if(len==126) len=(ns.ReadByte()<<8)+ns.ReadByte();
            byte[] payload=new byte[len];
            int got=0;
            while(got<len){ int r=ns.Read(payload,got,len-got); if(r<=0) return null; got+=r; }
            if(op==8) return null;
            if(op==1) return Encoding.UTF8.GetString(payload);
        }
    }
    public string WaitFor(string needle, int maxFrames=40) {
        for(int i=0;i<maxFrames;i++) {
            string s=Recv();
            if(s==null) return null;
            if(s.Contains(needle)) return s;
        }
        return null;
    }
    public void Dispose() { try { tcp.Close(); } catch {} }
}
class LauncherTests{
 static void Test(bool ok,string msg){if(!ok)throw new Exception("FAILED: "+msg);Console.WriteLine("OK "+msg);}
 [STAThread] public static void Main(string[] args){
  bool live=args.Contains("--live");
  var url="http://192.168.10.135:8787/#1234567890ababcdef";
  Test(Desktop.ValidLink(url),"command-line safe join URL");
  Test(!Desktop.ValidLink(url.Replace("192.","199."))&&!Desktop.ValidLink(url+"?a")&&!Desktop.ValidLink(url+" --app")&&!Desktop.ValidLink(url.Replace("8787","22")),"reject wrong address, port and arguments");

  // Status response parser tests (work cleanly offline/sandboxed too)
  Test(Desktop.ParseStatusResponse("HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n{\"ok\":true,\"players\":2,\"max\":4}")==null,"status parser accepts open room");
  string fullParsed=Desktop.ParseStatusResponse("HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n{\"ok\":true,\"players\":4,\"max\":4}");
  Test(fullParsed!=null && fullParsed.Contains("pełny"),"status parser detects full 4/4 room");
  Test(Desktop.ParseStatusResponse("HTTP/1.1 403 Forbidden\r\n\r\nno")!=null,"status parser rejects non-200");
  Test(Desktop.ParseStatusResponse("HTTP/1.1 200 OK\r\n\r\n{\"ok\":false}")!=null,"status parser rejects foreign server");

  // Adapter priority ranking: Wi-Fi/Ethernet and Tailscale VPN must outrank WSL/VirtualBox!
  int wifi=Server.AdapterScore("Wi-Fi","Intel Wi-Fi 6",NetworkInterfaceType.Wireless80211,IPAddress.Parse("192.168.1.22"),true);
  int vpn=Server.AdapterScore("Tailscale","Tailscale Tunnel",NetworkInterfaceType.Tunnel,IPAddress.Parse("100.82.10.5"),false);
  int wsl=Server.AdapterScore("vEthernet (WSL)","Hyper-V Virtual Ethernet Adapter",NetworkInterfaceType.Ethernet,IPAddress.Parse("172.24.16.1"),false);
  Test(wifi>wsl && vpn>wsl,"real LAN & VPN interfaces ranked above WSL/Hyper-V ("+wifi+", "+vpn+" > "+wsl+")");

  // Start REAL local TCP server on valid launcher port (8787..8806)
  var ready=new ManualResetEvent(false);
  string ownerUrl=null; string[] guests=null;
  var t=new Thread(new ThreadStart(delegate(){Server.Run(new[]{live?"--local":"--test"},(o,g)=>{ownerUrl=o;guests=g;ready.Set();});}));
  t.IsBackground=true; t.Start();
  Test(ready.WaitOne(4000) && ownerUrl.StartsWith("http://127.") && guests.Length==1 && ownerUrl!=guests[0],"real TCP loopback listener starts with distinct invitation");

  if(live) {
    var ownerUri=new Uri(ownerUrl);
    var guestUri=new Uri(guests[0]);
    string ownerTok=ownerUri.Fragment.TrimStart('#');
    string guestTok=guestUri.Fragment.TrimStart('#');

    Test(Desktop.ProbeServer(guests[0],2000)==null,"LIVE ProbeServer confirms server reachable & open");
    Test(Desktop.ProbeServer("http://127.0.0.1:8806/#1234567890ababcdef",500)!=null,"LIVE ProbeServer reports error for closed port");

    using(var c0=new WsClient("127.0.0.1",ownerUri.Port))
    using(var c1=new WsClient("127.0.0.1",ownerUri.Port))
    using(var c2=new WsClient("127.0.0.1",ownerUri.Port))
    using(var c3=new WsClient("127.0.0.1",ownerUri.Port)) {
        c0.Send("join|"+ownerTok+"|HostKaczka|0|");
        string j0=c0.Recv();
        Test(j0!=null && j0.Contains("\"self\":0") && j0.Contains("\"inviteList\":"),"LIVE TCP WS host join & labeled inviteList");

        c1.Send("join|"+guestTok+"|Gracz1|1|");
        string j1=c1.Recv();
        Test(j1!=null && j1.Contains("\"self\":1"),"LIVE TCP WS guest 1 join");
        var j1Map=Server.Json.Deserialize<Dictionary<string,object>>(j1);
        string g1Key=(string)j1Map["reconnect"];

        c2.Send("join|"+guestTok+"|Gracz2|2|");
        string j2=c2.Recv();
        Test(j2!=null && j2.Contains("\"self\":2"),"LIVE TCP WS guest 2 join");

        c3.Send("join|"+guestTok+"|Gracz3|3|");
        string j3=c3.Recv();
        Test(j3!=null && j3.Contains("\"self\":3"),"LIVE TCP WS guest 3 join");

        string fullErr=Desktop.ProbeServer(guests[0],2000);
        Test(fullErr!=null && fullErr.Contains("pełny"),"LIVE ProbeServer detects full 4/4 room");

        using(var c5=new WsClient("127.0.0.1",ownerUri.Port)) {
            c5.Send("join|"+guestTok+"|Piaty|0|");
            string j5=c5.Recv();
            Test(j5!=null && j5.Contains("Komplet"),"LIVE TCP WS 5th client rejected cleanly");
        }

        c0.Send("mode1");
        c0.Send("pace1");
        c0.Send("start");
        string snap0=c0.WaitFor("\"phase\":\"count\"");
        Test(snap0!=null && snap0.Contains("\"mode\":1"),"LIVE TCP WS 2v2 match starts across real sockets");

        using(var c1New=new WsClient("127.0.0.1",ownerUri.Port)) {
            c1New.Send("join|"+guestTok+"|Gracz1|1|"+g1Key);
            string j1Re=c1New.Recv();
            Test(j1Re!=null && j1Re.Contains("\"self\":1"),"LIVE TCP half-open reconnect reclaims exact seat #1");
            string kicked=c1.WaitFor("Przejęto sesję");
            Test(kicked!=null,"LIVE superseded socket receives clean session takeover notice");
            int online,total,m; string ph;
            Server.GetStatus(out online,out total,out ph,out m);
            Test(online==4 && total==4,"LIVE exactly 4 seats after reconnect takeover");
        }
    }
  }
  Server.Stop();

  // Render WinForms Desktop launcher pages cleanly
  string workDir=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"work");
  Directory.CreateDirectory(workDir);
  Application.EnableVisualStyles();
  using(var f=new Desktop()){
    f.CreateControl();
    foreach(string page in new[]{"home","join"}){
      typeof(Desktop).GetMethod("Page",BindingFlags.Instance|BindingFlags.NonPublic).Invoke(f,new object[]{page});
      using(var b=new Bitmap(f.Width,f.Height)) {
        f.DrawToBitmap(b,new Rectangle(0,0,b.Width,b.Height));
        using(var g=Graphics.FromImage(b))foreach(Control ctl in f.Controls){
           if(ctl is ComboBox||(ctl is TextBox && page=="home"))continue;
           var tmp=new Bitmap(ctl.Width,ctl.Height);ctl.DrawToBitmap(tmp,new Rectangle(Point.Empty,ctl.Size));g.DrawImageUnscaled(tmp,ctl.Left+3,ctl.Top+26);tmp.Dispose();
        }
        b.Save(Path.Combine(workDir,"native-"+page+".png"),System.Drawing.Imaging.ImageFormat.Png);}
    }
    Test(f.Controls.Count>=6,"native app screen composition");
  }
 }
}
}
