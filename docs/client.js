'use strict';
const $=id=>document.getElementById(id), art=$('art'),stage=$('stage'), gameCtx=art.getContext('2d',{alpha:false});
let factor=1,pix=1,extraX=0,extraY=0,phone=false,touch=matchMedia('(pointer:coarse)').matches;
let state=null,self=-1,socket=null,roomCode='',inviteUrl='',isHostMode=false,hatId=0,muted=false,AC=null,latest=0,peek=false,oldPhase='',uiSignature='',reconnecting=false;
let toastTimer,session='',connecting=false,stopped=false,keys=new Set(),stick=[0,0],motion='';
let pingAt=0,pingMs=null;
const names=['ZupaDnia','PanParagon','KaczkaTurbo','Kebabix','Sosik','Boczek','KaczkaNaGazie','KrólPity','Koper','KapitanKwak','Chrupson','KolegaSzefa'];
const hats=['Szef kuchni','Kurier','Pirat','Król sosu'];
const paceHints=['Łagodniejsze cele, więcej czasu na karty i spokojniejsze fale.','Zbalansowane cele, zamówienia VIP i pełen rejs dla 2–4 graczy.','Wyższe progi, szybkie karty, częstszy kraken i wyższe napiwki!'];
const get=(key,d)=>{try{return localStorage.getItem('kzb.'+key)??d}catch{return d}};
const put=(key,v)=>{try{localStorage.setItem('kzb.'+key,v)}catch{}};
const sample=a=>a[floor(Math.random()*a.length)];
let me=()=>state?.players.find(p=>p.id===self);
let van=()=>state?.vans[me()?.team||0];
let amHost=()=>state?.lead===self;
function styleCtx(c){c.lineCap='round';c.lineJoin='round'}
function tile(canvas,w,h,paintFn){
 canvas.width=w*2;canvas.height=h*2;
 let old=ctx;ctx=canvas.getContext('2d');styleCtx(ctx);ctx.scale(2,2);
 paintFn();ctx=old
}
function showToast(str,kind='',ms=2200){
 if(!str)return;
 clearTimeout(toastTimer);let b=$('toast');b.textContent=str;b.hidden=false;b.className=kind;
 toastTimer=setTimeout(()=>b.hidden=true,ms)
}
function resize(){
 let W=innerWidth,H=innerHeight;phone=W<H*1.03 && (!state && $('overlay').hidden);
 $('rotate').hidden=!(W<H*.93&&!phone);
 let f=phone?min(W/594,H/1015):min(W/1440,H/810);
 factor=f;pix=min(devicePixelRatio||1,2,2480/W);
 extraX=(W/f-1440)/2;extraY=(H/f-810)/2;
 art.width=Math.round(W*pix);art.height=Math.round(H*pix);
 let top=(H-810*f)/2,left=(W-1440*f)/2;
 if(phone){left=(W-660*f)/2;top=(H-810*f)/2}
 stage.style.transform='translate('+left+'px,'+top+'px) scale('+f+')';
 $('head').style.right=phone?'835px':'48px';$('head').style.left=phone?'50px':'48px';
 $('head').style.top=phone?'-82px':'24px';$('head').style.whiteSpace='nowrap';
 $('home').style.top=phone?'430px':'314px';
 $('home').style.left=phone?'86px':'96px'
}
function stagePoint(e){
 return [e.clientX/factor-extraX, e.clientY/factor-extraY]
}
function selectHat(i){
 hatId=i;$('hatname').textContent=hats[i];
 [...$('avatars').children].forEach((el,j)=>{el.classList.toggle('selected',j===i);el.setAttribute('aria-pressed',j===i)})
}
for(let i=0;i<4;i++){
 let el=document.createElement('button');el.type='button';el.setAttribute('aria-label',hats[i]);let cv=document.createElement('canvas');
 el.append(cv);$('avatars').append(el);
 tile(cv,80,72,()=>duck(40,70,.48,i,colors[i],0,i%2?-1:1,0));
 el.onclick=()=>selectHat(i)
}
selectHat(clamp(+get('hat',0)||0,0,3));
$('nick').value=get('nick',sample(names));
$('dice').onclick=()=>{let options=names.filter(s=>s!==$('nick').value);$('nick').value=sample(options)};

