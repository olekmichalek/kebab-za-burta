using System;
using System.Collections.Generic;
using System.Linq;
namespace ZaBurta {
class Player {
    internal Peer peer;
    internal string key=Server.Token();
    internal bool owner;
    internal double gone,ax,ay,vx,vy,fx=1,fy,stun,cd,sayCd,useCd,inv,quiet,ammo,lastHit;
    internal int by=-1;
    public string name,mark="";
    public int id,hat,team,hand,sold,fell,ko,fix,bluff,vote=-1,jobs,boxes,rescues;
    public double x,y,wet,bubble;
    public bool online=true;
    public void Spawn() {
        x=-237+id*158;y=20+30*(id%2);vx=vy=ax=ay=wet=cd=stun=ammo=0; inv=1.6;by=-1;
        hand=0;fx=id<2?1:-1;fy=0;
    }
    public void Say(string msg,double duration=1.7){mark=msg;bubble=duration;}
    internal object Net(){
        return new {id,name,hat,team,hand,sold,fell,ko,fix,bluff,vote,jobs,boxes,rescues,online,
           gone=online?0:(int)Math.Ceiling(Math.Max(0,gone)),
           x=Game.R(x),y=Game.R(y),fx=Game.R(fx),fy=Game.R(fy),walk=(ax!=0||ay!=0),
           wet=Game.R(wet),inv=Game.R(inv),cd=Game.R(cd),stun=Game.R(stun),say=bubble>0?mark:""};
    }
}
class Ticket {
    public int id,recipe,port,price,client,claim=-1;
    public double left,max;
    public bool loaded,fake,vip;
}
class Shot {
    public double x,y,vx,vy,t;
    public int hand,from;
    public bool floor;
}
class Hazard {
    public double x,y,time;
    public int type;
}
class Castaway {
    public double x,y,left,max;
    public bool active;
    public string name="";
}
class Van {
    public double x=700,y=345,vx,vy,angle,boost,hit,horn,repair,grill,hp=100,comboLeft,stuck;
    public int driver=-1,cash,tips,combo,delivered,orders,goal,route,rescues;
    public bool magnet,armor,skates;
    public List<Ticket> tickets=new List<Ticket>();
    public List<Shot> shots=new List<Shot>();
    public List<Hazard> hazards=new List<Hazard>();
    internal double eventIn=15,crash,immune,boosting,rest;
    internal int perk=-1;
    internal double perkTime;
    internal object Net(bool handicap) {
        return new {x=Game.R(x),y=Game.R(y),vx=Game.R(vx),vy=Game.R(vy),angle=Game.R(angle),
          boost=Game.R(boost),hit=Game.R(hit),horn=Game.R(horn),hp=Game.R(hp),repair=Game.R(repair),
          grill=Game.R(grill),stuck=Game.R(stuck),driver,cash,tips,combo,delivered,orders,goal,rescues,
          magnet,armor,skates,handicap,perk,perkTime=Game.R(perkTime),
          tickets=tickets.Select(o=>new{o.id,o.claim,o.recipe,o.port,o.price,o.client,o.max,left=Game.R(o.left),o.loaded,o.fake,o.vip}).ToArray(),
          shots=shots.Select(s=>new{x=Game.R(s.x),y=Game.R(s.y),t=Game.R(s.t),s.hand,s.floor}).ToArray(),
          hazards=hazards.Select(h=>new{x=Game.R(h.x),y=Game.R(h.y),time=Game.R(h.time),h.type}).ToArray()};
    }
}
class News {
    public int id,team,who;
    public string kind,text;
}
partial class Game {
    public readonly List<Player> Players=new List<Player>();
    public bool dirty;
    public string phase="lobby";
    int lead=-1,mode,pace=1,day=1,serial,ticketSerial,round,upgrade=-1,forfeitWinner=-1;
    double clock,elapsed,castIn=22;
    bool paused,success;
    Van[] vans={new Van()};
    Castaway castaway=new Castaway();
    Queue<News> news=new Queue<News>();
    Random dice=new Random();
    static readonly string[] calls={"KWA KWA!","Do steru!","Rzuć mi!","RATUNKU!"};
    static readonly string[] ports={"Bananowo","Ostra Góra","Hotel Perła","Disco Molo","Zatoka Fok","Krabowo"};
    static readonly string[] castNames={"Rozbitek Mietek","Kaczka Rozbitka","Turysta z materaca","Kucharz bez tratwy","Zgubiony kurier"};
    static readonly int[,] stops={{-346,-126},{-173,-126},{0,-126},{173,-126},{346,-126},{-346,130},{0,130},{346,130}};
    static readonly int[,] docks={{150,138},{684,126},{1240,142},{1240,500},{720,520},{156,504}};
    static readonly int[,] rocks={{319,214},{410,455},{920,180},{1072,392},{548,318},{809,421},{231,349},{1194,271},{990,515},{475,101},{79,310},{853,290}};
    static readonly int[,] whirl={{413,330},{1003,297}};
    static readonly int[,] boxes={{120,226},{309,408},{460,170},{610,423},{745,237},{915,364},{1095,222},{1286,372},{1045,484},{343,100},{510,507},{834,503}};
    static readonly int[,] castSpots={{280,280},{540,195},{860,210},{1110,285},{640,375},{875,455},{265,450},{1110,445}};
    double[] timers=new double[boxes.GetLength(0)];
    int count {get{return Players.Count(p=>p.online);}}
    public int OnlineCount {get{return count;}}
    public int CurrentMode {get{return mode;}}
    public int CurrentPace {get{return pace;}}
    int TeamCount(int team){return Players.Count(p=>p.online && p.team==team);}
    bool IsHandicapped(int team){return mode==1 && TeamCount(team)==1 && TeamCount(1-team)>=2;}
    public static double R(double v){return Math.Round(v,2);}
    static double Len(double x,double y){return Math.Sqrt(x*x+y*y);}
    static double Cap(double x,double a,double b){return Math.Max(a,Math.Min(b,x));}
    static int Number(string s,int min,int max){int n;return Int32.TryParse(s,out n)?Math.Max(min,Math.Min(max,n)):min;}
    void Event(string kind,string text,int team=-1,int who=-1) {
        news.Enqueue(new News{id=++serial,team=team,who=who,kind=kind,text=text});
        if(news.Count>12)news.Dequeue();
        dirty=true;
    }
    public string Packet(){
        return Server.Json.Serialize(new {
          phase,lead,mode,pace,day,round,upgrade,forfeitWinner,clock=R(clock),elapsed=R(elapsed),paused,success,
          castaway=castaway.active?new{x=R(castaway.x),y=R(castaway.y),left=R(castaway.left),max=R(castaway.max),castaway.name}:null,
          players=Players.Select(p=>p.Net()).ToArray(),
          vans=vans.Select((v,i)=>v.Net(IsHandicapped(i))).ToArray(),
          news=news.ToArray(),
          boxes=Enumerable.Range(0,timers.Length).Where(i=>timers[i]<=0).ToArray()});
    }
    void ClearClaims(int playerId) {
        foreach(var v in vans) foreach(var t in v.tickets) if(t.claim==playerId) t.claim=-1;
    }
    public string Join(Peer peer,bool owner,string nick,string look,string key) {
        Player p=null;
        if(!String.IsNullOrEmpty(key)) p=Players.Find(z=>z.key==key && z.owner==owner);
        if(p==null && owner) p=Players.Find(z=>z.owner && !z.online);
        if(p!=null) {
            bool wasOffline=!p.online;
            var oldPeer=p.peer;
            p.peer=peer; peer.player=p; p.gone=0; p.online=true;
            if(owner) lead=p.id;
            if(oldPeer!=null && oldPeer!=peer) oldPeer.Kick("Przejęto sesję w innym oknie.");
            if(wasOffline) Event("join",p.name+" wraca na pokład!",-1,p.id);
            dirty=true;
            return null;
        }
        if(owner && Players.Any(z=>z.owner && z.online)) return "Kapitan już gra w innym oknie. Do drugiej karty użyj linku dla ekipy.";
        if(Players.Count>=4) return "Komplet na pokładzie! W pokoju są już 4 kaczki.";
        if(!owner && lead<0) return "Gospodarz jeszcze nie wszedł do pokoju.";
        int id=Enumerable.Range(0,4).First(z=>Players.All(a=>a.id!=z));
        string name=new string((nick??"").Where(c=>Char.IsLetterOrDigit(c)||c==' '||c=='-'||c=='_').Take(14).ToArray()).Trim();
        if(name=="")name="Kaczor "+(id+1);
        if(Players.Any(z=>z.name==name))name+=" "+(id+1);
        p=new Player{id=id,owner=owner,name=name,hat=Number(look,0,3)};
        if(mode==1) p.team=Players.Count(z=>z.team==0)<=Players.Count(z=>z.team==1)?0:1;
        p.Spawn(); Players.Add(p);
        if(lead<0 || owner) lead=id;
        p.peer=peer; peer.player=p; p.gone=0; p.online=true;
        Event("join",name+" wskakuje na pokład!",-1,p.id);
        return null;
    }
    public void Left(Player p) {
        p.online=false; p.peer=null; p.ax=p.ay=0;
        p.gone=phase=="lobby"?6:25;
        foreach(var v in vans) if(v.driver==p.id) v.driver=-1;
        ClearClaims(p.id);
        if(phase=="play" || phase=="count") Event("join",p.name+" stracił zasięg… (czeka 25 s)",-1,p.id);
        dirty=true;
    }
    void Remove(Player p) {
        foreach(var v in vans) if(v.driver==p.id) v.driver=-1;
        ClearClaims(p.id);
        Players.Remove(p);
        if(lead==p.id) {
            lead=Players.OrderByDescending(a=>a.owner).ThenByDescending(a=>a.online).Select(a=>a.id).DefaultIfEmpty(-1).First();
            paused=false;
        }
        if(Players.Count==0) { Lobby(); news.Clear(); mode=0; return; }
        Event("join",p.name+" opuszcza pokład.");
        if(mode==1 && (phase=="play" || phase=="count")) {
            int t0=Players.Count(z=>z.team==0), t1=Players.Count(z=>z.team==1);
            if(t0==0 || t1==0) {
                forfeitWinner=t0>0?0:1;
                Finish(true,(forfeitWinner==0?"Czerwoni":"Niebiescy")+" wygrywają walkowerem — rywale opuścili wyścig!");
            }
        } else if(mode==0 && (phase=="play" || phase=="count") && Players.Count==1) {
            Event("join","Zostałeś sam na pokładzie — możesz dokończyć zmianę lub wrócić do pokoju.");
        }
    }
    void Lobby(){
        phase="lobby"; clock=elapsed=0; day=1; paused=false; upgrade=-1; forfeitWinner=-1;
        castaway.active=false;
        vans=mode==1?new[]{new Van(),new Van()}:new[]{new Van()};
        foreach(var p in Players){p.Spawn();p.vote=-1;p.bubble=0;}
        dirty=true;
    }
    public void Input(Player p,string s) {
        if(String.IsNullOrEmpty(s) || s.Length>48) return;
        if(s=="leave") { var peer=p.peer; Left(p); Remove(p); if(peer!=null) peer.Close(); return; }
        if(s.StartsWith("i|")) {
            string[] xy=s.Split('|');
            if(xy.Length==3) {p.ax=Number(xy[1],-100,100)/100.0;p.ay=Number(xy[2],-100,100)/100.0;p.quiet=0;}
            return;
        }
        if(s.StartsWith("say") && p.sayCd<=0) {
            p.Say(calls[Number(s.Substring(3),0,3)]); p.sayCd=1;
            Event("quack","",p.team,p.id); return;
        }
        if(s=="home" && p.id==lead) { Lobby(); return; }
        if(s=="pause" && p.id==lead && phase=="play"){ paused=!paused; dirty=true; return; }
        if(phase=="lobby") {
            if(s.StartsWith("hat")) {
                p.hat=Number(s.Substring(3),0,3);
                dirty=true; return;
            }
            if(s.StartsWith("pace") && p.id==lead) {
                pace=Number(s.Substring(4),0,2);
                dirty=true; return;
            }
            if(s.StartsWith("mode") && p.id==lead) {
                int reqMode=Number(s.Substring(4),0,2);
                if(reqMode==2) {
                    Event("bad","Bitwa na sos to tryb poboczny — tymczasowo odłożony.");
                    return;
                }
                mode=reqMode; int i=0;
                foreach(var a in Players) a.team=mode==1?i++%2:0;
                Lobby(); return;
            }
            if(s.StartsWith("swap") && mode==1){
                var q=Players.Find(z=>z.id==Number(s.Substring(4),0,3));
                if(q!=null && (q==p || p.id==lead) && Players.Count(z=>z.team!=q.team)<2) q.team=1-q.team;
                else if(q!=null && (q==p || p.id==lead)) {
                    var other=Players.LastOrDefault(z=>z.team!=q.team);
                    if(other!=null){other.team=q.team;q.team=1-q.team;}
                }
                dirty=true; return;
            }
        }
        if(phase=="lobby" || phase=="end") {
            if(s=="start" && p.id==lead){
                if(count<2){Event("bad","Tryb multiplayer wymaga co najmniej 2 graczy w pokoju.");return;}
                if(mode==1 && (TeamCount(0)==0 || TeamCount(1)==0)){Event("bad","Potrzeba co najmniej jednej kaczki w każdej ekipie.");return;}
                day=1; Start();
            }
            return;
        }
        if(phase=="vote" && s.StartsWith("vote")){p.vote=Number(s.Substring(4),0,2);dirty=true;return;}
        if(phase!="play" || paused) return;
        var v=vans[p.team];
        if(s.StartsWith("claim|")) {
            int tid;
            if(!Int32.TryParse(s.Substring(6),out tid)) return;
            var t=v.tickets.Find(o=>o.id==tid && !o.loaded);
            if(t==null) return;
            if(t.claim==p.id) { t.claim=-1; }
            else {
                foreach(var o in v.tickets) if(o.claim==p.id) o.claim=-1;
                t.claim=p.id;
                p.Say("Biorę to!",1.2);
            }
            dirty=true; return;
        }
        if(p.wet>0 || p.stun>0) return;
        if(s.StartsWith("aim|") && v.driver!=p.id && p.cd<=0){
            var pair=s.Split('|');
            if(pair.Length!=3)return;
            double dx=Number(pair[1],-1000,1000),dy=Number(pair[2],-1000,1000);
            double dist=Len(dx,dy);if(dist<1)return;
            p.fx=dx/dist;p.fy=dy/dist;Throw(p,v,true);
        }else if(s=="act" && p.useCd<=0) {
            p.useCd=.19;
            if(v.driver==p.id)Drive(p,v);
            else Use(p,v);
        } else if(s=="drive" && p.useCd<=0){p.useCd=.2;Drive(p,v);}
        else if(s=="throw" && p.cd<=0){
            if(v.driver==p.id) {
                if(v.boost<=0){v.boost=4;v.boosting=.8;Event("boost","TURBO!",p.team,p.id);}
            }else Throw(p,v);
        } else if(s=="dash" && v.driver!=p.id && p.cd<=0) Dash(p,v);
        else if(s=="honk" && v.horn<=0 && v.driver==p.id) Honk(p,v);
    }
    void Start() {
        phase="count"; clock=3.2; elapsed=0; paused=false; success=false; forfeitWinner=-1; round++; news.Clear();
        castaway.active=false; castIn=pace==0?20:pace==2?20:23;
        if(day==1) upgrade=-1;
        for(int i=0;i<timers.Length;i++) timers[i]=0;
        foreach(var p in Players) {
            p.Spawn(); p.bubble=p.useCd=p.sayCd=0; p.vote=-1;
            if(day==1) p.fell=p.ko=p.sold=p.jobs=p.boxes=p.bluff=p.fix=p.rescues=0;
        }
        for(int k=0;k<vans.Length;k++) {
            var old=vans[k];
            var v=new Van{x=mode==1?625+150*k:700,y=330,route=dice.Next(6)};
            if(day>1){
                v.tips=old.tips; v.cash=old.cash; v.delivered=old.delivered; v.orders=old.orders; v.rescues=old.rescues;
                v.magnet=old.magnet||upgrade==0; v.armor=old.armor||upgrade==1; v.skates=old.skates||upgrade==2;
            }
            vans[k]=v;
            v.goal=v.cash+Target(TeamCount(k));
            AddOrder(v,false,0); AddOrder(v,false,1); AddOrder(v,true,-1);
            if(TeamCount(k)>=3) AddOrder(v,false,-2);
            v.eventIn=pace==0?17:pace==2?9:13;
        }
        dirty=true;
    }
    internal int Target(int n){
        int crew=Math.Max(2,n);
        double raw=(180+95*(crew-1))+(day-1)*(65+22*crew);
        double mult=pace==0?.80:pace==2?1.18:1.0;
        return ((int)Math.Round(raw*mult/5.0))*5;
    }
    void Finish(bool ok,string message) {
        success=ok; paused=false; castaway.active=false;
        if(mode==0 && day<3 && ok){phase="vote";clock=14;foreach(var p in Players)p.vote=-1;}
        else{phase="end";clock=0;}
        Event(ok?"cash":"bad",message);
    }
    void Vote(){
        var v=vans[0];
        int[] scores=new int[3];
        if(v.magnet)scores[0]=-100; if(v.armor)scores[1]=-100; if(v.skates)scores[2]=-100;
        foreach(var p in Players) if(p.vote>=0) scores[p.vote]++;
        upgrade=Enumerable.Range(0,3).OrderByDescending(i=>scores[i]).ThenBy(i=>dice.Next()).First();
        day++; Start();
    }
    void SpawnCastaway() {
        int bestIdx=0; double bestMinDist=-1;
        int tries=castSpots.GetLength(0);
        int offset=dice.Next(tries);
        for(int k=0;k<tries;k++) {
            int i=(offset+k)%tries;
            double sx=castSpots[i,0], sy=castSpots[i,1];
            double minD=vans.Min(v=>Len(v.x-sx,v.y-sy));
            if(minD>220) { bestIdx=i; break; }
            if(minD>bestMinDist) { bestMinDist=minD; bestIdx=i; }
        }
        castaway.x=castSpots[bestIdx,0];
        castaway.y=castSpots[bestIdx,1];
        castaway.max=pace==2?23:28;
        castaway.left=castaway.max;
        castaway.name=castNames[dice.Next(castNames.Length)];
        castaway.active=true;
        Event("box","Rozbitek na mapie! Uratuj go za +45 zł!");
    }
    public void Tick(double dt) {
        foreach(var p in Players.ToArray()) {
            p.bubble-=dt; p.sayCd-=dt; p.quiet+=dt; if(p.quiet>1.3) p.ax=p.ay=0;
            if(!p.online && (p.gone-=dt)<=0) Remove(p);
        }
        if(paused || phase=="lobby" || phase=="end" || count==0) return;
        clock-=dt;
        if(phase=="vote"){
            if(clock<=0 || (clock<12.5 && Players.All(p=>!p.online || p.vote>=0))) Vote();
            return;
        }
        if(phase=="count"){
            if(clock<=0){
                phase="play"; clock=mode==1?180:105;
                Event("go",mode==1?"Wyścig start! Taranuj i zgarniaj dostawy!":day==1?"Otwarte! Kliknij kartę, żeby podzielić zamówienia!":day==2?"Zachód słońca. Rusza druga zmiana!":"Nocny kurs! Ostatnia zmiana.");
            }
            return;
        }
        elapsed+=dt;
        for(int i=0;i<timers.Length;i++) timers[i]-=dt;
        if(castaway.active) {
            castaway.left-=dt;
            if(castaway.left<=0) {
                castaway.active=false; castIn=26+dice.Next(10);
                Event("join","Rozbitek odpłynął na materacu…");
            }
        } else if((castIn-=dt)<=0 && clock>18) {
            SpawnCastaway();
        }
        for(int i=0;i<vans.Length;i++) {
            var v=vans[i];
            Voyage(v,i,dt);
            Deck(v,i,dt);
            if(v.hp<=0){
                if(mode==0){Finish(false,"Bul bul. Food truck na dnie!");return;}
                v.hp=75; v.stuck=4; v.cash=Math.Max(0,v.cash-35);
                Event("bad","Pomoc drogowa! −35 zł",i);
            }
        }
        if(mode==1) Ram();
        if(clock<=0) {
            bool ok=mode!=0 || vans[0].cash>=vans[0].goal;
            Finish(ok,ok?"Koniec zmiany!":"Zabrakło do celu. Jeszcze raz?");
        }
    }
}
}
