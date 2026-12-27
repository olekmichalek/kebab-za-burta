// Wszystkie ilustracje są rysowane lokalnie na Canvas.
const ink='#10283f', blue='#105070', milk='#fff7da', gold='#ffbd25', orange='#ff722a',mint='#35edbb', red='#fc5346',white='#fffefa';
const colors=['#ff7040','#2ad9bb','#b28afe','#ff7bb1'];
const teamColors=['#ff6446','#34dafa'];
const tau=Math.PI*2, sin=Math.sin,cos=Math.cos,abs=Math.abs,min=Math.min,max=Math.max, floor=Math.floor;
function clamp(v,a,b){return max(a,min(b,v))}
function mix(a,b,x){return a+(b-a)*x}
function rand(i){let z=sin(i*771.3+73.6)*11481.67;return z-floor(z)}
let ctx,tm=0;
function at(x,y,s=1,a=0,sy=s){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,sy)}
function back(){ctx.restore()}
function paint(f,s,w){
  if(f){ctx.fillStyle=f;ctx.fill()}
  if(s && w){ctx.lineWidth=w;ctx.strokeStyle=s;ctx.stroke()}
}
function rect(x,y,w,h,f,s=0,b=3,r=0){
  ctx.beginPath();if(r)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);paint(f,s,b)
}
function oval(x,y,rx,ry,f,s=0,w=3,a=0){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,tau);paint(f,s,w)
}
function dot(x,y,r,f,s=0,b=3){oval(x,y,r,r,f,s,b)}
function path(d,f,s=ink,w=3){
  let p=new Path2D(d);if(f){ctx.fillStyle=f;ctx.fill(p)}
  if(s && w){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke(p)}
}
function line(points,s=ink,w=3,fill,closed=false){
  ctx.beginPath();ctx.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
  if(closed)ctx.closePath();paint(fill,s,w)
}
function poly(p,f,s=ink,w=3){line(p,s,w,f,true)}
function grad(y,b,...cs){let g=ctx.createLinearGradient(0,y,0,b);cs.forEach((v,i)=>g.addColorStop(i/(cs.length-1),v));return g}
function word(s,x,y,size,c=white,align='center',stroke=0,sc=ink,weight=900){
  ctx.font=weight+' '+size+'px "Arial Black","Arial",sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
  if(stroke){ctx.strokeStyle=sc;ctx.lineWidth=stroke;ctx.strokeText(s,x,y)}
  ctx.fillStyle=c;ctx.fillText(s,x,y)
}
function spark(x,y,r,c=white){
  at(x,y,r*.05);path('M0 -22 Q1 -2 17 0 Q1 2 0 22 Q-2 2 -17 0 Q-2 -2 0 -22',c,0);back()
}
function shadow(x,y,w,h){oval(x,y,w,h,'#09284644')}
function star(x,y,r,f=gold,s=ink,w=3){
  let p=[];for(let i=0;i<10;i++){let a=tau*i/10-tau/4,b=i%2?r*.52:r;p.push(x+cos(a)*b,y+sin(a)*b)}poly(p,f,s,w)
}
function coin(x,y,r=17){
 dot(x,y,r,'#f7871e',ink,2.4);dot(x-1,y-2,r*.84,'#ffd13c');dot(x-1,y-2,r*.57,'#ffb42c','#e99018',1.8);
 star(x-1,y-2,r*.51,'#fff5a9',0);oval(x-r*.5,y-r*.58,r*.27,r*.12,white,0,0,-.8)
}
function ring(x,y,r,a=.42){
 at(x,y,r/25,a);dot(0,0,25,'#fe6548',ink,3);for(let i=0;i<4;i++){ctx.rotate(tau/4);rect(-6,-24,12,16,milk)}
 dot(0,0,12,'#193d50',ink,2);back()
}
function crate(x,y,s=1,a=0){
 at(x,y,s,a);shadow(0,25,36,9);rect(-25,-22,50,48,'#a9572d',ink,3,5);
 for(let i=-1;i<=1;i++)rect(i*14-6,-20,12,43,'#e28a39');
 rect(-26,-22,52,9,'#ffcf6a',ink,2,2);rect(-26,17,52,9,'#e59444',ink,2,2);
 poly([-24,10,19,-18,24,-8,-18,18],'#ffc35c',ink,2);
 dot(-19,-18,2,ink);dot(19,22,2,ink);back()
}
function hot(x,y,s=1,a=0){
 at(x,y,s,a);rect(-5,-33,10,16,'#ffe8b7',ink,2.5,3);rect(-9,-25,18,11,'#ffac29',ink,2.5,3);
 path('M-8 -17 Q-17 -12 -15 -3 L-15 19 Q-15 27 -7 27 H8 Q15 27 15 19 V-3 Q17 -12 8 -17 Z','#ff4336',ink,3);
 rect(-11,-9,4,22,'#ff9170',0,0,2);dot(1,4,10,'#ffe8a6');path('M-4 9 Q-7 6 0 -4 Q1 2 4 0 Q10 13 -4 9',red,0);back()
}
function lettuce(x,y,s=1){
 at(x,y,s);path('M-26 5 C-39 -8 -23 -25 -13 -17 C-12 -32 10 -28 10 -18 C24 -23 31 -15 26 -6 Q42 4 18 18 Q2 30 -26 5 Z','#70ce3c',ink,3);
 line([-15,-8,-2,7,10,-10],'#327737',3);oval(6,7,18,14,'#fe4e36',ink,2.5,.3);
 line([1,-3,6,0,14,-3],'#408f36',3);oval(-3,6,5,3,'#ffb67c');back()
}
function meat(x,y,s=1){
 at(x,y,s);path('M-26 5 Q-16 -23 8 -21 Q30 -22 31 -4 Q34 14 14 20 Q0 25 -17 20 Q-33 15 -26 5Z','#a44a2c',ink,3);
 path('M-24 0 Q-5 -30 16 -18 Q36 -8 19 6 Q-9 24 -24 10Z','#f58241','#ffc977',3);
 for(let i=0;i<3;i++)line([-14+9*i,-4-4*i,-6+9*i,6-4*i],'#903d28',3);back()
}
function wrap(x,y,s=1,mask=15,a=.22){
 at(x,y,s,a);
 if(mask===32){hot(0,0,1.04);back();return}
 if(mask===16){
   poly([-19,-32,19,-32,19,33,12,28,5,33,-1,28,-7,33,-13,28,-19,33],white,ink,3);
   word('zł',0,-14,18,ink);for(let i=0;i<4;i++)line([-11,i*6+1,7+i%2*4,i*6+1],blue,1.8);back();return
 }
 path('M-26 -21 C-23 -46 20 -44 26 -22 L12 30 Q4 44 -12 30Z','#ffd079',ink,3);
 if(mask&4)lettuce(-2,-24,.84);
 if(mask&2)meat(1,-17,.75);
 path('M-26 -24 Q-6 -3 20 -2 L13 32 Q2 41 -11 31Z','#ffdf94',ink,2.5);
 path('M26 -22 Q17 -11 -17 8 L-10 33 Q0 38 12 33Z','#ffefb3',ink,2.5);
 if(mask&8)path('M-21 -23 Q-5 -12 2 -18 T22 -19',0,'#e9402a',6);
 for(let j=0;j<6;j++)dot(-8+rand(j)*20,rand(10+j)*15,1.5,'#ce823f');
 path('M-18 15 Q-2 19 17 11 L12 34 Q0 42 -11 34Z',red,ink,2);line([-11,27,9,24],milk,4);back()
}
function wheel(x,y,s=1,a=0){
 at(x,y,s,a);
 for(let i=0;i<8;i++){ctx.rotate(tau/8);line([0,0,0,-41],ink,10);line([0,0,0,-41],'#df8835',5)}
 dot(0,0,29,0,ink,12);dot(0,0,29,0,'#ed9841',6);dot(0,0,10,gold,ink,3);dot(-1,-1,4,milk);back()
}
function wrench(x,y,s=1,a=.7){
 at(x,y,s,a);path('M-6 28 V-10 Q-22 -23 -8 -34 L-7 -20 H6 L7 -34 Q23 -25 6 -9 V28 Q-1 40 -6 28Z','#c7e9ef',ink,3);
 line([-2,19,-2,-9],white,3);dot(0,26,3,blue);back()
}
function hat(type,x,y,s=1,c=red){
 at(x,y,s);
 if(type===0){
  path('M-28 1 L-30 -19 C-47 -26 -35 -47 -20 -41 C-16 -59 17 -58 19 -42 C39 -46 44 -22 30 -19 L27 1Z',white,ink,3.8);
  line([-14,-14,-16,-24],'#bedce4',3);line([13,-13,15,-26],'#bedce4',3);
  path('M-29 -10 Q-5 -14 28 -10 L28 1 Q2 -2 -28 2Z','#daeff2',ink,2.3);
 }else if(type===1){
  path('M-29 -3 Q-31 -26 -3 -28 Q24 -29 30 -7Z',c,ink,3.5);
  path('M-32 -6 Q-12 -15 34 -9 L49 -2 Q51 4 35 4 H-29Z',c,ink,3);
  line([-3,-26,4,-12],'#842c4644',3);star(-12,-16,7,gold,ink,1.4);dot(-3,-29,4,c,ink,2);
 }else if(type===2){
  path('M-29 1 L-43 -19 Q-46 -28 -28 -24 Q-23 -46 -3 -44 Q17 -47 26 -24 Q47 -29 41 -19 L29 1Z','#273750',ink,4);
  line([-31,-7,0,-10,29,-7],gold,4);dot(0,-26,9,milk);rect(-5,-21,10,6,milk);dot(-3,-26,2,ink);dot(3,-26,2,ink);
 }else{
  path('M-34 -4 L-36 -34 L-17 -20 L-3 -42 L10 -20 L29 -34 L29 0Z',gold,ink,3.5);
  rect(-35,-10,67,13,'#ff9b2b',ink,3,5);dot(-3,-6,7,'#ff5066',ink,2);
  for(let p of [[-36,-34],[-3,-42],[29,-34]])dot(...p,4,'#ffdb54',ink,2)
 }
 back()
}
function duck(x,y,s,h,c,walk=0,face=1,pose=0,blink=0){
 at(x,y,s,0,s);ctx.scale(face,1);
 let step=sin(walk)*5,up=abs(step);
 for(let side of [-1,1]){
  at(side*15,-4+side*step,1,side*step*.05);
  path('M-6 -10 L6 -9 L12 -1 Q20 10 -5 7 Q-13 6 -6 -10Z','#fd8b22',ink,3);back()
 }
 at(0,-up,1,pose===2?-.08:sin(walk)*.035);
 path('M-27 -40 Q-49 -45 -37 -26 C-36 4 29 5 29 -24 Q25 -54 -27 -40Z','#ffdb52',ink,3.5);
 path('M-21 -46 Q2 -26 24 -48 Q38 -26 23 -12 Q3 0 -20 -10 Q-33 -20 -21 -46Z',c,ink,3.3);
 path('M-5 -25 L14 -25 L14 -16 Q4 -9 -5 -15Z',milk,ink,1.6);line([-8,-32,12,-32],milk,3.5);
 at(1,-63,1,pose===1?-.1:0);
 path('M-34 2 C-34 -20 -21 -33 1 -33 Q32 -33 34 -6 C44 19 21 29 -3 28 C-28 28 -42 17 -34 2Z','#ffcf38',ink,4);
 oval(-3,-5,30,24,'#ffe450');oval(-15,-18,10,4,'#fff5a3',0,0,-.25);
 for(let j of [-1,1]){
  let xx=5+j*15;
  if(blink)line([xx-4,-6,xx+4,-6],ink,3.5);
  else {oval(xx,-6,4.7,7.7,ink);dot(xx+1,-9,1.7,white)}
  oval(j*24+3,4,6,3,'#ff9348');
 }
 path('M-6 8 Q-1 2 6 3 Q19 2 21 9 Q22 17 10 18 Q-3 17 -6 8Z','#e6592a',ink,2.8);
 path('M-8 9 Q-6 2 0 1 Q5 -3 11 1 Q20 1 24 7 Q26 12 9 12 Q-7 13 -8 9Z','#ff9225',ink,2.6);
 line([2,4,6,3],'#ffe49e',2);
 hat(h,0,-25,.92,c);back();
 for(let side of [-1,1]){
   at(side*25,-36,1,(side===-1&&pose===1?2.54:side*.25+side*.4*sin(walk)),1);
   oval(0,5,10,15,'#ffcf38',ink,3);oval(-2,1,6,9,'#ffe356');back()
 }
 back();back()
}
function palm(x,y,s=1,a=0){
 at(x,y,s,a);shadow(0,0,32,8);
 path('M-11 0 Q19 -55 0 -113 L9 -119 Q36 -62 12 0Z','#bd6839',ink,3.6);
 for(let i=0;i<6;i++)line([i===0?0:8,-10-i*16,15+sin(i*.7)*5,-15-i*16],'#874928',3);
 at(4,-110);
 for(let i=0;i<7;i++){
    let angle=[-2.6,2.48,-1.92,1.87,-1.02,1.06,-.12][i];
    at(0,0,1,angle);
    path('M-4 6 Q-43 -28 -9 -73 L-7 -53 L-1 -65 Q9 -75 23 -77 Q8 -56 14 -27 L8 -32 L13 -18 Q12 -6 4 6Z',i<3?'#008a60':i<5?'#42c85a':'#95dd46',ink,3.5);
    path('M0 1 Q-10 -25 4 -48',0,'#19804b',2.4);back()
 }
 dot(-8,8,10,'#994420',ink,3);dot(9,5,11,'#b76729',ink,3);back();back()
}
function gull(x,y,s,a=0){
 at(x,y,s,a);
 path('M-43 -11 Q-19 -13 0 3 Q17 -14 43 -9 Q18 -7 1 13 Q-15 -4 -43 -11Z',white,ink,2.4);back()
}
function cloud(x,y,s){
 at(x,y,s);path('M-144 8 Q-136 -17 -91 -15 Q-96 -57 -41 -50 C-11 -116 82 -82 75 -33 Q118 -41 119 -11 Q146 -17 171 8Z','#fffff4',0);
 path('M-121 8 Q-91 -5 -56 0 Q-18 -26 16 -10 Q54 -19 78 -6 Q102 -10 137 8Z','#d4f4ef',0);back()
}
function sea(x,y,w,h,top=0){
 rect(x,y,w,h,grad(y,y+h,'#54e7d2','#14c6cc','#08a2c0','#066d9b'));
 for(let i=0;i<250;i++){
   let f=rand(i+628),px=x+rand(i+96)*w+18*sin(i+tm*.63),py=y+f*h;
   let r=(12+rand(i+973)*58)*(.55+f);
   oval(px,py,r,r*(top?.16:.085),i%4?'#adfff542':'#036e9c2c');
   if(i%5===1)oval(px+r*.2,py-2,r*.48,1.5,'#f0ffffa6')
 }
 for(let i=0;i<42;i++){
   let px=x+rand(741+i)*w,py=y+rand(401+i)*h;
   spark(px,py,2+max(0,sin(tm*2+i*68))*9,'#eeffffcc')
 }
}