let hashCode=KzbNet.normalizeCode(location.hash.slice(1));
function refreshHomeMode(){
 let hasInvite=KzbNet.validCode(hashCode);
 $('inviteBanner').hidden=!hasInvite;
 $('joinCodeRow').hidden=hasInvite;
 if(hasInvite){
   $('inviteCodeBadge').textContent='#'+hashCode;
   $('join').innerHTML='Dołącz do pokoju <span>➜</span>';
 }else{
   $('join').innerHTML='Załóż pokój online <span>➜</span>';
 }
}
refreshHomeMode();
$('clearInvite').onclick=()=>{
 hashCode='';
 try{history.replaceState(null,'',location.pathname+location.search)}catch{location.hash=''}
 refreshHomeMode();
};
window.addEventListener('hashchange',()=>{
 if(state||connecting)return;
 hashCode=KzbNet.normalizeCode(location.hash.slice(1));
 refreshHomeMode();
});

function initFX(){
 if(muted)return;
 try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch{}
}
function fx(kind){
 if(!AC||muted)return;
 const defs={quack:[380,140,.18,'sawtooth'],cash:[790,1600,.19,'sine'],box:[490,1040,.14,'sine'],bad:[145,58,.28,'square'],splat:[180,45,.13,'sawtooth'],splash:[260,46,.3,'triangle'],take:[315,720,.09,'sine'],boost:[90,370,.28,'triangle'],toss:[500,88,.12,'sine'],go:[228,890,.23,'triangle'],fix:[900,340,.1,'triangle'],load:[352,680,.15,'sine'],tap:[390,560,.07,'sine']};
 const a=defs[kind];if(!a)return;
 for(let j=0;j<(kind==='quack'?2:1);j++){
 let o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+.19*j;
 o.type=a[3];o.frequency.setValueAtTime(a[0]+j*70,t);o.frequency.exponentialRampToValueAtTime(a[1],t+a[2]);g.gain.setValueAtTime(.0001,t);
 g.gain.linearRampToValueAtTime(a[3]==='sine'?.1:.042,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+a[2]);
 o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+a[2]+.01)
 }
}
function setMute(val){
 muted=val;put('muted',val?'1':'0');
 $('waves').setAttribute('d',val?'M19 9L26 19M26 9L19 19':'M19 9Q24 14 19 19M23 5Q30 14 23 23')
}
setMute(get('muted','0')==='1');$('sound').onclick=()=>{setMute(!muted);initFX()};
document.addEventListener('pointerdown',e=>{initFX();if(e.target.closest('button'))fx('tap')});
function paintScreen(now){
 tm=now/1000;ctx=gameCtx;ctx.setTransform(factor*pix,0,0,factor*pix,extraX*factor*pix,extraY*factor*pix);
 styleCtx(ctx);
 if(!state||!['play','count'].includes(state.phase)){
   if(phone){at(-210,60);landingScene(0,max(0,extraY+100));back()}
   else landingScene(max(0,extraX),max(0,extraY));
   if(!state) {
    if(phone){logo(720,100,.87)}
    else logo(332,190,.96);
   }else if(state.phase!=='lobby')rect(-extraX,-extraY,1440+2*extraX,810+2*extraY,'#09253a78')
 }else drawPlay();
 requestAnimationFrame(paintScreen)
}
window.addEventListener('resize',resize);
resize();requestAnimationFrame(paintScreen);

