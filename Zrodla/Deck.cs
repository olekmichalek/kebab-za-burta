using System;
using System.Collections.Generic;
using System.Linq;
namespace ZaBurta {
partial class Game {
    void Push(Player p,int by,double dx,double dy,double speed){
        double d=Len(dx,dy);if(d<.1){d=1;dx=1;}
        p.vx=dx*speed/d;p.vy=dy*speed/d;p.stun=.38;p.by=by;p.lastHit=3;
    }
    void Fall(Player p,Van v) {
        p.fell++;p.wet=2.4;p.hand=0;p.stun=p.vx=p.vy=0;p.bubble=0;
        var enemy=Players.Find(z=>z.id==p.by && z!=p);
        if(enemy!=null && p.lastHit>0){
            enemy.ko++;
            Event("splash",enemy.name+" wysłał "+p.name+" na kąpiel!",p.team,p.id);
        } else Event("splash",p.name+" sprawdza temperaturę wody!",p.team,p.id);
    }
    void Aim(Player p,out double dx,out double dy) {
        dx=p.fx;dy=p.fy;
        double best=-100;
        foreach(var q in Players){
            if(q==p || q.team!=p.team || !q.online || q.wet>0 || vans[q.team].driver==q.id)continue;
            double x=q.x-p.x,y=q.y-p.y,d=Len(x,y);
            if(d<1 || d>680)continue;
            double dot=(x*p.fx+y*p.fy)/d;
            double score=dot-d*.00052+(q.hand==0?.23:0);
            if(score>best && (dot>.6 || ((p.ax==0 && p.ay==0) && q.hand==0))){best=score;dx=x/d;dy=y/d;}
        }
    }
    void Throw(Player p,Van v,bool aimed=false){
        if(p.cd>0)return;
        if(p.hand==0){Dash(p,v);return;}
        double dx=p.fx,dy=p.fy;if(!aimed)Aim(p,out dx,out dy);
        int hand=p.hand;double speed=685;
        v.shots.Add(new Shot{x=p.x,y=p.y,vx=dx*speed,vy=dy*speed,t=.92,hand=hand,from=p.id});
        p.hand=0;p.cd=.27;
        Event("toss","",p.team,p.id);
    }
    void Dash(Player p,Van v){
        double dx=p.fx,dy=p.fy;
        p.cd=.82;
        p.vx=dx*660;p.vy=dy*660;p.stun=.11;
        foreach(var q in Players){
            if(q==p || q.team!=p.team || q.wet>0 || q.inv>0 || q.id==v.driver)continue;
            double x=q.x-p.x,y=q.y-p.y;
            if(Len(x,y)<142 && dx*x+dy*y>0)Push(q,p.id,x,y,690);
        }
        Event("toss","",p.team,p.id);
    }
    void Surprise(Van v,int team){
        int kind=dice.Next(5);
        var crew=Players.Where(p=>p.team==team && p.online && p.wet<=0 && p.id!=v.driver).OrderBy(z=>dice.Next()).ToList();
        if(crew.Count==0)return;
        if(kind==0){
            int dir=dice.Next(2)==0?1:-1;
            v.hazards.Add(new Hazard{time=3.6,type=2,x=dir});
            Event("bad",dir>0?"Przechył! Wszyscy w prawo!":"Przechył! Wszyscy w lewo!",team);
        }else if(kind==1){
            foreach(var p in crew.Take(2))v.hazards.Add(new Hazard{x=p.x,y=p.y,time=2.6,type=1});
            Event("bad","Kraken! Uciekaj z czerwonego pola!",team);
        }else if(kind==2){
            for(int i=0;i<3;i++)v.hazards.Add(new Hazard{time=11,type=0,x=-255+i*252+dice.Next(-46,46),y=dice.Next(-75,86)});
            Event("bad","Kto rozlał czosnkowy?!",team);
        }else if(kind==3){
            var q=crew.OrderByDescending(p=>p.hand).First();
            v.hazards.Add(new Hazard{x=q.x,y=q.y,time=2.8,type=3});
            Event("bad","Mewa poluje na kebaba!",team);
        }else{
            v.hazards.Add(new Hazard{x=dice.Next(-260,261),y=dice.Next(-62,77),time=7,type=4});
            Event("box","Złota napiwkowa! Złap monetę!",team);
        }
    }
    void Deck(Van v,int team,double dt) {
        if((v.eventIn-=dt)<=0){
            Surprise(v,team);
            int baseEv=pace==0?17:pace==2?9:13;
            v.eventIn=Math.Max(6,baseEv+dice.Next(pace==2?4:6)-day);
        }
        var crew=Players.Where(p=>p.team==team && p.online).ToArray();
        foreach(var h in v.hazards.ToArray()){
            h.time-=dt;
            if(h.time<.68 && (h.type==1 || h.type==3) && h.time+dt>=.68) {
                foreach(var q in crew){
                    if(q.wet>0 || q.id==v.driver || q.inv>0 || Len(q.x-h.x,q.y-h.y)>92)continue;
                    if(h.type==1)Push(q,-1,q.x-h.x,q.y-h.y,1070);
                    else {q.hand=0;q.Say("Oddaj!");}
                }
                if(h.type==1)Damage(v,team,6,"Macka w pokład!");
                Event("splat","",team);
            }
            if(h.time<=0)v.hazards.Remove(h);
        }
        foreach(var p in crew) {
            p.cd-=dt;p.stun-=dt;p.inv-=dt;p.useCd-=dt;p.lastHit-=dt;p.ammo-=dt;
            if(p.wet>0){
                p.wet-=dt;
                if(p.wet<=0){p.Spawn();p.Say("Żyję!");}
                continue;
            }
            if(v.driver==p.id)continue;
            double speed=(v.skates?342:279)*(v.perk==0?1.28:1);
            double norm=Math.Max(1,Len(p.ax,p.ay));
            bool slippery=false;
            foreach(var h in v.hazards.ToArray()){
                if(h.type==2 && h.time<2.8)p.vx+=h.x*dt*720;
                if(Len(p.x-h.x,p.y-h.y)>63)continue;
                if(h.type==0)slippery=true;
                if(h.type==4){
                    v.hazards.Remove(h);v.cash+=25;Event("cash",p.name+" łapie +25 zł!",team,p.id);
                }
            }
            if(p.stun<=0) {
                if(norm>=1 && Len(p.ax,p.ay)>.1){
                    double length=Len(p.ax,p.ay);
                    p.fx=p.ax/length;p.fy=p.ay/length;
                }
                if(slippery){p.vx+=p.ax*dt*1450;p.vy+=p.ay*dt*1450;}
                else {p.x+=p.ax/norm*speed*dt;p.y+=p.ay/norm*speed*dt;}
            }
            p.x+=p.vx*dt;p.y+=p.vy*dt;
            double damping=p.stun>0?.916:slippery?.972:.82;
            p.vx*=damping;p.vy*=damping;
            for(int i=0;i<8;i++){
                double dx=p.x-stops[i,0],dy=p.y-stops[i,1];
                double d=Len(dx,dy*1.35);
                if(d<66 && d>.001){p.x+=dx/d*(66-d);p.y+=dy/d*(66-d);}
            }
            double edgeY=188;
            if((Math.Abs(p.x)>454 || Math.Abs(p.y)>edgeY+8) && p.inv<=0 && (p.stun>0 || Math.Abs(p.vx)>180 || Math.Abs(p.vy)>180)){
                Fall(p,v);continue;
            }
            p.x=Cap(p.x,-435,435);p.y=Cap(p.y,-edgeY,edgeY);
        }
        foreach(var shot in v.shots.ToArray()){
            shot.t-=dt;
            shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
            bool gone=shot.t<=0 || Math.Abs(shot.x)>468 || Math.Abs(shot.y)>224;
            if(!gone && !shot.floor && shot.hand>0 && Len(shot.x-stops[6,0],shot.y-stops[6,1])<68) {
                if(TryServeShot(v,team,shot)) gone=true;
            }
            foreach(var q in crew) {
                if(gone || q.wet>0 || q.id==v.driver || (q.id==shot.from && !shot.floor) || Len(q.x-shot.x,q.y-shot.y)>44)continue;
                if(q.hand==0){
                    q.hand=shot.hand;q.Say("Dzięki!");Event("take","",team,q.id);
                }else if(!shot.floor){
                    if(q.inv<=0)Push(q,shot.from,shot.vx,shot.vy,625);q.Say("Ej!");
                }else continue;
                gone=true;
            }
            if(!shot.floor && shot.t<.26 && !gone){
                shot.vx=shot.vy=0;shot.floor=true;shot.t=7;
            }
            if(gone)v.shots.Remove(shot);
        }
    }
}
}
