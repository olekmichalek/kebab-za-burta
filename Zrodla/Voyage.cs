using System;
using System.Collections.Generic;
using System.Linq;
namespace ZaBurta {
partial class Game {
    void AddOrder(Van v,bool delivery,int preset) {
        bool vip=preset==-2 || (preset<0 && !delivery && elapsed>18 && !v.tickets.Any(o=>o.vip) && v.tickets.Count<3 && dice.Next(pace==2?3:5)==0);
        var pool=new List<int>{3,5,9,7,11,13,15};
        pool.RemoveAll(r=>v.tickets.Any(o=>o.recipe==r));
        if(delivery && preset<0 && pool.Any(r=>r>=7 && r!=9))pool.RemoveAll(r=>r==3||r==5||r==9);
        if(day==1 && elapsed<30 && !delivery)pool.Remove(15);
        int rec=preset==0?3:preset==1?5:pool[dice.Next(pool.Count)];
        int ingredients=((rec&2)>>1)+((rec&4)>>2)+((rec&8)>>3);
        int dest=delivery?dice.Next(6):-1;
        if(delivery && Len(v.x-docks[dest,0],v.y-docks[dest,1])<260)dest=(dest+3)%6;
        double time=(delivery?56:33)+ingredients*4-(day-1)*3;
        if(vip)time=17+ingredients*2;
        time*=(pace==0?1.22:pace==2?.86:1.0);
        int customer=dice.Next(8);
        while(v.tickets.Any(o=>o.client==customer))customer=(customer+1)%8;
        v.tickets.Add(new Ticket{
            id=++ticketSerial,claim=-1,recipe=rec,port=dest,
            price=((delivery?64:16)+ingredients*8)*(vip?2:1),
            max=time,left=time,client=customer,vip=vip
        });
        v.tickets=v.tickets.OrderBy(o=>o.port<0?0:1).ThenBy(o=>o.vip?1:0).ToList();
    }
    void Paid(Van v,int team,Ticket order,Player p,bool trickShot=false) {
        bool delivery=order.port>=0;
        v.tickets.Remove(order);
        if(order.fake && dice.NextDouble()<(delivery?.55:.41)){
            v.combo=0;v.cash=Math.Max(0,v.cash-22);
            v.hazards.Add(new Hazard{x=0,y=40,type=0,time=10});
            Event("bad","„TO JEST PARAGON!”  −22 zł i plama sosu",team);
            if(p!=null)p.Say("Była kontrola…");
        }else {
            int tip=(int)Math.Ceiling(order.left/order.max*10)+Math.Min(6,v.combo)*2+(pace==2?2:0)+(trickShot?5:0);
            if(IsHandicapped(team)) tip=(int)Math.Ceiling(tip*1.25);
            if(v.perk==2)tip*=2;
            int price=order.price*(v.perk==3 && !delivery?2:1)+tip;
            if(v.comboLeft<=0)v.combo=0;
            v.tips+=tip;v.cash+=price;v.combo++;v.comboLeft=11;
            if(p!=null)p.sold++;
            if(delivery){v.delivered++;v.perk=order.port;v.perkTime=18;}
            else v.orders++;
            string prefix=trickShot?"Rzut za 3! ":"";
            Event("cash",prefix+(delivery?ports[order.port]:order.vip?"Kurs VIP":"Okienko")+"   +"+price+" zł"+(order.fake?"   •   Ale łyknął!":v.combo>=3?"   •   Seria ×"+v.combo:""),team,p!=null?p.id:-1);
        }
        AddOrder(v,delivery,order.vip && v.tickets.Count==3?-2:-1);
    }
    Ticket FindMatchingTicket(Van v,int hand,int playerId) {
        var claimed=v.tickets.FirstOrDefault(o=>!o.loaded && o.claim==playerId && (o.recipe==hand || hand==16));
        if(claimed!=null) return claimed;
        return v.tickets.FirstOrDefault(o=>!o.loaded && (o.recipe==hand || hand==16));
    }
    bool TryServeShot(Van v,int team,Shot shot) {
        var order=FindMatchingTicket(v,shot.hand,shot.from);
        if(order==null) return false;
        var thrower=Players.Find(z=>z.id==shot.from);
        order.fake=shot.hand==16;
        if(order.fake && thrower!=null) thrower.bluff++;
        order.claim=-1;
        if(order.port>=0) {
            order.loaded=true;
            if(thrower!=null) thrower.jobs++;
            order.left=Math.Max(order.left,24);
            Event("load","Paczka wrzucona w locie! Kierunek "+ports[order.port],team,shot.from);
        } else {
            Paid(v,team,order,thrower,true);
        }
        return true;
    }
    void Use(Player p,Van v) {
        int near=-1;double best=113;
        for(int i=0;i<8;i++){
            double d=Len(stops[i,0]-p.x,stops[i,1]-p.y);
            if(d<best){best=d;near=i;}
        }
        if(near==2){Drive(p,v);return;}
        if(near==0){
            if(p.hand==1)p.Say("Mam już pitę!");
            else {p.hand=1;Event("take","",p.team,p.id);}
        }else if(near==1 || near==3 || near==4){
            int bit=near==1?2:near==3?4:8;
            if(p.hand==0 || p.hand==16){p.Say("Najpierw pita!");return;}
            if((p.hand&bit)==0 && bit==2){
                if(v.grill>0){p.Say("Jeszcze się piecze!");return;}
                v.grill=v.perk==1?0:IsHandicapped(p.team)?1.0:v.skates?1.1:2.4;
            }
            p.hand^=bit;Event("take","",p.team,p.id);
        } else if(near==5){
            if(v.hp>=100){p.Say("Nówka sztuka!");return;}
            if(v.repair>0){p.Say("Klucz stygnie!");return;}
            v.repair=9;v.hp=Math.Min(100,v.hp+28);p.fix++;
            Event("fix","Śruba po śrubie!  +28 do kadłuba",p.team,p.id);
        }else if(near==7){
            p.hand=16;p.Say("100% papieru!");Event("take","",p.team,p.id);
        }else if(near==6){
            if(p.hand==0){p.Say("Gdzie kebab?");return;}
            var order=FindMatchingTicket(v,p.hand,p.id);
            if(order==null){p.Say("Inny skład!");return;}
            order.fake=p.hand==16;if(order.fake)p.bluff++;
            order.claim=-1;
            p.hand=0;
            if(order.port>=0){
                order.loaded=true;p.jobs++;order.left=Math.Max(order.left,24);
                Event("load","Paczka w aucie! Kierunek "+ports[order.port],p.team,p.id);
            } else Paid(v,p.team,order,p);
        }else {p.Say("Bliżej blatu!");return;}
    }
    void Drive(Player p,Van v){
        if(v.driver==p.id){v.driver=-1;p.ax=p.ay=0;Event("join","Autopilot przejął ster.",p.team);return;}
        if(v.driver>=0){p.Say("Ster zajęty!");return;}
        v.driver=p.id;p.ax=p.ay=p.vx=p.vy=0;p.x=0;p.y=-58;
        Event("boost",p.name+" prowadzi!",p.team);
    }
    void RescueCastaway(Van v,int team) {
        string whoName=castaway.name;
        castaway.active=false;
        castIn=28+dice.Next(10);
        v.cash+=45; v.hp=Math.Min(100,v.hp+15); v.rescues++;
        var driver=Players.Find(p=>p.id==v.driver);
        if(driver!=null) driver.rescues++;
        Event("box",(driver!=null?driver.name+" ratuje: ":"Autopilot ratuje: ")+whoName+"! +45 zł, +15% kadłuba",team,driver!=null?driver.id:-1);
        if(mode==1) Event("bad","Rywale uratowali rozbitka (+45 zł)!",1-team);
    }
    void Honk(Player p,Van v){
        v.horn=4;
        if(mode==1){
            Van other=vans[1-p.team];
            if(Len(v.x-other.x,v.y-other.y)<218){
                other.stuck=1.6;
                Event("bad","Oberwaliście falą sosu!",1-p.team);
                other.hazards.Add(new Hazard{x=dice.Next(-190,190),y=dice.Next(-65,65),type=0,time=8});
                Event("quack","Sos trafił w rywali!",p.team,p.id);return;
            }
        }
        Event("quack","KWA KWA!",p.team,p.id);
        for(int i=0;i<timers.Length;i++){
            if(timers[i]<=0 && Len(boxes[i,0]-v.x,boxes[i,1]-v.y)<184)Collect(v,p.team,i);
        }
        if(castaway.active && Len(v.x-castaway.x,v.y-castaway.y)<195) RescueCastaway(v,p.team);
    }
    void Collect(Van v,int team,int i){
        timers[i]=31;
        var driver=Players.Find(p=>p.id==v.driver);
        if(driver!=null)driver.boxes++;
        v.hp=Math.Min(100,v.hp+6);v.cash+=7;
        Event("box","Łup! +7 zł i naprawa",team);
    }
    void Damage(Van v,int team,int amount,string text){
        if(v.immune>0 || v.perk==4)return;
        if(v.armor)amount=(amount+1)/2;
        v.hp=Math.Max(0,v.hp-amount);v.immune=2.1;v.hit=.45;
        Event("bad",text+"  −"+amount,team);
    }
    void Ram(){
        var v=vans[0];var w=vans[1];double dx=v.x-w.x,dy=v.y-w.y,d=Len(dx,dy);
        if(d>57 || v.crash>0 || w.crash>0)return;
        dx=d>.01?dx/d:1;dy=d>.01?dy/d:0;
        v.crash=w.crash=2.5;
        int loser=(v.boosting>0)==(w.boosting>0)?-1:v.boosting>0?1:0;
        if(loser>=0){
            int sum=Math.Min(18,vans[loser].cash);
            vans[loser].cash-=sum;vans[1-loser].cash+=sum;
            Damage(vans[loser],loser,12,"Taran! −"+sum+" zł i kadłub");
            Event("cash","Udany taran! +"+sum+" zł",1-loser);
        }else {v.hit=w.hit=.4;Event("bad","Stłuczka! A kto miał pierwszeństwo?");}
        v.vx=dx*260;v.vy=dy*260;w.vx=-v.vx;w.vy=-v.vy;
        v.stuck=w.stuck=.52;
    }
    void Voyage(Van v,int team,double dt) {
        v.boost-=dt;v.horn-=dt;v.hit-=dt;v.grill-=dt;v.repair-=dt;
        if((v.perkTime-=dt)<=0)v.perk=-1;
        if(v.perk==1)v.grill=0;
        v.stuck-=dt;v.boosting-=dt;v.immune-=dt;v.crash-=dt;v.comboLeft-=dt;v.rest-=dt;
        if(v.comboLeft<=0)v.combo=0;
        foreach(var order in v.tickets.ToArray()){
            order.left-=dt;
            if(order.left>0)continue;
            v.tickets.Remove(order);
            if(order.loaded)Event("bad","Klient nie czekał. Paczka do kosza!",team);
            v.combo=0;AddOrder(v,order.port>=0,order.vip && v.tickets.Count==3?-2:-1);
        }
        var delivery=v.tickets.Find(o=>o.port>=0 && o.loaded);
        var pilot=Players.Find(p=>p.id==v.driver && p.online);
        double tx,ty,scale;
        if(pilot!=null){
            tx=pilot.ax;ty=pilot.ay;scale=v.boosting>0?325:174;
            if(tx==0 && ty==0 && v.boosting>0){tx=Math.Cos(v.angle);ty=Math.Sin(v.angle);}
        }else{
            int target=delivery!=null?delivery.port:v.route;
            tx=docks[target,0]-v.x;ty=docks[target,1]-v.y;
            scale=delivery==null?56:(IsHandicapped(team)?118:96);
            if(delivery==null && Len(tx,ty)<58){v.route=(v.route+1)%6;v.rest=1;}
            if(v.rest>0 && delivery==null)scale=0;
        }
        double norm=Math.Max(1,Len(tx,ty));
        if(v.stuck<=0) {
            v.vx+=(tx/norm*scale-v.vx)*dt*6;v.vy+=(ty/norm*scale-v.vy)*dt*6;
        }else{v.vx*=.93;v.vy*=.93;}
        for(int i=0;i<2;i++) {
            double dx=whirl[i,0]-v.x,dy=whirl[i,1]-v.y;
            if(Len(dx,dy)<73) {v.vx+=dy*dt*6;v.vy-=dx*dt*6;}
        }
        if(Len(v.vx,v.vy)>6)v.angle=Math.Atan2(v.vy,v.vx);
        v.x=Cap(v.x+v.vx*dt,46,1354);v.y=Cap(v.y+v.vy*dt,85,563);
        for(int i=0;i<rocks.GetLength(0);i++) {
            if(Len(v.x-rocks[i,0],v.y-rocks[i,1])<32 && v.immune<=0 && v.perk!=4) {
                Damage(v,team,pilot==null?6:11,"Rafa koralowa!");v.vx*=.45;v.vy*=.45;
            }
        }
        for(int i=0;i<timers.Length;i++) if(timers[i]<=0 && Len(v.x-boxes[i,0],v.y-boxes[i,1])<(v.perk==5?185:v.magnet?110:43))
            Collect(v,team,i);
        if(castaway.active && Len(v.x-castaway.x,v.y-castaway.y)<76) RescueCastaway(v,team);
        if(delivery!=null && Len(v.x-docks[delivery.port,0],v.y-docks[delivery.port,1])<83) Paid(v,team,delivery,null);
    }
}
}