function send(s){if(socket?.readyState===1)socket.send(s)}
function sendPing(){if(socket?.readyState===1){pingAt=performance.now();socket.send('ping')}}
function remembered(code){
 try{return sessionStorage.getItem('kzb.p2p.'+code)||''}catch{return session}
}
function remember(code,v){
 session=v;
 try{sessionStorage.setItem('kzb.p2p.'+code,v)}catch{}
}
function setHomeBusy(busy){
 $('join').disabled=busy;
 $('joinByCode').disabled=busy;
 $('roomInput').disabled=busy;
}
function disconnect(reason){
 stage.classList.remove('inplay');art.style.cursor='default';
 stopped=true;connecting=false;state=null;self=-1;oldPhase='';uiSignature='';latest=0;pingMs=null;hoverTicket=-1;
 roomCode='';inviteUrl='';isHostMode=false;
 if(socket){let s=socket;socket=null;try{s.close()}catch{}}
 setHomeBusy(false);
 $('note').textContent=reason||'Multiplayer 2–4 graczy   •   Online w przeglądarce (P2P)';
 $('note').style.color=reason?'#9d3622':'';
 for(let i of ['controls','lobby','result','overlay','toast'])$(i).hidden=true;
 $('home').hidden=$('head').hidden=false;
 refreshHomeMode();
 resize()
}
function connectSession(hostMode, targetCode, retry=false){
 if(connecting)return;
 stopped=false;connecting=true;isHostMode=hostMode;setHomeBusy(true);
 let name=$('nick').value.trim().replaceAll('|','')||sample(names);
 $('nick').value=name;put('nick',name);put('hat',hatId);
 $('note').style.color='';
 $('note').textContent=retry?'Łączenie ponownie…':hostMode?'Zakładam pokój online…':'Łączę z pokojem #'+targetCode+'…';
 let ws;
 try{
   ws=hostMode?KzbNet.createHost(targetCode):KzbNet.createGuest(targetCode);
 }catch{
   disconnect('Nie udało się uruchomić połączenia P2P.');return
 }
 socket=ws;
 ws.onstatus=txt=>{if(socket===ws && !state)$('note').textContent=txt};
 ws.onopen=()=>{
   if(socket!==ws)return;
   let code=ws.roomCode||targetCode;
   send(['join',code,name,hatId,remembered(code)].join('|'));
   sendPing()
 };
 ws.onmessage=e=>{
   if(socket!==ws)return;
   let d=JSON.parse(e.data);
   if(d.err){disconnect(d.err);return}
   if(d.pong){if(pingAt)pingMs=Math.min(999,Math.round(performance.now()-pingAt));return}
   if(d.self!==undefined){
     self=d.self;
     roomCode=d.roomCode||ws.roomCode||targetCode;
     inviteUrl=(d.invites&&d.invites[0])||KzbNet.inviteUrlFor(roomCode);
     remember(roomCode,d.reconnect);
     if(hostMode){
       hashCode=roomCode;
       try{history.replaceState(null,'',location.pathname+location.search+'#'+roomCode)}catch{}
     }
     connecting=false;
     if(retry)showToast('Znowu na pokładzie!','good');
     reconnecting=false;return
   }
   if(d.phase){
      if(!d.players.some(p=>p.id===self)){disconnect('Rozłączono z pokojem.');return}
      state=d;updateSprites(d);
      if(!latest)latest=max(0,(d.news.at(-1)?.id||0)-1);
      for(let ev of d.news){
       if(ev.id<=latest)continue;
       latest=ev.id;
       if(ev.team!==-1 && ev.team!==me().team)continue;
       fx(ev.kind);
       let show=ev.text && (d.phase==='play'||(ev.kind==='bad'&&(d.phase==='lobby'||d.phase==='end')));
       if(show)showToast(ev.text,ev.kind==='bad'?'bad':['cash','box','fix'].includes(ev.kind)?'good':'',ev.kind==='bad'?2500:1850);
       if(ev.who>=0 && ['cash','splash','take','splat','fix'].includes(ev.kind))burst(ev.who,ev.kind==='splash'?'#d7ffff':gold)
      }
      screenUpdate()
   }
 };
 ws.onclose=()=>{
   if(stopped||socket!==ws)return;
   connecting=false;
   if(hostMode){disconnect('Pokój został zamknięty.');return}
   if(!state){disconnect('Nie udało się połączyć z pokojem #'+(targetCode||roomCode)+'.');return}
   if(!reconnecting)reconnecting=Date.now();
   if(Date.now()-reconnecting>23000){disconnect('Połączenie przerwane. Sprawdź, czy gospodarz ma otwartą kartę.');return}
   showToast('Łączę ponownie…','bad',3000);
   let retryCode=roomCode||targetCode;
   setTimeout(()=>{if(!stopped && socket===ws)connectSession(false,retryCode,true)},1400)
 }
}