function truck(){
 // Pontons, lattes et roues
 oval(4,160,368,60,'#00568a77');
 for(let i=0;i<4;i++){
    let j=3-i;
    at(0,123+j*13,1,-.025);
    rect(-354+i*9,-30,696-i*13,63,i%2?'#8f4324':'#b46231',ink,6,28);
    oval(-314+i*9,2,36,29,'#e99347',ink,5);oval(-314+i*9,2,21,17,0,'#a6582d',3);
    back()
 }
 poly([-373,110,-158,65,344,60,366,125,-111,179],'#d7893c',ink,7);
 poly([-371,109,-108,165,366,122,366,148,-111,198,-372,143],'#9c4725',ink,6);
 poly([-371,109,-108,165,-111,198,-372,143],'#e08a3d',ink,5);
 for(let i=0;i<12;i++){
   let x=-87+38*i,y=177-i*3.9;
   line([x-9,y+6,x+18,y+3],'#bf6c32',3);
   if(i%4===0)for(let k=0;k<3;k++)line([x+k*9-5,y-21,x+k*9,y+14],'#ffdc90',6)
 }
 for(let x of [-281, -29,218]){
   at(x,x===218?103:x===-29?120:103);
   rect(-47,-51,97,96,ink,ink,6,34);
   oval(9,-1,42,49,'#2c4551',ink,6);oval(13,0,26,30,'#90b4b1',ink,5);oval(15,-3,14,17,'#e6e9cf',ink,4);back()
 }
 // Echappement et antenne
 path('M241 -50 V-164 Q240 -187 264 -184 H294 V-157 L274 -154 V-50Z','#6a8590',ink,6);
 line([247,-117,247,-167,262,-177],'#c2e9df',6);rect(282,-190,16,39,'#9cc3c7',ink,4,5);
 line([-223,-142,-251,-246],ink,5);dot(-251,-248,8,red,ink,3);
 path('M-250 -241 Q-302 -260 -317 -220 Q-286 -233 -243 -207 Z',red,ink,4);
 star(-271,-232,9,milk,0);
 // Carrosserie à deux tons
 path('M-107 -155 L233 -156 Q285 -152 287 -109 L302 81 L273 94 Q259 38 216 48 Q175 56 166 109 L40 122 Q16 50 -30 67 Q-70 74 -78 131 L-116 134Z','#ed8930',ink,7);
 path('M-115 -145 L257 -141 L282 0 L-110 27Z','#fff2c6',ink,5);
 path('M-307 88 L-296 -75 Q-286 -148 -249 -156 L-128 -158 Q-102 -155 -101 -111 L-97 129 L-284 110 Q-311 108 -307 88Z','#ffb82b',ink,7);
 path('M-301 -20 L-290 -110 Q-282 -155 -247 -158 L-120 -157 Q-104 -157 -101 -097 L-98 5 L-198 55Z','#fff8d5',ink,5);
 path('M-297 -9 L-199 39 L-103 -1 L-102 18 L-198 62 L-301 13Z','#ff6036',ink,3);
 path('M-284 -34 L-275 -106 Q-272 -126 -251 -125 L-135 -120 Q-121 -121 -121 -101 L-121 -23 Q-120 -12 -135 -15 L-272 -21 Q-288 -22 -284 -34Z','#13516a',ink,6);
 poly([-269,-109,-209,-106,-275,-48],'#2587a1',0);
 line([-253,-116,-214,-114],'#83ddda',5);
 line([-223,-114,-223,-28],ink,6);
 ctx.save();ctx.beginPath();ctx.rect(-221,-119,98,101);ctx.clip();
 duck(-174,-5,1.02,1,'#ff6861',0,-1,1,sin(tm*3)<-.985);ctx.restore();
 path('M-202 -21 Q-191 -53 -164 -42 Q-149 -36 -146 -17',0,ink,6);
 line([-270,-13,-156,-8],'#fbf8dc',8);
 line([-264,-29,-237,-47],ink,4);
 path('M-90 -116 L-23 -116 L-14 -14 L-90 -9Z','#185268',ink,5);
 line([-76,-98,-56,-99],'#70c8d1',6);line([-81,-1,-78,66],ink,3);rect(-61,4,34,11,'#ebf3dc',ink,4,4);
 path('M-314 -123 Q-313 -169 -272 -176 L238 -177 Q284 -175 290 -145 L290 -132 L-110 -126Z','#ffbb30',ink,7);
 path('M-288 -159 Q-279 -169 -252 -167 L185 -167',0,'#fff093',6);
 rect(-104,-155,346,15,'#ed782b',ink,3,7);
 for(let xx of [-253,-193,-129]){dot(xx,-146,8,'#fe5946',ink,3);dot(xx-2,-148,3,milk)}
 // Comptoir
 poly([-5,-104,228,-109,237,-8,2,6],'#74372b',ink,5);
 rect(3,-89,216,81,'#472d30');
 for(let i=0;i<4;i++)line([7,-62+i*18,215,-62+i*18],'#57302a',3);
 poly([-35,-119,224,-124,264,-85,0,-74],'#ff5747',ink,5);
 for(let i=0;i<9;i++){
   let x=-34+i*28.7,y=-118-i*.62,low=-76-1.13*i;
   let c=i%2?'#fff5cd':'#ff5949';
   poly([x,y,x+29,y-.6,x+63,low-1,x+34,low],c,0);
   at(x+34,low);path('M0 0 L30 -1 L30 10 Q16 30 0 11Z',c,ink,3);back()
 }
 line([-35,-119,224,-124,264,-85,0,-74,-35,-119],ink,4);
 duck(82,9,.95,0,'#ff5534',.02,1,1,sin(tm*2.7+.3)<-.986);
 at(121,-24,1,.12+.12*sin(tm*3));wrap(19,-26,1.05,15,.16);oval(4,8,12,16,'#ffde47',ink,3);back();
 hot(194,-24,.97,-.12);
 poly([-12,2,245,-12,265,1,254,13,1,29,-10,19],'#fae097',ink,4);
 line([10,14,246,1],'#bb7137',4);
 // Pare-chocs, hublots et pare-battage
 for(let j=0;j<2;j++){
    let x=j?-130:-277,y=j?66:49;oval(x,y,21,23,milk,ink,5);
    oval(x-2,y-2,14,17,'#ffe660');dot(x-6,y-8,6,white)
 }
 path('M-244 55 L-164 63 L-170 92 L-240 84Z','#173343',ink,4);
 for(let j=0;j<3;j++)line([-232,62+j*8,-175,68+j*8],'#508590',3);
 dot(-200,32,18,'#ffcc42',ink,4);star(-200,31,13,'#fff9b6',ink,2);
 poly([-323,84,-101,108,-77,102,-77,130,-103,142,-324,112],'#84aab5',ink,6);
 line([-315,92,-104,117,-82,113],'#ecf8de',6);
 at(-207,107,1,.1);rect(-37,-12,74,26,'#ffed91',ink,3,3);word('KWA 04',0,2,15,ink);back();
 ring(112,60,43);
 rect(-116,-75,18,42,'#71a3aa',ink,5,7);line([-107,-36,-97,-26],ink,5);
 // Enseigne
 at(43,-203,1,-.055);
 rect(-139,-9,277,28,'#98622f',ink,5,9);
 rect(-113,-46,226,56,'#f64d38',ink,5,13);
 for(let x of [-102,102])for(let y of [-34,-4])dot(x,y,4,'#ffef7a');
 word('K E B A B',0,-15,31,milk,'center',5,'#922f31');
 wrap(0,-95,1.58,15,-.31+.045*sin(tm*2));
 for(let d of [-1,1]){line([d*55,-91,d*86,-103],'#fff4b9',8);line([d*58,-72,d*76,-71],'#fff4b9',7)}
 back();
 crate(293,58,1.25,-.13);ring(307,104,34,-.6)
}
function logo(x,y,s){
 at(x,y,s,-.062);ctx.transform(1,0,-.055,1,0,0);
 function label(txt,y,size,width,base,end){
  ctx.font='1000 '+size+'px "Arial Black",Arial,sans-serif';
  let measure=ctx.measureText(txt).width;
  at(0,y,width/measure,0,1);
  let fill=grad(-size*.41,size*.36,base,base,end);
  for(let i=16;i>=0;i-=4)word(txt,-i*.1,i,size,ink,'center',20,ink,1000);
  for(let i=12;i>0;i-=3)word(txt,-i*.1,i,size,'#dc6022','center',8,'#dc6022',1000);
  word(txt,0,0,size,fill,'center',3,base,1000);back()
 }
 label('KEBAB',-37,140,487,'#ffe453','#ffab1b');
 label('ZA BURTĄ!',71,76,488,'#fffede','#ffedb7');
 for(let [x0,y0,j] of [[-255,-98,18],[-229,-120,9],[258,-97,22],[272,-119,8]])spark(x0,y0,j,milk);
 back()
}
function landingScene(cx,cy){
 rect(-cx,-cy,1440+2*cx,830+2*cy,grad(-cy,449,'#219ddb','#54d9ed','#ffe8a0'));
 let sun=ctx.createRadialGradient(1140,189,78,1140,189,286);
 sun.addColorStop(0,'#fff8b787');sun.addColorStop(1,'#fff7b000');
 dot(1140,189,288,sun);dot(1140,189,93,'#fff9bb');
 for(let i=0;i<10;i++)cloud(-500+i*296+20*sin(i+tm*.09),110+rand(i+16)*185,.6+rand(23+i)*.74);
 for(let i=0;i<26;i++){
  let px=i*109-555,r=rand(i)*66+71;
  oval(px,426,r,r*(.4+rand(i+50)),i%2?'#60bdb4':'#81cdb3')
 }
 sea(-cx,399,1440+2*cx,441+cy);
 for(let side of [-1,1]){
  at(side<0?22:1421,426,side<0?-1:1,0,1);
  oval(8,24,175,24,'#d7ffe6');oval(8,14,165,28,'#ffdd8f','#248d83',3);
  for(let i=0;i<9;i++)dot(-100+i*26,3-rand(i)*16,22+rand(56+i)*14,i%2?'#64bc4d':'#249d68');
  palm(-30,-4,1.45,-.29);palm(-87,1,.83,-.5);
  back()
 }
 for(let i=0;i<6;i++)gull(640+i*142+12*sin(tm*.6+i),106+rand(i+344)*147+10*sin(tm+i),.44+rand(i+123)*.4,.15*sin(tm+i));
 for(let i=0;i<9;i++){
   let k=(i*.123+tm*.36)%1;dot(1257+175*k,301-66*k-20*sin(k*3),9+k*31,'rgba(255,251,210,'+(.8-.79*k)+')')
 }
 for(let i=0;i<44;i++){
  let x=675+rand(i+22)*915,y=600+sin(i+tm)*12+rand(i+144)*60;
  oval(x,y,57,6+rand(i)*13,i%3?'#acfff2':'#fbfff4')
 }
 at(975,462+sin(tm*2.2)*7,1.02,-.058+sin(tm*1.7)*.024);
 truck();back();
 for(let i=0;i<30;i++){
    let f=(rand(i)+tm*.68)%1;
    let x=658-118*f+rand(10+i)*90,y=629-125*sin(f*3.7)*rand(i+584);
    oval(x,y,6+rand(i)*6,3+rand(10+i)*4,'#eefffc',0,0,-.55+f)
 }
 for(let i=0;i<70;i++){
    let x=690+i*10+12*sin(tm*2+i),y=653+26*sin(i*.065)+6*sin(tm*3+i*.3);
    oval(x,y,25,5+rand(i)*10,i%3?'#c6fff7':white)
 }
 crate(1341,736+sin(tm*2)*6,1.58,-.32+sin(tm*1.2)*.07);
 ring(658,739+sin(tm*2+.8)*6,38,.44);
 spark(750,748,13);spark(1220,690,11);
}
