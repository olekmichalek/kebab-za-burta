const ports=['Bananowo','Ostra Góra','Hotel Perła','Disco Molo','Zatoka Fok','Krabowo'];
const perks=['Bananowy sprint','Grill bez przerwy','Napiwki ×2','Okienko ×2','Tarcza na kadłub','Magnes na łup'];
const docks=[[150,138],[684,126],[1240,142],[1240,500],[720,520],[156,504]];
const rocks=[[319,214],[410,455],[920,180],[1072,392],[548,318],[809,421],[231,349],[1194,271],[990,515],[475,101],[79,310],[853,290]];
const swirls=[[413,330],[1003,297]];
const loot=[[120,226],[309,408],[460,170],[610,423],[745,237],[915,364],[1095,222],[1286,372],[1045,484],[343,100],[510,507],[834,503]];
const stops=[[-346,-126],[-173,-126],[0,-126],[173,-126],[346,-126],[-346,130],[0,130],[346,130]];
const labels=['PITA','MIĘSO','STER','WARZYWA','OSTRY','NAPRAWA','WYDAJ','PRZEKRĘT'];
const customers=['Pan Janusz','Pani Halinka','DJ Kura','Kapitanka','Głodny Zenek','Baśka','Szef portu','Waldek'];
const playerCache={},particles=[];
let ticketBoxes=[],hoverTicket=-1,lastTick=0,artTime=0;
function updateSprites(snap){
 lastTick=performance.now()/1000;
 for(let p of snap.players){
   let last=playerCache[p.id];
   if(!last||last.wet!==!!p.wet||Math.hypot(last.x-p.x,last.y-p.y)>160){
     last=playerCache[p.id]={x:p.x,y:p.y,gait:0}
   }
   Object.assign(last,{wet:!!p.wet,tx:p.x,ty:p.y})
 }
}
function burst(id,color=gold,n=9){
 let a=playerCache[id];if(!a)return;
 for(let i=0;i<n;i++)particles.push({x:a.x,y:a.y-55,t:performance.now()/1000,dx:(rand(25+i)-.5)*220,dy:-70-rand(71+i)*130,c:color})
}
function tag(t,x,y,size=17,bg=ink,col=white,pad=12){
 ctx.font='900 '+size+'px "Arial Black",Arial,sans-serif';
 let w=ctx.measureText(t).width+pad*2;
 rect(x-w/2,y-size*.82,w,size*1.63,bg,0,0,size*.6);
 word(t,x,y+1,size,col)
}
function bar(x,y,w,h,frac,c,track='#071c32'){
 rect(x,y,w,h,track,0,0,h*.5);
 if(frac>0)rect(x+2,y+2,max(h-4,(w-4)*min(1,frac)),h-4,c,0,0,h*.5)
}
function rock(x,y,s){
 at(x,y,s);oval(0,8,41,17,'#b4fff3');oval(0,10,35,13,'#047b8e');
 poly([-26,7,-15,-21,0,-29,17,-16,24,7,10,15,-14,13],'#586080',ink,3);
 poly([-25,7,-15,-20,0,-28,-4,4],'#a2b5ba',0);
 poly([-6,-5,9,-14,21,-4,28,12,12,18,-7,11],'#7c8294',ink,2.4);back()
}
function flag(x,y,c=red){
 line([x,y,x,y-50],ink,4);
 path('M'+x+' '+(y-49)+'q18 5 35 1v19q-17 5 -35 -1Z',c,ink,2.4);dot(x+15,y-38,5,milk)
}
function drawCastaway(c){
 at(c.x,c.y+sin(tm*3.5)*4);
 dot(0,0,50+7*sin(tm*5),'#ffe53b3b',gold,4);
 oval(0,12,34,14,'#d9fff7aa');
 rect(-26,-8,52,20,'#b86730',ink,3,6);
 for(let i=-1;i<=1;i++)line([i*14,-6,i*14,10],'#7d3e1e',2.5);
 ring(18,8,15,.4);
 duck(-4,8,.56,2,'#ff6078',tm*6,1,1,0);
 tag('POMOCY! +45 zł',0,-52,15,gold,ink,10);
 bar(-32,22,64,7,c.left/c.max,c.left<7?red:mint);
 back()
}
function port(i,x,y,current,hotPort){
 let top=i<3,dir=top?-1:1;
 at(x,y+dir*56);
 oval(0,6,137+2*sin(tm*3+i),59,'#85f3df');oval(0,3,121,52,milk);
 oval(0,1,115,49,i===4?'#caeeed':'#f3b358',ink,3);
 oval(-2,-4,111,43,i===4?'#fff':i===1?'#bd8c70':'#ffdd8f');
 for(let k=0;k<14;k++)oval(-80+rand(i*20+k)*160,rand(i*11+k)*50-24,rand(k)*6+2,2,i===4?'#87e2eb':'#de985c');
 let start=top?4:-66;
 for(let k=0;k<7;k++)rect(-22,start+k*10,44,10,'#c27a44',ink,1.8,2);
 for(let j of [-1,1]){dot(20*j,top?66:-64,5,'#ffb34e',ink,2);dot(20*j,top?35:-32,5,'#ffb34e',ink,2)}
 if(i===0){
   palm(-48,8,.75,-.4);palm(28,9,.65,.16);
   at(4,4,1,-.28);
   path('M-28 -29 Q-26 -5 22 -6 Q16 10 -2 9 Q-25 7 -33 -28Z',gold,ink,3);
   path('M-15 -27 Q1 -6 33 -13 Q26 1 -2 0 Q-13 -2 -20 -25Z','#fff25b',ink,3);back()
 }else if(i===1){
   poly([-72,10,-32,-47,14,-47,58,8,24,18,-32,19],'#5b4856',ink,3);
   path('M-44 -29 L-32 -47 L15 -47 L39 -14 L13 -29 L6 -12 L-5 -31 L-26 -19 L-27 -34Z','#ff542b',ink,2);
   oval(-7,-46,24,7,gold,ink,2.5);
   for(let j=0;j<4;j++)dot(-15+j*6,-60+sin(tm*3+j)*8,4,red);
   hot(52,0,.68,.26)
 }else if(i===2){
   palm(53,0,.6,.35);rect(-64,-56,78,66,milk,ink,3,6);rect(-49,-65,49,11,'#ff5955',ink,2,2);
   for(let j=0;j<3;j++)for(let k=0;k<2;k++)rect(-56+21*j,-48+18*k,15,12,'#2cb5cb',ink,1.8,2);
   rect(-35,-9,20,19,ink);star(-24,-62,12,gold,ink,2)
 }else if(i===3){
   rect(-62,-31,125,44,'#523c78',ink,3,5);
   for(let j=0;j<2;j++){rect(-60+j*90,-39,31,49,'#272e4a',ink,2.5,4);dot(-45+j*90,-8,10,'#c471fd',ink,2);dot(-45+j*90,-29,6,'#ff87a8')}
   dot(0,-29,26,'#df9afb',ink,3);for(let j=-1;j<2;j++){line([-22,-29+j*10,22,-29+j*10],'#774999',2);line([j*10,-50,j*10,-8],'#774999',2)}spark(-10,-39,16)
 }else if(i===4){
   poly([-98,8,-63,-41,-26,11],'#8bcfdb',ink,2);poly([-84,-12,-63,-41,-42,-12,-59,-20,-68,-9],'#fff',ink,2);
   oval(26,3,42,18,'#778ea4',ink,3);dot(6,-14,23,'#91a7b3',ink,3);dot(-3,-19,3,ink);dot(13,-19,3,ink);
   oval(4,-9,12,7,milk);dot(4,-11,4,ink);oval(61,-5,12,7,'#6d8798',ink,2,-.55)
 }else{
   palm(-65,8,.58,-.35);
   for(let k of [-1,1]){
     for(let j=0;j<3;j++)line([k*18,j*7-9,k*(39-j*3),j*7+1],ink,4);
     line([k*25,1,k*45,-18],red,7);at(k*48,-23,.73);
     path('M0 10 Q-25 1 -10 -23 L1 -7 L12 -20 Q24 3 0 10Z',red,ink,4);back()
   }
   oval(0,-5,32,20,red,ink,3);
   for(let j of [-1,1]){dot(j*13,-24,8,white,ink,2);dot(j*13,-23,4,ink)}
   path('M-7 -3 Q-1 5 8 -3',0,ink,2.5)
 }
 if(hotPort)flag(64,7,gold);
 back();
 if(hotPort){
   dot(x,y,78+5*sin(tm*4),'#ffe33739',gold,5);
   if(current){at(x,y+5*sin(tm*4));poly([-14,-14,0,6,14,-14],gold,ink,3);back()}
 }
 tag(ports[i],x,y-dir*43,18,hotPort?gold:ink,hotPort?ink:milk)
}
function miniVan(v,k,mine){
 let c=state.mode===1?teamColors[k]:gold;
 at(v.x,v.y,1,v.angle);
 for(let j=0;j<13;j++){
   let f=(j*.171+tm*1.55)%1;
   oval(-32-f*69,(j%2?-1:1)*(14+f*15),12*(1-f),5*(1-f),'#d0fff9cf')
 }
 rect(-46,-26,91,57,'#0a689686',0,0,17);
 rect(-39,-28,76,56,'#c57536',ink,3,14);
 for(let j=0;j<2;j++)rect(-51,-31+48*j,88,15,'#ed9845',ink,3,8);
 rect(-39,-22,82,44,c,ink,3,11);rect(11,-19,18,38,'#154865',ink,2,6);line([20,-14,26,-4],'#79ecf9',3);
 rect(-38,-19,46,38,'#fff2ca',ink,2,7);
 for(let j=0;j<2;j++)dot(39,-13+26*j,4,'#fffeb1',ink,2);
 wrap(-14,0,.52,15,.55);
 back();
 let pilot=state.players.find(p=>p.id===v.driver);
 tag((mine?'TY  •  ':'')+(pilot?pilot.name:'Autopilot'),v.x,v.y-54,16,c,ink);
 if(v.stuck>0)star(v.x,v.y,25,gold)
}
function archipelago(v){
 let pack=v.tickets.find(o=>o.port>=0);
 sea(-extraX,-extraY,1440+2*extraX,810+2*extraY,1);
 waterLight();
 if(touch)at(212,166,.735,0,.775);else at(20,132,.98,0,.96);
 for(let i=0;i<70;i++){
  let px=rand(450+i)*1390,py=rand(85+i)*604;
  if(i%6)oval(px,py,12,4,'#037c9938',0,0,sin(tm+i)*.3);
  else {at(px+35*sin(tm*.8+i),py,1,sin(tm*.8+i)*.3);poly([-10,0,-20,-8,-19,7],'#05608877',0);oval(1,0,14,6,'#05608877');back()}
 }
 for(let [x,y] of swirls){
  at(x,y,1,-tm*1.8);dot(0,0,67,'#1a8ca6aa');dot(0,0,41,'#145e9c88');
  for(let i=0;i<3;i++){ctx.rotate(tau/3);path('M-12 -6 C-65 -6 -37 69 40 47 Q-30 65 -52 28 Q-56 -17 -12 -6','#c1fff4',0)}back()
 }
 for(let [x,y] of rocks)rock(x,y,1);
 for(let i of state.boxes){let [x,y]=loot[i];crate(x,y+sin(tm*3+i)*3,.73,.11*sin(tm+i));spark(x-14,y-17,7)}
 for(let i=0;i<6;i++){
   port(i,...docks[i],pack?.loaded,pack?.port===i);
   if(nightLevel()===2)for(let k=-2;k<=2;k++)lamp(docks[i][0]+k*40,docks[i][1]+(i<3?-49:62),k+2)
 }
 if(state.castaway)drawCastaway(state.castaway);
 if(pack && pack.loaded){
  ctx.save();ctx.setLineDash([12,16]);ctx.lineDashOffset=-tm*42;line([v.x,v.y,...docks[pack.port]],ink,8);line([v.x,v.y,...docks[pack.port]],'#ffdd36',5);ctx.restore()
 }
 state.vans.forEach((b,k)=>miniVan(b,k,b===v));back();
 rect(16,750,1408,50,ink,0,0,22);
 let str=v.driver===self?(touch?'Steruj drążkiem   •   TURBO przyspiesza   •   KLAKSON łapie skrzynie i rozbitków':'WASD   steruj       SPACJA   turbo       F   klakson / rozbitek       E   wróć do kuchni'):'Podgląd mapy   •   Puść TAB, żeby wrócić na pokład';
 word(str,720,776,19,milk);
 if(v.driver===self){
   if(!touch){
     word(v.boost>0?'TURBO  '+Math.ceil(v.boost)+' s':'TURBO!',133,776,18,v.boost>0?white:mint);
     word(v.horn>0?'KLAKSON  '+Math.ceil(v.horn)+' s':'KLAKSON!',1308,776,18,v.horn>0?white:mint)
   }
   if(v.perk>=0)tag(perks[v.perk]+'   '+Math.ceil(v.perkTime)+' s',1040,168,17,ink,mint);
   if(state.castaway)tag('ROZBITEK NA MAPIE! +45 zł',430,168,17,gold,ink);
   else if(pack && !pack.loaded)tag('Zbieraj skrzynie!',422,168,17,ink,gold)
 }
}