$('form').onsubmit=e=>{
 e.preventDefault();initFX();
 if(KzbNet.validCode(hashCode)) connectSession(false,hashCode,false);
 else connectSession(true,'',false);
};
$('joinByCode').onclick=()=>{
 initFX();
 let code=KzbNet.normalizeCode($('roomInput').value);
 if(!KzbNet.validCode(code)){
   $('note').textContent='Wpisz kod pokoju od kapitana (6 znaków).';
   $('note').style.color='#9d3622';
   $('roomInput').focus();
   return
 }
 hashCode=code;
 try{history.replaceState(null,'',location.pathname+location.search+'#'+code)}catch{}
 connectSession(false,code,false);
};
$('roomInput').addEventListener('keydown',e=>{
 if(e.key==='Enter'){e.preventDefault();$('joinByCode').click()}
});

setInterval(sendPing,5000);
window.addEventListener('beforeunload',e=>{
 if(isHostMode && state && state.players.length>1){
   e.preventDefault();e.returnValue='';
 }
});
function leave(){
 let code=roomCode;
 send('leave');
 if(code)remember(code,'');
 hashCode='';
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 disconnect();keys.clear()
}
$('leave').onclick=leave;
function screenUpdate(){
 let p=state.phase,v=van(),changed=p!==oldPhase;
 if(changed){
   if(p!=='play') {$('toast').hidden=true;art.style.cursor='default';hoverTicket=-1}
   stage.classList.toggle('inplay',p==='play');
   $('home').hidden=true;$('head').hidden=p!=='lobby';
   $('controls').hidden=!['play','count'].includes(p);
   $('pads').hidden=!touch;
   $('lobby').hidden=p!=='lobby';
   $('result').hidden=!['vote','end'].includes(p);
   if(p!=='play'&&p!=='count'){$('overlay').hidden=true;peek=false}
   if(p==='count'){$('toast').hidden=true;resetInput()}
   if(p==='lobby')initLinks();
   oldPhase=p;uiSignature='';resize()
 }
 if(p==='lobby'){
   let sig=JSON.stringify([self,state.mode,state.pace,state.lead,roomCode,state.players.map(a=>[a.id,a.online,a.team,a.hat,a.name])]);
   if(sig!==uiSignature){uiSignature=sig;lobby()}
 }else if(p==='end'||p==='vote'){
   let sig=JSON.stringify([self,state.lead,state.forfeitWinner,state.players.map(a=>[a.id,a.online,a.vote,a.team])]);
   if(sig!==uiSignature){uiSignature=sig;summary()}
   if($('until'))$('until').textContent=Math.ceil(state.clock)+' s'
 }else if(touch){
    let drive=v.driver===self;
    $('use').textContent=drive?'WYJDŹ':'AKCJA';
    $('toss').textContent=drive?'TURBO':me().hand?'RZUT':'PCHAJ';
    $('dash').textContent=drive?'KLAKSON':'PĘD';
    $('dash').style.fontSize=drive?'15px':'19px';
    $('dash').dataset.key=drive?'honk':'dash';
    $('pilot').hidden=drive;
    $('toss').hidden=false;
 }
}
function initLinks(){
 $('roomBadge').textContent='Kod: '+(roomCode||'------');
 $('inviteBox').hidden=!roomCode;
}
$('copy').onclick=async()=>{
 let url=inviteUrl||KzbNet.inviteUrlFor(roomCode);
 if(!url)return;
 try{await navigator.clipboard.writeText(url);showToast('Link zaproszenia skopiowany! Wyślij go znajomym.','good')}
 catch{
   showSheet('<h1>Zaproszenie do pokoju #'+roomCode+'</h1><p>Wyślij znajomym ten link — zagrają od razu w przeglądarce:</p><input readonly id="link"><div class="row"><button id="close" class="primary">Gotowe</button></div>');
   $('link').value=url;$('link').focus();$('link').select()
 }
};
function canStartReason(){
 let online=state.players.filter(a=>a.online);
 if(online.length<2)return 'Zaproś kolegę linkiem lub kodem #'+(roomCode||'------')+' (min. 2 graczy).';
 if(state.mode===1&&(!online.some(a=>a.team===0)||!online.some(a=>a.team===1)))return 'Każda drużyna potrzebuje gracza.';
 return ''
}
function lobby(){
 let crew=state.players,online=crew.filter(a=>a.online),m=state.mode,lead=amHost();
 $('amount').textContent=online.length+'/4';
 $('seats').replaceChildren();
 for(let i=0;i<4;i++){
   let p=crew.find(a=>a.id===i),div=document.createElement('div');div.className='seat';
   if(!p)div.innerHTML='<i>+</i><small>Wolny fotel</small>';
   else{
     div.classList.add('full');if(!p.online)div.classList.add('offline');
     div.style.background=(m===1?teamColors[p.team]:colors[i])+'69';
     div.innerHTML='<canvas></canvas><strong></strong><small></small><div class="seatActions"></div>';
     div.querySelector('strong').textContent=p.name+(p.id===self?' • Ty':'');
     div.querySelector('small').textContent=p.online?(p.id===state.lead?'Kapitan':'Załoga'):'Wraca na pokład…';
     tile(div.querySelector('canvas'),86,76,()=>duck(43,72,.53,p.hat,colors[i],0,i%2?-1:1,1));
     let actionsEl=div.querySelector('.seatActions');
     if(p.id===self){
       let hbtn=document.createElement('button');hbtn.type='button';
       hbtn.textContent='Czapka ↻';hbtn.style.background='#fff5cf';
       hbtn.onclick=()=>send('hat'+((p.hat+1)%4));
       actionsEl.append(hbtn);
     }
     if(m===1){
       let btn=document.createElement('button');btn.type='button';btn.disabled=!(lead||p.id===self);
       btn.textContent=['Czerwoni','Niebiescy'][p.team]+(btn.disabled?'':' ⇄');
       btn.style.background=teamColors[p.team];btn.onclick=()=>send('swap'+p.id);
       actionsEl.append(btn)
     }
   }
   $('seats').append(div)
 }
 let teamNote=m===1 && online.length===3 && (online.filter(a=>a.team===0).length===1||online.filter(a=>a.team===1).length===1)?' Skład 2 na 1: samotna kaczka dostaje bonus!':'';
 $('role').textContent=(m===1?'Kliknij nazwę drużyny, aby zamienić strony.':lead?'Jako kapitan wybierasz tryb i tempo (zostaw kartę otwartą).':'Kapitan wybiera tryb, tempo i rozpoczyna grę.')+teamNote;
 [...$('modes').children].forEach((el,i)=>{
   let parked=i===2;
   el.classList.toggle('selected',!parked && m===i);
   el.disabled=parked || !lead;
   el.onclick=parked?null:()=>send('mode'+i);
   tile(el.querySelector('canvas'),68,68,()=>{
     if(i===0){wheel(30,32,.68,.28);wrap(49,45,.62,15,.36)}
     else if(i===1){flag(11,60,red);flag(34,67,'#1bc1e6');coin(44,43,16)}
     else{star(34,34,30,gold,ink,3);hot(36,33,.92,.44)}
   })
 });
 [...$('paces').children].forEach((el,i)=>{
   el.classList.toggle('selected',state.pace===i);
   el.disabled=!lead;
   el.onclick=()=>send('pace'+i);
 });
 $('paceDesc').textContent=paceHints[state.pace]||paceHints[1];
 let why=canStartReason();
 $('why').textContent=why||(lead?'Załoga gotowa do rejsu!':'Czekamy na start kapitana…');
 $('start').disabled=!!why||!lead
}
$('start').onclick=()=>send('start');
function computeAwards(crew){
 let awards=[];
 const pick=(title,fn)=>{let top=[...crew].sort((a,b)=>fn(b)-fn(a))[0];if(top&&fn(top)>0)awards.push(title+': '+top.name+' ('+fn(top)+')')};
 pick('👑 Król Grilla',p=>p.sold);
 pick('📦 Kurier Roku',p=>p.jobs);
 pick('🛟 Bohater Morza',p=>p.rescues);
 pick('🧾 Mistrz Przekrętu',p=>p.bluff);
 pick('🔧 Złota Rączka',p=>p.fix);
 pick('🏊 Pływak Roku',p=>p.fell);
 return awards.slice(0,4)
}
function summary(){
 let m=state.mode,v=van(),crew=state.players,r=$('result');
 if(state.phase==='vote'){
    let opts=[['Magnes','Skrzynie trafiają do auta z większej odległości.',v.magnet],['Pancerz','O połowę mniej uszkodzeń kadłuba.',v.armor],['Wrotki','Biegasz szybciej, a mięso piecze się w 1,1 s.',v.skates]];
    r.innerHTML='<h1>Zmiana '+state.day+' zaliczona!</h1><p>W kasie '+v.cash+' zł. Zagłosujcie na ulepszenie do końca rejsu.</p><div class="row" id="votes"></div><p>Następna zmiana za <b id="until"></b></p>';
    opts.forEach(([a,b,done],i)=>{
     let btn=document.createElement('button');btn.className='mode'+(me().vote===i?' selected':'');btn.disabled=done;
     btn.innerHTML='<strong>'+a+'</strong><p>'+b+'</p><small>'+(done?'Na pokładzie':'Głosy: '+crew.filter(p=>p.vote===i).length)+'</small>';
     btn.onclick=()=>send('vote'+i);$('votes').append(btn)
    });return
 }
 let title=state.success?'Królowie kebaba!':v.hp<=0?'Jedziemy na dno!':'Kasa się nie zgadza!';
 let desc='Utarg '+v.cash+' zł   •   Okienko '+v.orders+'   •   Dowozy '+v.delivered+'   •   Rozbitkowie '+v.rescues+'   •   Napiwki '+v.tips+' zł';
 let starsHtml='';
 if(m===0){
   let pills=[];
   let stars=0;
   if(state.success){stars++;pills.push(['Rejs ukończony',true])}
   if(v.cash>=v.goal+80){stars++;pills.push(['Nadwyżka gotówki',true])}
   if(v.delivered>=3){stars++;pills.push(['Dowozy ('+v.delivered+')',true])} else pills.push(['Dowozy ('+v.delivered+'/3)',false]);
   if(v.rescues>=1){stars++;pills.push(['Rozbitkowie ('+v.rescues+')',true])} else pills.push(['Rozbitkowie (0/1)',false]);
   if(v.hp>=70){stars++;pills.push(['Zadbany kadłub',true])}
   starsHtml='<div class="starsRow"><span class="stars">'+'★'.repeat(stars)+'<span class="dim">'+'☆'.repeat(5-stars)+'</span></span>'+pills.map(([t,ok])=>'<span class="pill'+(ok?' good':'')+'">'+(ok?'✓ ':'')+t+'</span>').join('')+'</div>';
 }
 if(m===1){
   let a=state.vans[0].cash,b=state.vans[1].cash;
   if(state.forfeitWinner>=0){
     title=(state.forfeitWinner===0?'Wygrywają Czerwoni!':'Wygrywają Niebiescy!')+' (Walkower)';
     desc='Rywale opuścili wyścig. Wynik: Czerwoni '+a+' zł   •   Niebiescy '+b+' zł';
   }else{
     title=a===b?'Remis!':a>b?'Wygrywają Czerwoni!':'Wygrywają Niebiescy!';
     desc='Czerwoni '+a+' zł (dowozy '+state.vans[0].delivered+', rozbitkowie '+state.vans[0].rescues+')   •   Niebiescy '+b+' zł (dowozy '+state.vans[1].delivered+', rozbitkowie '+state.vans[1].rescues+')';
   }
 }
 let awards=computeAwards(crew);
 let awardsHtml=awards.length?'<div class="awardsRow">'+awards.map(()=>'<span class="pill award"></span>').join('')+'</div>':'';
 let heads=['Kaczka','Okienko','Paczki','Rozbitkowie','Naprawy','Przekręty','Kąpiele'];
 r.innerHTML='<h1 id="summaryTitle"></h1><p id="summaryDesc"></p>'+starsHtml+awardsHtml+'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody></tbody></table><div class="row" id="again"></div>';
 $('summaryTitle').textContent=title;
 $('summaryDesc').textContent=desc;
 if(awards.length)[...r.querySelectorAll('.pill.award')].forEach((el,i)=>el.textContent=awards[i]);
 for(let p of crew){
    let tr=document.createElement('tr');
    for(let n of [p.name+(p.online?'':' (offline)'),p.sold,p.jobs,p.rescues,p.fix,p.bluff,p.fell]){
     let td=document.createElement('td');td.textContent=n;if(m===1)td.style.background=teamColors[p.team]+'77';tr.append(td)
    }r.querySelector('tbody').append(tr)
 }
 let why=canStartReason();
 if(amHost()){
   $('again').innerHTML='<button id="toLobby">Do pokoju</button>'+(why?'<span class="note" id="endWhy"></span>':'')+'<button class="primary" id="restart">Jeszcze raz!</button>';
   if($('endWhy'))$('endWhy').textContent=why;
   $('restart').disabled=!!why;
   $('restart').onclick=()=>send('start');
   $('toLobby').onclick=()=>send('home')
 }else{
   $('again').innerHTML='<button id="exitNow">Wyjdź</button><p>Czekamy na kapitana…</p>';
   $('exitNow').onclick=leave
 }
}

