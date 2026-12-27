using System;
using System.IO;
using System.Collections.Generic;
using System.Net;
using System.Reflection;
using System.Linq;
using System.Text;
using System.Threading;

namespace ZaBurta{
class Wire : MemoryStream {
    public MemoryStream reply=new MemoryStream();
    public Wire(byte[] d):base(d){}
    public override void Write(byte[] b,int offset,int len){reply.Write(b,offset,len);}
    public override string ToString(){return Encoding.UTF8.GetString(reply.ToArray());}
}
partial class Game {
 public void SetUp(string s){
   if(s=="win") {vans[0].cash=vans[0].goal+40;clock=.03;return;}
   if(s=="edge") {clock=.025;return;}
   if(s=="boards") {foreach(var v in vans)v.hp=100;return;}
   if(s=="almost") {foreach(var v in vans)v.cash=123;clock=1.5;return;}
   if(s=="fake"){Players[0].hand=16;return;}
   if(s=="load"){var a=vans[0].tickets.Find(o=>o.port>=0);a.loaded=true;a.left=60;return;}
   if(s=="castaway"){castaway.x=vans[0].x+40;castaway.y=vans[0].y;castaway.left=20;castaway.max=20;castaway.name="Rozbitek Test";castaway.active=true;return;}
 }
 public int FirstTicketId(int team){return vans[team].tickets[0].id;}
 public int FirstTicketClaim(int team){return vans[team].tickets[0].claim;}
 public int FirstTicketRecipe(int team){return vans[team].tickets[0].recipe;}
 public int VanRescues(int team){return vans[team].rescues;}
 public int ForfeitWinner{get{return forfeitWinner;}}
}
class Tests {
 static void Check(bool f,string msg) { if(!f)throw new Exception("FAILED: "+msg);Console.Error.WriteLine("OK "+msg); }
 static Wire Request(string hdr,params string[] frames) {
    var msg=new List<byte>(Encoding.ASCII.GetBytes(hdr+"\r\n\r\n"));
    foreach(var s in frames) {
      var m=Encoding.UTF8.GetBytes(s);
      msg.Add(129);msg.Add((byte)(128+m.Length));msg.AddRange(new byte[]{1,2,3,4});
      for(int i=0;i<m.Length;i++)msg.Add((byte)(m[i]^((i%4)+1)));
    }
    msg.AddRange(new byte[]{136,128,0,0,0,0});
    var wire=new Wire(msg.ToArray());
    var p=new Peer{io=wire,local=true};Server.HandleProtocol(p);
    return wire;
 }
 static FieldInfo Field(string key){return typeof(Server).GetField(key,BindingFlags.NonPublic|BindingFlags.Static);}
 static void Protocol(){
    var hosts=(HashSet<string>)Field("hosts").GetValue(null);
    hosts.Clear(); hosts.Add("127.0.0.1:8787");
    Field("room").SetValue(null,new Game());
    string html=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("home")).ReadToEnd();
    Field("page").SetValue(null,html);
    var home=Request("GET / HTTP/1.1\r\nHost: 127.0.0.1:8787");
    Check(home.ToString().StartsWith("HTTP/1.1 200 OK") && home.ToString().EndsWith(html) && html.Contains("Kebab za burtą!"),"HTTP embedded game page");
    var status=Request("GET /status HTTP/1.1\r\nHost: 127.0.0.1:8787").ToString();
    Check(status.StartsWith("HTTP/1.1 200 OK") && status.Contains("\"ok\":true") && status.Contains("\"max\":4"),"HTTP /status health JSON");
    Check(Request("GET / HTTP/1.1\r\nHost: wrong").ToString().Contains("403 Forbidden"),"foreign Host rejected");
    var badWs="GET /play HTTP/1.1\r\nHost: 127.0.0.1:8787\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: not-base64!!!\r\nOrigin: http://127.0.0.1:8787";
    Check(Request(badWs).ToString().Contains("403 Forbidden"),"malformed WS key & missing version rejected cleanly");
    var ws="GET /play HTTP/1.1\r\nHost: 127.0.0.1:8787\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nOrigin: http://127.0.0.1:8787";
    var result=Request(ws,"join|"+Field("owner").GetValue(null)+"|Żółwik|1|","ping","mode1","pace2").ToString();
    Check(result.Contains("101 Switching Protocols") && result.Contains("Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo="),"WebSocket standard handshake");
    var room=(Game)Field("room").GetValue(null);
    Check(result.Contains("\"self\":0") && result.Contains("\"pong\":1") && room.Packet().Contains("Żółwik") && room.CurrentPace==2,"owner join, snapshot, ping, mode & pace");
    Check(Request(ws,"join|bogus|B|1|").ToString().Contains("err"),"wrong invitation rejected");
    Check(Request(ws+"0").ToString().Contains("403 Forbidden"),"invalid origin rejected");
    for(int i=0;i<4;i++){
      var r=Request(ws,"join|"+Field("guest").GetValue(null)+"|Gracz"+i+"|0|").ToString();
      Check(i==3?r.Contains("Komplet"):r.Contains("\"self\":"+(i+1)),"admission for guest "+(i+1));
    }
 }
 static void Step(Game g,int n){for(int i=0;i<n;i++)g.Tick(.025);}
 static void Functional(){
   var g=new Game();var peers=new List<Peer>();
   var p0=new Peer(); g.Join(p0,true,"Kapitan","0",""); peers.Add(p0);
   var a=p0.player;
   // Solo start must be blocked in multiplayer-only release
   g.Input(a,"start");
   Check(g.phase=="lobby","solo start blocked (requires 2+ players)");
   // Parked side mode mode2 must be rejected
   g.Input(a,"mode2");
   Check(g.CurrentMode==0,"parked side mode (mode2) rejected");
   // Hat & pace customization in lobby
   g.Input(a,"hat3"); Check(a.hat==3,"lobby hat customization");
   g.Input(a,"pace0"); int t0=g.Target(2);
   g.Input(a,"pace1"); int t1=g.Target(2);
   g.Input(a,"pace2"); int t2=g.Target(2);
   Check(t0<t1 && t1<t2,"3 paces scale targets cleanly ("+t0+" < "+t1+" < "+t2+")");
   g.Input(a,"pace1");

   for(int i=1;i<4;i++){var peer=new Peer();g.Join(peer,false,"Kaczka"+i,i.ToString(),"");peers.Add(peer);}
   var b=peers[1].player; var c=peers[2].player; var d=peers[3].player;
   g.Input(b,"start"); Check(g.phase=="lobby","guest cannot start");
   g.Input(a,"start"); Step(g,134);
   Check(g.phase=="play","countdown starts 4-player co-op");

   // Ticket claiming
   int tid=g.FirstTicketId(0);
   g.Input(a,"claim|"+tid); Check(g.FirstTicketClaim(0)==a.id,"player claims ticket");
   g.Input(a,"claim|"+tid); Check(g.FirstTicketClaim(0)==-1,"clicking claimed ticket toggles off");
   g.Input(a,"claim|"+tid);

   // Cook workflow
   g.Input(a,"i|-100|0");Step(g,16);g.Input(a,"i|0|-100");Step(g,16);g.Input(a,"i|0|0");g.Input(a,"act");
   Check(a.hand==1,"walk to pita and take");
   g.Input(a,"i|100|0");Step(g,25);g.Input(a,"i|0|0");g.Input(a,"act");Check(a.hand==3,"add meat");
   g.Input(a,"i|100|100");Step(g,33);g.Input(a,"i|0|0");g.Input(a,"act");Check(a.hand==0 && a.sold==1,"sell window order");

   // Thrown kebab auto-serve ("Rzut za 3!") on clear lane to WYDAJ
   a.x=-300; a.y=0; b.x=-200; b.y=-50; d.x=300; d.y=0;
   int nextRec=g.FirstTicketRecipe(0);
   int soldBefore=c.sold;
   c.x=0; c.y=30; c.hand=nextRec; c.cd=0; c.stun=0; c.wet=0; c.fx=0; c.fy=1;
   g.Input(c,"aim|0|1000"); Step(g,12);
   Check(c.hand==0 && c.sold==soldBefore+1,"thrown kebab auto-serves at WYDAJ");

   // Teammate catch test
   a.x=-120; a.y=0; a.hand=0; a.wet=0; a.stun=0;
   c.x=0; c.y=0; c.hand=1; c.cd=0; c.wet=0; c.stun=0;
   g.Input(c,"aim|-1000|0"); Step(g,10);
   Check(a.hand==1 && c.hand==0,"teammate catches thrown pita");

   // Driving & autopilot delivery
   g.Input(b,"drive");g.Input(b,"i|100|0");Step(g,25);Check(g.Packet().Contains("\"driver\":1"),"second player drives");
   // Castaway rescue
   g.SetUp("castaway"); Step(g,4);
   Check(g.VanRescues(0)==1 && b.rescues==1,"driver rescues castaway for bonus");
   g.Input(b,"drive");Step(g,12);g.SetUp("load");Step(g,830);
   Check(g.Packet().Contains("\"delivered\":1"),"autopilot completes delivery");

   // Upgrade voting & next shift
   g.SetUp("win");Step(g,3);Check(g.phase=="vote","upgrade voting");
   foreach(var p in g.Players)g.Input(p,"vote1");Step(g,69);
   Check(g.phase=="count" && g.Packet().Contains("\"armor\":true"),"next shift upgrade applied");

   // 2v2 Delivery Race (mode 1)
   g.Input(a,"home");g.Input(a,"mode1");g.Input(a,"start");Step(g,145);
   Check(g.Players.Count(p=>p.team==1)==2 && g.Players.Count(p=>p.team==0)==2,"teams 2 vs 2");
   g.Input(a,"drive");g.Input(b,"drive");Step(g,14);var pack=g.Packet();
   Check(pack.Contains("\"driver\":0") && pack.Contains("\"driver\":1"),"two drivers independently");
   g.Input(a,"pause");pack=g.Packet();Step(g,100);Check(g.Packet()==pack,"pause freezes vehicles");
   g.Input(a,"pause");

   // CRITICAL: Reconnect after brief offline drop -> exact same seat & team
   int bTeam=b.team;
   g.Left(b);
   var r1=new Peer();
   Check(g.Join(r1,false,"New","1",b.key)==null && r1.player==b && b.team==bTeam && g.Players.Count==4,"reconnect offline -> exact same seat & team");

   // CRITICAL: Half-open socket reconnect (old socket still online & not dead!) -> NO duplicate seat!
   var oldPeer=b.peer;
   var r2=new Peer();
   Check(g.Join(r2,false,"New","1",b.key)==null && r2.player==b && oldPeer.dead && g.Players.Count==4,"half-open reconnect reclaims seat without duplicate");

   // 3-player 2v1 handicap check
   g.Input(d,"leave");
   Check(g.Players.Count==3 && g.Packet().Contains("\"handicap\":true"),"2v1 handicap activates when 1 player faces 2");

   // CRITICAL: Remaining rival leaves -> 2v2 ends immediately by walkover forfeit!
   g.Input(b,"leave");
   Check(g.phase=="end" && g.ForfeitWinner==0,"2v2 ends immediately by walkover when rival team empties");
 }
 public static void Main(string[] args){
  Console.OutputEncoding=new UTF8Encoding(false);Console.InputEncoding=new UTF8Encoding(false);
  if(args.Length==0){Protocol();Functional();return;}
  var room=new Game();
  string line;
  var peers=new Dictionary<int,Peer>();
  while((line=Console.ReadLine())!=null){
    line=line.Trim().TrimStart('\uFEFF'); if(line=="") continue;
    int sep=line.IndexOf(':'); if(sep<=0) continue;
    int id=Int32.Parse(line.Substring(0,sep)); string s=line.Substring(sep+1);
    if(id==-1)Step(room,Int32.Parse(s));
    else if(id==-2)room.SetUp(s);
    else if(s.StartsWith("join|")){
      var parts=s.Split('|');var p=new Peer();bool owner=parts[1]=="owner";
      string err=room.Join(p,owner,parts[2],parts[3],parts[4]);peers[id]=p;
      Console.WriteLine(id+":"+(err!=null?Server.Json.Serialize(new{err=err}):Server.Json.Serialize(new{self=p.player.id,reconnect=p.player.key,invites=owner?new[]{"http://10.22.1.1:8787/#team"}:null})));
    }
    else if(peers.ContainsKey(id)&&peers[id].player!=null)room.Input(peers[id].player,s);
    Console.WriteLine("-1:"+room.Packet());Console.Out.Flush();
  }
 }
}
}