function ticket(o,x,y,w){
 ticketBoxes.push({id:o.id,x,y,w,h:100,loaded:o.loaded});
 let col=o.port>=0?'#ffc844':o.vip?'#8bf7d1':'#feeec4',danger=o.left<8;
 let mineClaim=o.claim===self, claimer=o.claim>=0?state.players.find(p=>p.id===o.claim):null;
 let hovered=!o.loaded && hoverTicket===o.id;
 at(x,y);
 if(mineClaim)rect(-4,-4,w+8,108,mint,0,0,21);
 else if(hovered)rect(-3,-3,w+6,106,gold,0,0,20);
 rect(0,5,w,100,ink,ink,4,18);rect(0,0,w,100,col,ink,4,18);
 let title=o.port>=0?(o.loaded?'W TRASIE':'DOWÓZ'):o.vip?'VIP':'OKIENKO';
 word(title,14,19,15,ink,'left');word(o.price+' zł',w-13,19,17,ink,'right');
 let s=o.port>=0?ports[o.port]:customers[o.client];
 word(s,14,42,w<200?14:17,ink,'left');
 word(Math.ceil(o.left)+'s',w-14,42,15,danger?'#bd231a':'#76512a','right');
 if(o.loaded) {
   rect(9,57,w-18,30,ink,0,0,9);word('PACZKA W AUCIE',w/2,73,w<200?13:16,mint)
 }else{
   let icons=[()=>wrap(0,0,.42,1,0)];if(o.recipe&2)icons.push(()=>meat(0,0,.5));if(o.recipe&4)icons.push(()=>lettuce(0,0,.51));if(o.recipe&8)icons.push(()=>hot(0,0,.5));
   icons.forEach((f,i)=>{let n=w<200?.78:1;at((26+i*46)*n,70,n);if(i)word('+',-23,0,16,ink);f();back()})
 }
 if(claimer && !o.loaded){
   let cbg=mineClaim?mint:colors[claimer.id]||gold;
   let nm=(mineClaim?'★ TY':'★ '+claimer.name).slice(0,11);
   tag(nm,w/2,-3,12,cbg,ink,7);
 } else if(hovered) {
   tag('BIORĘ!',w/2,-4,13,gold,ink,8);
 }
 bar(10,91,w-20,7,o.left/o.max,danger?red:'#16ae84','#997440');back()
}
function badge(x,y,w,bg=ink){
 rect(x,y+3,w,102,'#091e32',ink,3,17);
 rect(x,y,w,102,bg,ink,3,17)
}
function timeFmt(t){let n=Math.ceil(max(0,t));return floor(n/60)+':'+String(n%60).padStart(2,'0')}
function hud(v){
 ticketBoxes=[];
 let cell=732/max(1,v.tickets.length);
 v.tickets.forEach((o,i)=>ticket(o,19+i*cell,17,cell-12));
 badge(754,17,189);
 word(state.mode===0?'ZMIANA '+state.day+' / 3':'WYŚCIG',848,42,16,gold);
 word(timeFmt(state.clock),848,77,32,state.clock<20?red:milk);
 bar(771,99,155,9,state.clock/(state.mode===0?105:180),mint);
 badge(956,17,218);
 coin(985,49,17);
 word(v.cash+' zł',1012,49,28,milk,'left');
 if(state.mode===0){
   word('Cel '+v.goal+' zł',974,82,17,gold,'left');
   bar(973,99,184,9,v.cash/max(1,v.goal),mint);
 }else{
   let other=state.vans[1-me().team];
   let diff=v.cash-other.cash;
   let delta=diff===0?'Remis':(diff>0?'+':'')+diff+' zł';
   word('Rywal '+other.cash+' zł',972,82,15,teamColors[1-me().team],'left');
   word(delta,1160,82,15,diff>=0?mint:'#ff8e7a','right');
   bar(973,99,184,9,(v.cash+20)/max(40,v.cash+other.cash+40),teamColors[me().team]);
 }
 badge(1186,17,164);word('KADŁUB',1268,42,16,milk);word(Math.ceil(v.hp)+'%',1268,75,27,v.hp<=35?red:mint);bar(1201,98,134,10,v.hp/100,v.hp<=35?red:mint);
 if(v.handicap)tag('BONUS 1v2 • Szybszy grill i napiwki!',1220,142,14,gold,ink,10);
 let missing=state.players.filter(p=>!p.online);
 if(missing.length){
   let m=missing[0];
   tag('⏳ '+m.name+' traci zasięg… ('+m.gone+' s)',720,142,15,'#ff7756',ink,14);
 }
 if(!touch && pingMs!==null){
   let col=pingMs<70?mint:pingMs<160?gold:'#ff7756';
   at(1356,102);
   rect(0,-13,70,26,'#10283fdd',ink,2,11);
   dot(12,0,4.5,col);
   word(pingMs+'ms',43,1,12,milk);
   back()
 }
}
function cabin(){
 shadow(0,0,159,55);
 rect(-142,-53,284,113,'#ca6e2b',ink,5,28);
 rect(-123,-80,246,84,gold,ink,5,34);
 rect(-98,-70,196,48,'#185978',ink,4,19);
 line([-66,-62,-85,-34],'#51a5ba',7);line([-47,-62,-66,-34],'#51a5ba',3);line([0,-66,0,-25],ink,5);
 rect(-130,-31,260,50,'#fff4c8',ink,5,18);
 for(let i of [-1,1]){
   rect(i*128-12,-55,24,30,'#a1cbcf',ink,3,8);
   rect(i*84-29,-7,58,18,orange,ink,3,7)
 }
}
function raft(v){
 shadow(5,37,537,247);
 for(let j=0;j<4;j++){
  let y=148-j*99;
  rect(-503,y-23,1006,105,'#964925',ink,5,42);
  rect(-493,y-17,986,76,'#ce7639',ink,4,35);
  for(let i of [-1,1]){
    oval(471*i,y+15,30,36,'#edad62',ink,4);oval(471*i,y+15,19,24,'#c57036','#864726',3);
    oval(471*i,y+15,10,12,0,'#864726',3);
    for(let k=0;k<3;k++)line([i*(428-k*9),y-13,i*(428-k*9),y+68],'#ffd47b',6)
  }
 }
 at(0,-201);cabin();back();
 rect(-467,-193,934,440,'#95502a',ink,5,30);
 for(let i=0;i<38;i++){
   let x=-447+i*24;
   line([x,206,x,238],'#713a26',2.4);dot(x+11,229,3,'#6b392a')
 }
 rect(-466,-211,932,435,'#9b5738',ink,5,28);
 for(let i=0;i<11;i++){
   let y=-206+i*38.3;
   rect(-461,y,922,38,[i%3===0?'#f7b964':'#ffc775','#ffc775','#f6ad58'][i%3],'#b16636',2,9);
   line([-447,y+4,446,y+4],'#ffda88',2);
   for(let j=0;j<3;j++){
      let x=-418+rand(i*3+j)*771;
      line([x,y+13,x+31,y+12,x+72,y+14],'#d78944',2);
      if(j===0)oval(x+11,y+25,13,3,0,'#d78944',2)
   }
   for(let x of [-445,-294+rand(i+298)*160,130+rand(i+813)*223,445]){
     if(abs(x)!==445)line([x,y+1,x,y+36],'#a86339',2);
     dot(x+6,y+16,3,'#985a31')
   }
 }
 rect(-466,-211,932,435,0,ink,5,28);
 for(let j of [-1,1]){
    at(j*465,-110,1,-j*.12);ring(0,0,36);back();
    at(j*451,133,1,j*.07);
    rect(-15,-18,30,57,'#9f5128',ink,3,7);oval(0,-14,16,10,'#ffc66f',ink,3);
    for(let i=0;i<3;i++)rect(-20,1+i*8,40,9,'#ffecac','#ad6d30',2,4);back()
 }
 ctx.save();ctx.globalAlpha=.35;
 for(let j of [-1,1]){
   for(let k=0;k<3;k++){
     let dx=j*(85+32*k);
     line([dx,4,dx-j*14,19,dx,34],'#fff4c3',9)
   }
 }
 word('KWA',0,17,35,'#994e24');ctx.restore()
}
function nextStationFor(p,v){
 if(!p || p.wet>0 || v.driver===p.id) return null;
 if(p.hand===16) return {idx:6,label:'WYDAJ!'};
 let open=v.tickets.filter(o=>!o.loaded);
 if(!open.length) return null;
 let target=open.find(o=>o.claim===self);
 if(!target && p.hand>0){
   target=open.find(o=>o.recipe===p.hand) || open.filter(o=>(p.hand&~o.recipe)===0 && o.claim<0).sort((a,b)=>a.left-b.left)[0];
 }
 if(!target){
   target=open.filter(o=>o.claim<0).sort((a,b)=>a.left-b.left)[0] || open[0];
 }
 if(!target) return null;
 if(p.hand===0) return {idx:0,label:'WEŹ PITĘ'};
 if(p.hand===target.recipe) return {idx:6,label:'WYDAJ!'};
 let extra=p.hand & ~target.recipe;
 if(extra&2) return {idx:1,label:'ZDEJMIJ'};
 if(extra&4) return {idx:3,label:'ZDEJMIJ'};
 if(extra&8) return {idx:4,label:'ZDEJMIJ'};
 let need=target.recipe & ~p.hand;
 if(need&2) return {idx:1,label:'MIĘSO'};
 if(need&4) return {idx:3,label:'WARZYWA'};
 if(need&8) return {idx:4,label:'OSTRY'};
 return {idx:6,label:'WYDAJ!'};
}
function guideArrow(guide){
 if(!guide)return;
 let [x,y]=stops[guide.idx];
 let bob=sin(tm*7)*6;
 at(x,y-86+bob);
 poly([-16,-14,16,-14,0,10],mint,ink,3.5);
 tag(guide.label,0,-29,13,ink,mint,8);
 back()
}
function station(i,v,near,hand,guided){
 let [x,y]=stops[i];at(x,y);
 let color=['#eca049','#d84c2a','#1685a7','#53ae4d','#fc6231','#58a0ae','#16a577','#8c68b4'][i];
 let selected=i===near,cd=i===1?v.grill:i===5?v.repair:0;
 if(guided && !selected)rect(-78,-72,156,114,'#35edbb38',mint,4,21);
 if(selected)rect(-80,-75,160,119,'#fff9ac',white,6,22);
 shadow(0,31,77,17);
 rect(-69,-42,138,80,color,ink,4,13);
 rect(-70,-57,140,68,i===1?'#596375':'#ffedd2',ink,4,13);
 if(i===0){
    for(let j=0;j<4;j++){
     let yy=-8-j*9;
     oval(-2,yy,43,19,'#efa64b',ink,2.5);
     oval(-3,yy-3,42,17,'#ffde8e');
     for(let k=0;k<7;k++)oval(-27+rand(81+k)*51,yy-14+rand(87+k)*20,4,2,'#cd7939')
    }
 }else if(i===1){
    for(let j=-5;j<=5;j++)line([j*11,-49,j*11,3],ink,5);
    meat(0,-25,1.32);
    for(let j=0;j<3;j++){at(-34+j*31,-54-6*sin(tm*5+j));path('M0 0 Q-8 -7 0 -12 Q7 -19 0 -25',0,'#fffce4b5',4);back()}
 }else if(i===2){
    wheel(0,-26,1.06,tm*.7);
 }else if(i===3){
    rect(-55,-46,110,46,'#478a41',ink,2,6);lettuce(-23,-26,.86);lettuce(21,-22,.94)
 }else if(i===4){
    for(let j=-1;j<2;j++)hot(j*33,-25+abs(j)*4,1.04,j*.15)
 }else if(i===5){
    rect(-50,-37,98,41,'#db562e',ink,3,7);rect(-20,-52,40,17,0,ink,5,4);
    line([-44,-19,43,-19],ink,3);rect(-8,-28,16,19,gold,ink,2,2);
    wrench(18,-30,1.08,.7)
 }else if(i===6){
    rect(-58,-48,116,50,'#88502e',ink,3,8);
    oval(0,-24,46,16,white,ink,2);oval(0,-26,31,9,'#dcf7dc');
    at(0,-40,1.2);line([0,-24,0,5,-11,-6,0,5,11,-6],ink,11);line([0,-24,0,5,-11,-6,0,5,11,-6],mint,6);back()
 }else{
    for(let j=-1;j<2;j++)wrap(j*23,-24,.96,16,j*.53);
    dot(0,-23,15,gold,ink,2);word('?',0,-22,21,ink)
 }
 if(cd>0)tag(Math.ceil(cd)+' s',0,-24,22);
 let txt=cd>0?labels[i]:i===2 && v.driver>=0?'ZAJĘTY':labels[i];
 tag(txt,0,25,16,selected?gold:ink,selected?ink:milk);
 if(selected){
   let active=touch?'AKCJA':'E';
   tag(active,62,-55,20,gold,ink,11)
 }
 back()
}
function hazard(h){
 let {x,y,time,type}=h;
 if(type===2){
  for(let i=0;i<4;i++){let px=x*(-380+i*200+tm*512%190);line([px,0,px+60*x,0,px+39*x,-16,px+60*x,0,px+39*x,16],'#e8ffffac',6)}
  return
 }
 at(x,y);
 if(type===0){
   oval(0,0,65,41,'#ad59307c');
   for(let i=0;i<6;i++)oval(32*cos(i),19*sin(i),37,25,'#fff4be');
   oval(-22,-18,18,6,white);oval(52,37,10,7,milk);dot(-48,37,6,milk)
 }else if(type===4){
    shadow(0,2,26,10);coin(0,-23+sin(tm*6)*7,25);spark(-20,-43,12)
 }else if(time>.68) {
    dot(0,0,91,'#ff23236b',red,4);
    dot(0,0,clamp((time-.68)*43,2,88),0,milk,3);word('!',0,4,55,white,'center',7,ink);
    if(type===3)gull(0,-98,1.2)
 }else if(type===1){
    at(0,0,1,0,sin(time/.68*3.14));
    path('M-34 0 Q-39 -163 39 -180 C90 -182 85 -92 42 -119 Q55 -139 34 -140 Q18 -118 39 5 Q6 27 -34 0Z','#a558cb',ink,5);
    for(let i=0;i<5;i++)dot(15,-14-i*26,9,'#ff9bbd',ink,2);back()
 }else gull(0,-32,1.8);
 back()
}