function showSheet(html){
 resetInput();$('overlay').hidden=false;$('sheet').innerHTML=html;
 if($('close'))$('close').onclick=closeSheet;
 if(phone)resize()
}
function closeSheet(){$('overlay').hidden=true;resize()}
function guide(){
 let running=state&&['play','count'].includes(state.phase);
 showSheet('<h1>Instrukcja pokładowa (Multiplayer Online)</h1>'+
 '<ol><li><b>Podzielcie zamówienia!</b> Kliknij kartę u góry, żeby oznaczyć, że ją robisz — strzałka poprowadzi Cię do kolejnego składnika. Weź pitę, dobierz składniki i wydaj przy WYDAJ (<kbd>E</kbd>).</li>'+
 '<li><b>Dowóz i rozbitkowie.</b> Żółta karta to dowóz do portu. Oddaj ją przy WYDAJ, a kierowca (<kbd>R</kbd>) lub autopilot ruszy w trasę. Na mapie (<kbd>TAB</kbd>) wypatruj <b>rozbitka</b> (+45 zł i naprawa!).</li>'+
 '<li><b>Za kierownicą.</b> Steruj <kbd>WASD</kbd>/strzałkami, <kbd>Spacja</kbd> włącza turbo, <kbd>F</kbd> klakson (łapie skrzynie i rozbitków, a w Wyścigu dostaw oblewa rywali sosem!). Taran na turbo podbiera kasę.</li>'+
 '<li><b>Rzuty i współpraca.</b> <kbd>PPM</kbd> rzuca w stronę kursora, <kbd>Spacja</kbd> podaje z asystą, <kbd>Shift</kbd> popycha. Gotowy kebab rzucony prosto w WYDAJ daje premię <b>+5 zł „Rzut za 3!”</b>.</li>'+
 '<li><b>Gra online P2P.</b> Gospodarz zakłada pokój i wysyła link/kod znajomym. Przeglądarka gospodarza prowadzi rozgrywkę — zostaw tę kartę otwartą na czas meczu.</li></ol>'+
 '<div class="row"><button id="close" class="primary">Jasne!</button></div>');
 if(running)$('close').onclick=menu
}
function menu(){
 showSheet('<h1>Pokładowe menu</h1><p>'+(state.paused?'Gra wstrzymana.':'Rozgrywka trwa w tle.')+'</p>'+
 '<div class="row"><button id="tip">Jak grać</button><button id="sfx">'+(muted?'Włącz dźwięk':'Wycisz')+'</button><button id="touch">'+(touch?'Klawiatura':'Dotyk')+'</button></div>'+
 '<div class="row">'+(amHost()?'<button id="goHome">Zakończ rundę</button>'+(state.phase==='play'?'<button id="pause">'+(state.paused?'Wznów grę':'Pauza dla wszystkich')+'</button>':''):'<button id="quit">Wyjdź z gry</button>')+
 '<button id="close" class="primary">Wróć</button></div>');
 $('tip').onclick=guide;$('sfx').onclick=()=>{setMute(!muted);menu()};
 $('touch').onclick=()=>{touch=!touch;$('pads').hidden=!touch;closeSheet()};
 if($('pause'))$('pause').onclick=()=>{send('pause');closeSheet()};
 if($('goHome'))$('goHome').onclick=()=>{showSheet('<h1>Przerwać rundę wszystkim?</h1><div class="row"><button id="close">Graj dalej</button><button id="yes">Wróć do pokoju</button></div>');$('yes').onclick=()=>send('home')};
 if($('quit'))$('quit').onclick=leave
}
async function fullscreen(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
 }catch{showToast('Pełny ekran jest niedostępny w tym oknie.')}
}
$('fullscreen').onclick=fullscreen;
$('menu').onclick=menu;$('help').onclick=guide;
let activeJoy=null;
function resetInput(){
 keys.clear();stick=[0,0];activeJoy=null;motion='';peek=false;
 $('joy').firstElementChild.style.transform='';send('i|0|0')
}
function input(force=false){
 if(!state||!['play','count'].includes(state.phase)||!$('overlay').hidden)return;
 let held=(a,b)=>keys.has(a)||keys.has(b)?1:0;
 let x=stick[0]+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
 let y=stick[1]+held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
 let msg='i|'+Math.round(x*100)+'|'+Math.round(y*100);
 if(force||msg!==motion){motion=msg;send(msg)}
}
const actions={KeyE:'act',KeyR:'drive',Space:'throw',ShiftLeft:'dash',ShiftRight:'dash',KeyF:'honk',Digit1:'say0',Digit2:'say1',Digit3:'say2',Digit4:'say3'};
window.addEventListener('keydown',e=>{
 if(e.code==='F11' && document.fullscreenEnabled){e.preventDefault();if(!e.repeat)fullscreen();return}
 if(e.code==='Escape'){
  if(e.repeat)return;
  if(!$('overlay').hidden)closeSheet();else if(state?.phase==='play')menu();
  return
 }
 if(!['play','count'].includes(state?.phase)||!$('overlay').hidden||e.ctrlKey||e.altKey||e.metaKey)return;
 if(actions[e.code]||e.code==='Tab'||['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyS','KeyW','KeyD'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 keys.add(e.code);input();
 if(e.code==='Tab')peek=true;
 if(actions[e.code])send(actions[e.code])
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab')peek=false;input()});
window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{resetInput();if(!document.hidden)sendPing()});
setInterval(()=>input(true),380);
function setStick(e){
 if(activeJoy!==e.pointerId)return;
 let b=$('joy').getBoundingClientRect();
 let x=(e.clientX-b.x-b.width*.5)/factor,y=(e.clientY-b.y-b.height*.5)/factor;
 let n=max(1,Math.hypot(x,y)/60);
 stick=Math.hypot(x,y)<9?[0,0]:[x/n/60,y/n/60];
 $('joy').firstElementChild.style.transform='translate('+x/n+'px,'+y/n+'px)';input()
}
$('joy').onpointerdown=e=>{activeJoy=e.pointerId;$('joy').setPointerCapture(e.pointerId);setStick(e)};
$('joy').onpointermove=setStick;
$('joy').onlostpointercapture=()=>{activeJoy=null;stick=[0,0];$('joy').firstElementChild.style.transform='';input()};
for(let b of document.querySelectorAll('.pad')){
 b.onpointerdown=e=>{e.preventDefault();initFX();send(b.dataset.key)}
}
document.addEventListener('contextmenu',e=>{if(state?.phase==='play')e.preventDefault()});

function hitTicket(e){
 let [sx,sy]=stagePoint(e);
 for(let b of ticketBoxes){
   if(!b.loaded && sx>=b.x && sx<=b.x+b.w && sy>=b.y && sy<=b.y+b.h) return b;
 }
 return null
}
art.addEventListener('pointermove',e=>{
 if(!state||state.phase!=='play'||!$('overlay').hidden||state.paused){hoverTicket=-1;return}
 let hit=hitTicket(e);
 hoverTicket=hit?hit.id:-1;
});
art.addEventListener('pointerdown',e=>{
 if(!state||state.phase!=='play'||!$('overlay').hidden||state.paused)return;
 if(e.button===0){
   let hit=hitTicket(e);
   if(hit){send('claim|'+hit.id);fx('tap');return}
 }
 if(e.pointerType!=='mouse'||peek)return;
 let v=van(),p=me();if(!p || p.wet>0)return;
 if(v.driver===self){send(e.button===0?'throw':'honk');return}
 if(e.button===1){send('dash');return}
 if(e.button===0){send('act');return}
 let t=v.hazards.find(h=>h.type===2);
 let a=.006*sin(tm*1.6)+(t?.x||0)*.05;
 let x=(e.clientX-innerWidth*.5)/factor, y=(e.clientY-innerHeight*.5)/factor-53-4*sin(tm*2);
 let dx=x*cos(a)+y*sin(a)-p.x,dy=-x*sin(a)+y*cos(a)-p.y+45;
 let norm=max(1,Math.hypot(dx,dy));
 send('aim|'+Math.round(1000*dx/norm)+'|'+Math.round(1000*dy/norm))
});
