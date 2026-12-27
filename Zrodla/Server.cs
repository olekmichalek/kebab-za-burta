using System;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Collections.Generic;
using System.Text;
using System.Threading;
using System.Security.Cryptography;
using System.Diagnostics;
using System.Web.Script.Serialization;
using System.Linq;

namespace ZaBurta {
class InviteItem {
    public string url;
    public string label;
    public string host;
    public int score;
}
class Peer {
    public TcpClient socket;
    public Stream io;
    public bool local;
    public volatile bool dead;
    public Player player;
    public readonly object output = new object();
    public string latest;
    public bool busy;
    public void Close() {
        dead = true;
        try { if(socket!=null) socket.Close(); } catch {}
    }
    void SendFrame(int opcode, byte[] bytes) {
        lock(output) {
            if(io==null) throw new IOException();
            var n = bytes.Length;
            if(n > 65535) throw new IOException();
            int h = n < 126 ? 2 : 4;
            byte[] buf = new byte[n+h];
            buf[0] = (byte)(128 | opcode);
            buf[1] = (byte)(h==2 ? n : 126);
            if(h==4) { buf[2]=(byte)(n>>8); buf[3]=(byte)n; }
            Array.Copy(bytes,0,buf,h,n);
            io.Write(buf,0,buf.Length);
        }
    }
    public void Send(string msg) { SendFrame(1,Encoding.UTF8.GetBytes(msg)); }
    public void Kick(string reason) {
        try {
            if(!dead && io!=null) {
                Send(Server.Json.Serialize(new {err=reason}));
                SendFrame(8,new byte[0]);
            }
        } catch {}
        Close();
    }
    public void Publish(string snapshot) {
        lock(this) {
            latest = snapshot;
            if (busy) return;
            busy = true;
        }
        ThreadPool.QueueUserWorkItem(delegate(object obj) {
            try {
                while(!dead) {
                    string next;
                    lock(this) { next=latest; latest=null; if (next==null) { busy=false; return; } }
                    Send(next);
                }
            } catch { Close(); }
        });
    }
    int ReadByte() { int c=io.ReadByte(); if(c<0) throw new EndOfStreamException(); return c; }
    public string ReadMessage() {
        var parts=new MemoryStream();
        bool fragmented=false;
        for(int frame=0;frame<16;frame++) {
            int a=ReadByte(),b=ReadByte(),op=a&15, len=b&127;
            if((a&112)!=0 || b<128 || len==127) throw new IOException();
            if(len==126) len=(ReadByte()<<8)+ReadByte();
            if(len>512 || parts.Length+len>512 || (op>=8 && ((a&128)==0||len>125))) throw new IOException();
            byte[] mask=new byte[4], payload=new byte[len];
            for(int i=0;i<4;i++) mask[i]=(byte)ReadByte();
            for(int i=0;i<len;i++) payload[i]=(byte)(ReadByte()^mask[i%4]);
            if(op==8) { SendFrame(8,new byte[0]); return null; }
            if(op==9) { SendFrame(10,payload); continue; }
            if(op==10) continue;
            if((fragmented && op!=0) || (!fragmented && op!=1)) throw new IOException();
            parts.Write(payload,0,len);
            if((a&128)!=0) return new UTF8Encoding(false,true).GetString(parts.ToArray());
            fragmented=true;
        }
        throw new IOException();
    }
}
class Server {
    public static readonly object Sync=new object();
    public static readonly JavaScriptSerializer Json = new JavaScriptSerializer();
    public static readonly Stopwatch Watch=Stopwatch.StartNew();
    public static string Token(int n=12) {
        byte[] bytes=new byte[n];
        using (var random=RandomNumberGenerator.Create()) random.GetBytes(bytes);
        return BitConverter.ToString(bytes).Replace("-","").ToLowerInvariant();
    }
    static string guest=Token(9), owner=Token(), page;
    static List<string> invites=new List<string>();
    static List<InviteItem> inviteItems=new List<InviteItem>();
    static HashSet<string> hosts=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    static List<TcpListener> activeListeners=new List<TcpListener>();
    static volatile bool stopping;
    static int active;
    static Game room=new Game();
    internal static bool Private(IPAddress ip) {
        if(ip==null) return false;
        if(ip.IsIPv4MappedToIPv6) ip=ip.MapToIPv4();
        if(IPAddress.IsLoopback(ip)) return true;
        byte[] a=ip.GetAddressBytes();
        return a.Length==4 && (a[0]==10 || (a[0]==192 && a[1]==168) ||
          (a[0]==172 && a[1]>=16 && a[1]<=31) || (a[0]==100 && a[1]>=64 && a[1]<=127));
    }
    internal static int AdapterScore(string name, string desc, NetworkInterfaceType type, IPAddress ip, bool hasGateway) {
        string text=((name??"")+" "+(desc??"")).ToLowerInvariant();
        byte[] a=ip.GetAddressBytes();
        bool cgnat=a.Length==4 && a[0]==100 && a[1]>=64 && a[1]<=127;
        bool isVpn=cgnat || text.Contains("tailscale") || text.Contains("zerotier") || text.Contains("radmin") ||
            text.Contains("hamachi") || text.Contains("wireguard") || text.Contains("openvpn") || text.Contains("nordlynx") || text.Contains("vpn");
        if(isVpn) return 95;
        bool isVirtual=text.Contains("vethernet") || text.Contains("wsl") || text.Contains("hyper-v") ||
            text.Contains("virtualbox") || text.Contains("vmware") || text.Contains("docker") ||
            text.Contains("loopback") || text.Contains("npcap") || text.Contains("bluetooth");
        if(isVirtual) return 10;
        if(type==NetworkInterfaceType.Ethernet) return hasGateway ? 115 : 65;
        if(type==NetworkInterfaceType.Wireless80211) return hasGateway ? 110 : 60;
        return hasGateway ? 75 : 35;
    }
    internal static string AdapterLabel(string name, string desc, NetworkInterfaceType type, IPAddress ip) {
        string text=((name??"")+" "+(desc??"")).ToLowerInvariant();
        byte[] a=ip.GetAddressBytes();
        if(text.Contains("tailscale") || (a.Length==4 && a[0]==100 && a[1]>=64 && a[1]<=127)) return "VPN (Tailscale)";
        if(text.Contains("zerotier")) return "VPN (ZeroTier)";
        if(text.Contains("radmin")) return "VPN (Radmin)";
        if(text.Contains("hamachi")) return "VPN (Hamachi)";
        if(text.Contains("wireguard")) return "VPN (WireGuard)";
        if(text.Contains("openvpn") || text.Contains("vpn")) return "VPN";
        if(text.Contains("wsl") || text.Contains("hyper-v") || text.Contains("vethernet")) return "Wirtualna (WSL/Hyper-V)";
        if(text.Contains("virtualbox") || text.Contains("vmware") || text.Contains("docker")) return "Wirtualna (VM)";
        if(type==NetworkInterfaceType.Wireless80211) return "Wi-Fi";
        if(type==NetworkInterfaceType.Ethernet) return "Ethernet";
        return String.IsNullOrWhiteSpace(name) ? "Sieć lokalna" : name;
    }
    public static void GetStatus(out int online, out int total, out string phase, out int mode) {
        lock(Sync) {
            online=room.OnlineCount;
            total=room.Players.Count;
            phase=room.phase;
            mode=room.CurrentMode;
        }
    }
    public static string StatusJson() {
        lock(Sync) {
            return Json.Serialize(new {
                ok=true,
                players=room.OnlineCount,
                total=room.Players.Count,
                max=4,
                phase=room.phase,
                mode=room.CurrentMode,
                pace=room.CurrentPace,
                ver="1.2"
            });
        }
    }
    static void Http(Peer p,string status,string mime,string msg) {
        byte[] body=Encoding.UTF8.GetBytes(msg);
        byte[] head=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+"\r\nConnection: close\r\nContent-Type: "+mime+
          "\r\nContent-Length: "+body.Length+"\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nContent-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws:; base-uri 'none'; frame-ancestors 'none'\r\n\r\n");
        p.io.Write(head,0,head.Length);
        p.io.Write(body,0,body.Length);
    }
    static void Handle(Peer p) {
        p.socket.NoDelay=true;
        p.socket.ReceiveTimeout=6000; p.socket.SendTimeout=3000;
        var ip=((IPEndPoint)p.socket.Client.RemoteEndPoint).Address;
        if(!Private(ip)) return;
        if(ip.IsIPv4MappedToIPv6) ip=ip.MapToIPv4();
        p.local=IPAddress.IsLoopback(ip);
        p.io=p.socket.GetStream();
        HandleProtocol(p);
    }
    internal static void HandleProtocol(Peer p) {
        var hdr=new StringBuilder(); int tail=0;
        for(int i=0;i<8192;i++) {
            int c=p.io.ReadByte(); if(c<0) return;
            hdr.Append((char)c); tail=(tail<<8)+c;
            if(tail==0x0d0a0d0a) break;
        }
        if(tail!=0x0d0a0d0a) return;
        var lines=hdr.ToString().Split(new string[]{"\r\n"},StringSplitOptions.RemoveEmptyEntries);
        if(lines.Length==0) return;
        var req=lines[0].Split(' ');
        if(req.Length!=3 || req[0]!="GET") return;
        var headers=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        foreach(var line in lines.Skip(1)) {
            int colon=line.IndexOf(':');
            if(colon>0) headers[line.Substring(0,colon).Trim()]=line.Substring(colon+1).Trim();
        }
        string host;
        if(!headers.TryGetValue("Host",out host) || !hosts.Contains(host)) { Http(p,"403 Forbidden","text/plain","Adres spoza sieci gry.");return; }
        string path=req[1];
        int qmark=path.IndexOf('?');
        if(qmark>=0) path=path.Substring(0,qmark);
        if(path=="/" || path=="/index.html") { Http(p,"200 OK","text/html; charset=utf-8",page); return; }
        if(path=="/status") { Http(p,"200 OK","application/json; charset=utf-8",StatusJson()); return; }
        if(path!="/play") { Http(p,"404 Not Found","text/plain","404"); return; }
        string origin,key,upgrade,wsVer;
        bool keyOk=false;
        if(headers.TryGetValue("Sec-WebSocket-Key",out key)) {
            try { keyOk=Convert.FromBase64String(key).Length==16; } catch { keyOk=false; }
        }
        if(!headers.TryGetValue("Origin",out origin) || !String.Equals(origin,"http://"+host,StringComparison.OrdinalIgnoreCase) ||
            !keyOk || !headers.TryGetValue("Upgrade",out upgrade) || upgrade.ToLowerInvariant()!="websocket" ||
            !headers.TryGetValue("Sec-WebSocket-Version",out wsVer) || wsVer!="13") {
            Http(p,"403 Forbidden","text/plain","Brak dostepu.");return;
        }
        string accept;
        using(var sha=SHA1.Create()) accept=Convert.ToBase64String(sha.ComputeHash(Encoding.ASCII.GetBytes(key+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
        byte[] answer=Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "+accept+"\r\n\r\n");
        p.io.Write(answer,0,answer.Length);
        string s=p.ReadMessage(); if(s==null)return;
        var join=s.Split('|');
        bool admin=join.Length==5 && join[1]==owner && p.local;
        if(join.Length!=5 || join[0]!="join" || (!admin && join[1]!=guest)) {
            p.Send("{\"err\":\"Otwórz pełny link z zaproszeniem od gospodarza.\"}"); return;
        }
        lock(Sync) {
            string err=room.Join(p,admin,join[2],join[3],join[4]);
            if(err!=null) { p.Send(Json.Serialize(new {err=err})); return; }
            p.Send(Json.Serialize(new {
                self=p.player.id,
                reconnect=p.player.key,
                invites=admin?invites:null,
                inviteList=admin?inviteItems.Select(z=>new{z.url,z.label}).ToArray():null
            }));
            p.Send(room.Packet());
            room.dirty=true;
        }
        if(p.socket!=null)p.socket.ReceiveTimeout=35000;
        long last=Watch.ElapsedMilliseconds;
        int count=0;
        while(!p.dead) {
            s=p.ReadMessage(); if(s==null) return;
            long now=Watch.ElapsedMilliseconds;
            if(now-last>1000){count=0;last=now;}
            if(++count>100) return;
            if(s=="ping"){p.Send("{\"pong\":1}");continue;}
            lock(Sync) if(p.player!=null && p.player.peer==p) room.Input(p.player,s);
        }
    }
    static void Listen(TcpListener listener) {
        while(!stopping) {
            TcpClient socket;
            try { socket=listener.AcceptTcpClient(); } catch {return;}
            if(Interlocked.Increment(ref active)>32) {Interlocked.Decrement(ref active);socket.Close();continue;}
            var p=new Peer{socket=socket};
            ThreadPool.QueueUserWorkItem(delegate(object ignored) {
                try {Handle(p);}
                catch(Exception e) {if(!(e is IOException || e is SocketException || e is ObjectDisposedException)) Console.WriteLine("Polaczenie: "+e.GetType().Name);}
                finally {
                    p.Close();
                    lock(Sync) if(p.player!=null && p.player.peer==p) room.Left(p.player);
                    Interlocked.Decrement(ref active);
                }
            });
        }
    }
    internal static void Stop() {
        stopping=true;
        lock(Sync) {
            foreach(var l in activeListeners) { try { l.Stop(); } catch {} }
            activeListeners.Clear();
            foreach(var pl in room.Players.ToArray()) { if(pl.peer!=null) pl.peer.Close(); }
        }
    }
    internal static InviteItem[] GetInviteItems() {
        lock(Sync) return inviteItems.ToArray();
    }
    internal static void Run(string[] args,Action<string,string[]> ready) {
        stopping=false;
        bool test=args.Contains("--test"), solo=test||args.Contains("--local");
        using(var f=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("home"))) page=f.ReadToEnd();
        lock(Sync) {
            room=new Game();
            hosts.Clear();
            invites.Clear();
            inviteItems.Clear();
            guest=Token(9);
            owner=Token();
        }
        var candidates=new List<InviteItem>();
        var seen=new HashSet<IPAddress>();
        seen.Add(IPAddress.Loopback);
        if(!solo) foreach(var nic in NetworkInterface.GetAllNetworkInterfaces()) {
            if(nic.OperationalStatus!=OperationalStatus.Up || nic.NetworkInterfaceType==NetworkInterfaceType.Loopback) continue;
            var props=nic.GetIPProperties();
            bool hasGateway=props.GatewayAddresses!=null && props.GatewayAddresses.Any(g=>g.Address!=null && g.Address.AddressFamily==AddressFamily.InterNetwork && !IPAddress.Any.Equals(g.Address));
            foreach(var un in props.UnicastAddresses) {
                var ip=un.Address;
                if(ip.AddressFamily==AddressFamily.InterNetwork && Private(ip) && !IPAddress.IsLoopback(ip) && seen.Add(ip)) {
                    candidates.Add(new InviteItem{
                        host=ip.ToString(),
                        label=AdapterLabel(nic.Name,nic.Description,nic.NetworkInterfaceType,ip),
                        score=AdapterScore(nic.Name,nic.Description,nic.NetworkInterfaceType,ip,hasGateway)
                    });
                }
            }
        }
        candidates=candidates.OrderByDescending(c=>c.score).ThenBy(c=>c.host).ToList();
        int port=test?0:8787;
        var ls=new List<TcpListener>();
        var boundItems=new List<InviteItem>();
        for(int j=0;j<20;j++) {
            bool busy=false;
            boundItems.Clear();
            try {
                var loop=new TcpListener(IPAddress.Loopback,port);
                loop.Server.ExclusiveAddressUse=true;
                loop.Start();
                port=((IPEndPoint)loop.LocalEndpoint).Port;
                ls.Add(loop);
                foreach(var c in candidates) {
                    try {
                        var l=new TcpListener(IPAddress.Parse(c.host),port);
                        l.Server.ExclusiveAddressUse=true;
                        l.Start();
                        ls.Add(l);
                        boundItems.Add(c);
                    } catch(SocketException se) {
                        if(se.SocketErrorCode==SocketError.AddressAlreadyInUse) { busy=true; break; }
                    }
                }
                if(!busy) break;
            } catch(SocketException) { busy=true; }
            foreach(var l in ls) { try { l.Stop(); } catch {} }
            ls.Clear();
            port++;
            if(j==19) throw new IOException("Brak wolnego portu TCP (8787–8806).");
        }
        lock(Sync) {
            activeListeners=ls;
            hosts.Add("127.0.0.1:"+port);
            hosts.Add("localhost:"+port);
            foreach(var c in boundItems) {
                hosts.Add(c.host+":"+port);
                c.url="http://"+c.host+":"+port+"/#"+guest;
                c.label=c.label+" • "+c.host+":"+port;
                invites.Add(c.url);
                inviteItems.Add(c);
            }
            if(invites.Count==0) {
                string fallback="http://127.0.0.1:"+port+"/#"+guest;
                invites.Add(fallback);
                inviteItems.Add(new InviteItem{url=fallback,host="127.0.0.1",label="Ten komputer • 127.0.0.1:"+port,score=0});
            }
        }
        string local="http://127.0.0.1:"+port+"/#"+owner;
        ThreadPool.SetMinThreads(16,8);
        foreach(var lst in ls) {var listener=lst;new Thread(new ThreadStart(delegate(){Listen(listener);})){IsBackground=true}.Start();}
        ready(local,invites.ToArray());
        double next=Watch.Elapsed.TotalSeconds;
        int step=0;
        while(!stopping) {
            double now=Watch.Elapsed.TotalSeconds;
            if(now<next){ Thread.Sleep(Math.Max(1,(int)((next-now)*1000))); continue; }
            next=Math.Max(next+.025,now-.12);
            lock(Sync) {
                room.Tick(.025);
                if(room.Players.Count>0 && (room.dirty || (++step % ((room.phase=="play" || room.phase=="count") ? 2 : 10))==0)) {
                    var snapshot=room.Packet();
                    foreach(var player in room.Players) if(player.peer!=null) player.peer.Publish(snapshot);
                    room.dirty=false;
                }
            }
        }
    }
}
}