function character(p,v){
 let q=playerCache[p.id];
 if(!q||!p.online)return;
 let mine=p.id===self;
 at(q.x,q.y);
 if(p.wet>0){
   at(0,0,1,.1*sin(tm*5));ring(0,-9,32);
   tag(Math.ceil(p.wet)+' s',0,-46,17,gold,ink);back();back();return
 }
 shadow(0,3,44,13);
 if(mine){oval(0,2,43,14,'#24eeb888',ink,6);oval(0,2,43,14,0,mint,3)}
 if(p.inv>0)oval(0,-32,45,57,'#c7ffff42','#d2ffff',2.4);
 let face=p.fx<0?-1:1;
 at(0,0,1,p.stun>.13?.35*sin(tm*22):0);
 duck(0,-3,.82,p.hat,colors[p.id],q.gait,face,p.hand?1:0,sin(tm*2.7+p.id)<-.98);
 if(p.hand)wrap(-face*35,-51,.81,p.hand,-face*.4);
 back();
 if(p.stun>.15)for(let k=0;k<3;k++)star(26*sin(tm*9+k*2),-95+6*cos(tm*9+k*2),8,gold,ink,1.5);
 let str=p.say||((p.id===v.driver?'⚓ ':'')+p.name);
 let under=!p.say && p.y>-33 && p.y<62;
 let y=under?24:-117+(p.hat===1?10:0);
 tag(str,0,y,p.say?19:16,p.say?milk:mine?mint:ink,p.say||mine?ink:milk);
 if(mine&&!under)poly([-7,y+14,0,y+23,7,y+14],mint,ink,1.5);
 back()
}
function handInfo(p,near,v){
 let a=touch?'Akcja':'E';
 if(near===0)return a+'  •  '+(p.hand?'Weź nową pitę':'Weź pitę');
 if([1,3,4].includes(near)){
   let bit=near===1?2:near===3?4:8;
   if(!p.hand||p.hand===16)return 'Weź pitę z lewego blatu';
   return a+'  •  '+((p.hand&bit)?'Usuń':'Dodaj')+'  '+['','mięso','','warzywa','ostry sos'][near]
 }
 if(near===2)return v.driver>=0?'Ktoś już prowadzi':a+'  •  Przejmij ster';
 if(near===5)return a+'  •  Napraw kadłub (+28)';
 if(near===6)return a+'  •  Wydaj danie lub załaduj dowóz';
 if(near===7)return a+'  •  Podrób kebab. Ryzykujesz 22 zł!';
 if(p.hand===16)return 'Zanieś lub rzuć podróbkę w WYDAJ';
 if(!p.hand)return 'Kliknij kartę zamówienia, potem weź PITĘ';
 let match=v.tickets.find(o=>!o.loaded && o.recipe===p.hand);
 if(match)return 'Gotowe! Podejdź do WYDAJ albo rzuć PPM za +5 zł!';
 return 'Idź za strzałką po kolejny składnik'
}
function radar(v){
 at(21,309);
 rect(0,0,190,154,ink,ink,3,18);
 word('MAPA   [TAB]',95,20,16,milk);
 rect(7,38,176,90,'#1ea7b8',0,0,9);
 let order=v.tickets.find(o=>o.port>=0);
 for(let [i,[x,y]] of docks.entries())dot(11+x*.12,43+y*.128,order?.port===i?9:5,order?.port===i?gold:milk,ink,1.7);
 if(order?.loaded){let [x,y]=docks[order.port];line([11+v.x*.12,43+v.y*.128,11+x*.12,43+y*.128],gold,2)}
 if(state.castaway){
   let cx=11+state.castaway.x*.12, cy=43+state.castaway.y*.128;
   dot(cx,cy,7+2*sin(tm*8),'#ff527a',gold,2);
 }
 for(let b of state.vans)dot(11+b.x*.12,43+b.y*.128,7,b===v?mint:red,ink,2);
 let driver=state.players.find(p=>p.id===v.driver);
 word(state.castaway?'SOS • Rozbitek!':(driver?driver.name:'Autopilot'),95,140,14,state.castaway?gold:driver?gold:mint);back()
}
function board(v){
 let p=me();
 let d=clamp(tm-artTime,0,.06);artTime=tm;
 let dt=1-Math.exp(-22*d);
 for(let q of Object.values(playerCache)){
   let dx=(q.tx-q.x)*dt,dy=(q.ty-q.y)*dt;
   q.x+=dx;q.y+=dy;
   if(abs(dx)+abs(dy)>.3)q.gait+=Math.hypot(dx,dy)*.044;else q.gait*=.6
 }
 sea(-extraX,-extraY,1440+2*extraX,810+2*extraY);
 waterLight();
 for(let i=0;i<5;i++){
   let x=i%2?54:1384,y=((i*292+tm*75)%1550)-370;
   at(x,y,.76,i%2?-.25:.16);
   oval(0,0,157,72,'#b3fff2');oval(0,-3,140,60,'#fed278',ink,4);oval(-3,-8,128,53,'#ffecac');
   palm(i%2?-30:35,-2,1.15,i%2?.28:-.3);
   if(i%2)crate(44,23,1,.08);else rock(-63,16,.91);back()
 }
 for(let i=0;i<55;i++){
    let f=(rand(i+15)+tm*.57)%1;
    let x=720+(i%2?-1:1)*(463+f*72+rand(i+33)*28);
    oval(x,230+f*512,15*(1-f)+6,32*(1-f)+4,'#b0ffff97',0,0,.2*sin(i))
 }
 let near=-1,best=113;
 if(p.wet<=0)stops.forEach(([x,y],i)=>{let dist=Math.hypot(x-p.x,y-p.y);if(dist<best){best=dist;near=i}});
 let guide=nextStationFor(p,v);
 let tilt=v.hazards.find(h=>h.type===2);
 let shake=max(0,v.hit);
 at(720+sin(tm*73)*shake*16,458+4*sin(tm*2)+cos(tm*67)*shake*8,1,.006*sin(tm*1.6)+(tilt?.x||0)*.05);
 raft(v);
 if(nightLevel()>0){
   line([-442,-214,-270,-197,0,-203,270,-197,442,-214],ink,3);
   for(let i=-10;i<=10;i++)lamp(i*43,-197+6*sin(i*.64)-max(0,abs(i)-6)*3,i+10)
 }
 for(let h of v.hazards)hazard(h);
 let list=[];
 for(let k=0;k<8;k++)list.push({y:stops[k][1],f:()=>station(k,v,near,p.hand,guide?.idx===k)});
 for(let pl of state.players)if(pl.team===p.team)list.push({y:pl.y,f:()=>character(pl,v)});
 list.sort((a,b)=>a.y-b.y).forEach(i=>i.f());
 guideArrow(guide);
 for(let o of v.shots){
   shadow(o.x,o.y,23,9);
   wrap(o.x,o.y-(o.floor?9:49+29*sin(o.t*4)),.84,o.hand,o.floor?.6:tm*16)
 }
 for(let i=particles.length-1;i>=0;i--){
  let a=particles[i],t=tm-a.t;
  if(t>.62){particles.splice(i,1);continue}
  star(a.x+t*a.dx,a.y+a.dy*t+t*t*340,10*(1-t/.63),a.c,ink,1.3)
 }
 back();
 if(v.perk>=0)tag(perks[v.perk]+'   '+Math.ceil(v.perkTime)+' s',1015,206,18,ink,mint);
 if(!touch){
   radar(v);
   at(1227,308);
   rect(0,0,188,153,ink,ink,3,17);
   word('W ŁAPKACH',94,22,16,milk);
   if(!p.hand)word('Pusto',94,83,22,'#bbdada');
   else{
     wrap(94,74,1,p.hand);
     if(p.hand===16)word('Podróbka',94,132,17,gold);
     else{
       let items=[()=>wrap(0,0,.44,1,0)];if(p.hand&2)items.push(()=>meat(0,0,.54));if(p.hand&4)items.push(()=>lettuce(0,0,.55));if(p.hand&8)items.push(()=>hot(0,0,.56));
       items.forEach((f,i)=>{at(94+(i-(items.length-1)/2)*41,131);f();back()})
     }
   }
   back()
 }
 let hint=p.wet>0?'Ratownik już płynie!':handInfo(p,near,v);
 tag(hint,720,724,20,gold,ink,18);
 if(!touch){
   let keys='WASD ruch   E/LPM użyj   PPM rzuć   SPACJA podaj   SHIFT pchnij   R ster   TAB mapa   KLIK KARTY przydział   1–4 okrzyki';
   tag(keys,740,773,16,ink,milk,18)
 }
 if(p.cd>0)bar(635,689,170,10,1-p.cd/1.2,mint)
}
function drawPlay(){
 let v=van(),pilot=v.driver===self;
 art.style.cursor=hoverTicket>=0?'pointer':(!touch && !pilot && !peek && me()?.hand?'crosshair':'default');
 if(pilot || peek)archipelago(v);else board(v);
 hud(v);
 if(state.phase==='count'||state.paused){
   rect(-extraX,-extraY,1440+2*extraX,810+2*extraY,'#061b314a');
   word(state.paused?'PAUZA':String(max(1,Math.ceil(state.clock-.2))),720,409,state.paused?82:153,gold,'center',15,ink);
   tag(state.paused?'Gospodarz wstrzymał grę':state.mode===1?'Zaróbcie więcej niż rywale!':'Cel zmiany  •  '+v.goal+' zł w kasie',720,533,28)
 }
}

function nightLevel(){
 if(state.mode===0)return state.day-1;
 return state.elapsed>120?2:state.elapsed>60?1:0
}
function waterLight(){
 let l=nightLevel();
 if(!l)return;
 let layer=l===1?grad(0,850,'#ff815bcf','#ffce7a6a','#642a9f72'):grad(0,850,'#192059d9','#12205bbb','#300957c4');
 rect(-extraX,-extraY,1440+2*extraX,810+2*extraY,layer);
 for(let i=0;i<52;i++){
   let x=rand(i+377)*1440,y=rand(i+245)*810;
   if(l===1)oval(x,y,16+rand(173+i)*44,2.4,'#ffdea285');
   else spark(x,y,4+sin(tm*2+i)*3.3,'#b4feff')
 }
}
function lamp(x,y,i){
 let c=['#ff7152','#ffef59','#39e6c6','#ffe8d6','#ff72c2'][i%5];
 let light=ctx.createRadialGradient(x,y,3,x,y,27+3*sin(tm*3+i));
 light.addColorStop(0,c+'bb');light.addColorStop(1,c+'00');
 dot(x,y,32,light);dot(x,y,7,c,ink,1.7);dot(x-2,y-2,2,white)
}
