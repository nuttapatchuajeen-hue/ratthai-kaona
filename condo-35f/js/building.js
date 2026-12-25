// ตัวอาคาร: ฐานจอดรถหินทราเวอร์ทีน + ทาวเวอร์กระจก 26 ชั้น + สกายเลานจ์ลอยด้านบน
import {rng} from './kit.js';
import {FH,NT,YT,Y7,Y34,Y35,YR,YTOP,X,Z,P,PK,SHAFTS,COLS} from './dim.js';
export const panels=[];            // ตำแหน่งบานกระจก ใช้วางม่าน/ไฟห้อง
export const greens=[];            // จุดปลูกต้นไม้ [ชนิด,x,y,z,ขนาด]
const T1=Y34;                      // ยอดทาวเวอร์

const face=(k,ax,c,s)=>(m,a0,y0,d0,a1,y1,d1)=>ax=='x'?k.box(m,a0,y0,c+s*d0,a1,y1,c+s*d1):k.box(m,c+s*d0,y0,a0,c+s*d1,y1,a1);
const R=rng(35);

function glassRun(k,ax,c,a,b,s,plain){
  const p=face(k,ax,c,s),n=Math.max(1,Math.round((b-a)/1.42)),w=(b-a)/n;
  k.tag('curtain');
  p('spandrel',a,-.42,-.12,b,.06,-.02);p('spandrel',a,2.62,-.12,b,FH-.42,-.02);
  for(let i=0;i<n;i++){const l=a+i*w,r=l+w;
    p('glass',l,.06,-.05,r,2.62,-.02);
    p('frame',l-.03,-.42,-.1,l+.03,FH-.42,.05);
    const t=R();
    if(!plain&&t<.55){const y=t<.28?.95:1.9;p('frame',l,y,-.06,r,y+.05,.03)}
    if(!plain&&t>.7){const m=l+w*(t>.85?.36:.64);p('frame',m-.022,.06,-.06,m+.022,2.62,.03)}
    panels.push({ax,c,a:l,b:r,s})}
  p('frame',b-.03,-.42,-.1,b+.03,FH-.42,.05);
  p('frame',a,.03,-.08,b,.09,.04);p('frame',a,2.59,-.08,b,2.65,.04);p('frame',a,-.45,-.08,b,-.4,.05);
}
// ราวกันตกกระจก
function rail(k,ax,c,a,b,y=0,h=1.15){const p=face(k,ax,c,1);k.tag('rail');
  p('clear',a,y+.02,-.012,b,y+h-.04,.012);p('champ',a,y+h-.05,-.035,b,y+h,.035);
  for(let q=a;q<=b+.01;q+=(b-a)/Math.max(1,Math.round((b-a)/1.5)))p('champ',q-.018,y,-.02,q+.018,y+h-.04,.02)}
function balcony(k,x0,z0,x1,z1,open){k.tag('balcony');
  k.box('fascia',x0,-.42,z0,x1,-.06,z1);k.box('champ',x0-.03,-.08,z0-.03,x1+.03,0,z1+.03);k.box('tile',x0+.06,0,z0+.06,x1-.06,.015,z1-.06);
  if(open.includes('f'))rail(k,'x',z1-.06,x0+.05,x1-.05);if(open.includes('b'))rail(k,'x',z0+.06,x0+.05,x1-.05);
  if(open.includes('l'))rail(k,'z',x0+.06,z0+.05,z1-.05);if(open.includes('r'))rail(k,'z',x1-.06,z0+.05,z1-.05)}

const fins=[];
function typicalFacade(k){
  k.use('typ','arch');
  // หน้า (z+)
  balcony(k,-20.7,8.0,-15.4,12.7,'fl');
  glassRun(k,'x',9.7,-17.8,-15.5,1,1);glassRun(k,'z',-17.8,8.1,9.7,-1,1);
  k.tag('bronzewall').box('bronze',-15.5,-.42,9.7,-15.3,FH-.42,12.05).box('bronze',-19.95,-.42,7.95,-17.8,FH-.42,8.1);
  glassRun(k,'x',Z,-15.3,-4.5,1);glassRun(k,'x',Z,-4.5,1,1);
  k.tag('bronzewall').box('bronze',1,-.42,10.2,1.15,FH-.42,12.05).box('bronze',3.85,-.42,10.2,4,FH-.42,12.05);
  balcony(k,1.15,10.2,3.85,12.35,'f');glassRun(k,'x',10.2,1.15,3.85,1,1);
  glassRun(k,'x',Z,4,9,1);glassRun(k,'x',Z,9,20,1);
  // ซ้าย (x-)
  glassRun(k,'z',-X,4.4,7.95,-1);
  k.tag('bronzewall').box('dark',-19.3,-.42,2.6,-19.1,FH-.42,4.4).box('bronze',-20,-.42,4.25,-19.2,FH-.42,4.4).box('bronze',-20,-.42,2.6,-19.2,FH-.42,2.75);
  glassRun(k,'z',-X,-8.6,2.6,-1);
  glassRun(k,'z',-X,-12,-8.6,-1,1);balcony(k,-21.5,-11.8,-20,-8.7,'fbl');
  // ขวา (x+)
  glassRun(k,'z',X,7.4,12,1);glassRun(k,'z',X,3,7.4,1,1);balcony(k,20,3.1,21.5,7.3,'fbr');
  glassRun(k,'z',X,-7.6,3,1);glassRun(k,'z',X,-12,-7.6,1,1);balcony(k,20,-11.8,21.5,-7.7,'fbr');
  // หลัง (z-) : ช่วงกลางเป็นแกนอาคาร มีช่องแสงโถงลิฟต์
  for(const s of [-1,1]){const q=(a,b)=>s>0?[a,b]:[-b,-a];
    glassRun(k,'x',-Z,...q(7,10),-1);glassRun(k,'x',-Z,...q(10,13.2),-1,1);glassRun(k,'x',-Z,...q(13.8,17),-1,1);glassRun(k,'x',-Z,...q(17,20),-1);
    const [a,b]=q(10.2,16.8);balcony(k,a,-13.4,b,-12,'blr');
    k.tag('bronzewall').box('bronze',s*13.2,-.42,-12.05,s*13.8,FH-.42,-11.8);
    k.tag('louvre');for(let y=.1;y<2.5;y+=.17)k.box('frame',s*4.4,y,-12.12,s*6.7,y+.07,-11.98);
    k.tag('panel').box('bronze',s*1.35,-.42,-12.06,s*4.2,FH-.42,-11.96)}
  glassRun(k,'x',-Z,-1.3,1.3,-1);
}
function fin(k,ax,c,a,s,w=.17,d=.5){const p=face(k,ax,c,s);p('champ',a-w/2,YT-.6,0,a+w/2,T1+.55,d);fins.push([ax,c,a])}
function towerFins(k){k.use('st','arch').tag('fin');
  for(const x of [-15.3,-14.2,-13.1,-12,-10.9,-9.8])fin(k,'x',Z,x,1);
  for(const x of [-7.4,-7.0,-4.7,-4.3,-1.9,.9,4.1,6.5,6.9,9,9.4,12.1,14.1,15.3,16.5,17.7,18.9,19.9])fin(k,'x',Z,x,1);
  for(const z of [7.95,4.4,2.6,1.2,-.2,-1.6,-3,-4.4,-5.8,-7.2,-8.6])fin(k,'z',-X,z,-1);
  for(const z of [12,10.6,9.2,7.4,3,1.5,0,-1.5,-3,-4.5,-6,-7.6])fin(k,'z',X,z,1);
  for(const s of [-1,1])for(const x of [7,8.5,10,17,18.5,20])fin(k,'x',-Z,s*x,-1);
  // บัวปิดยอด/ท้องทาวเวอร์
  k.tag('bronzewall');
  k.box('fascia',-20.7,T1-.42,8,-15.3,T1+.55,12.7).box('fascia',-15.3,T1-.42,11.9,20.1,T1+.35,12.1).box('fascia',-20.1,T1-.42,-12.1,-19.9,T1+.35,8);
  k.box('fascia',19.9,T1-.42,-12.1,20.1,T1+.35,12.1).box('fascia',-20.1,T1-.42,-12.1,20.1,T1+.35,-11.9);
  k.box('fascia',20,T1-.42,3.1,21.5,T1+.55,7.3).box('fascia',20,T1-.42,-11.8,21.5,T1+.55,-7.7).box('fascia',-21.5,T1-.42,-11.8,-20,T1+.55,-8.7);
  rail(k,'x',11.8,-15.2,19.9,T1+.3,1.1);rail(k,'z',-19.8,-11.9,8,T1+.3,1.1);rail(k,'z',19.8,-11.9,11.8,T1+.3,1.1);rail(k,'x',-11.8,-19.8,19.8,T1+.3,1.1);
}

/* ---------- โครงสร้าง ---------- */
export const HOLES=[[-3.75,-3.65,-1.45,-1.35],[-3.75,-6.1,-1.45,-3.8],[1.45,-3.65,3.75,-1.35],[1.45,-6.1,3.75,-3.8],[-6.8,-6.5,-4.25,-1.3],[4.25,-6.5,6.8,-1.3],[-3.7,-11.3,-3,-7],[3.1,-11.3,3.7,-9.4]];
function core(k,h){ // ผนังรับแรงเฉือน + ลิฟต์ + บันได ต่อหนึ่งชั้น สูง h
  k.tag('core');const y1=h-.22,W=(x0,z0,x1,z1,a=0,b=y1)=>k.box('conc',x0,a,z0,x1,b,z1);
  for(const s of [-1,1]){
    W(s*7,-11.8,s*6.7,-1);W(s*4.2,-11.8,s*3.9,-1.1);W(s*6.7,-6.9,s*4.2,-6.65);W(s*7,-11.8,s*1.35,-11.5);
    W(s*3.9,-3.8,s*1.35,-3.65);W(s*3.9,-6.35,s*1.35,-6.1);W(s*3.9,-1.3,s*1.35,-1.05);
    // ผนังหน้าลิฟต์ เว้นช่องประตู 1.1 ม.
    for(const z of [-2.5,-4.95]){W(s*1.45,z-1.2,s*1.3,z-.55);W(s*1.45,z+.55,s*1.3,z+1.2);W(s*1.45,z-.55,s*1.3,z+.55,2.2)}
    W(s*1.45,-11.5,s*1.3,-9.4);W(s*1.45,-8.4,s*1.3,-6.2);W(s*1.45,-9.4,s*1.3,-8.4,2.1);
    // ผนังหน้าบันได + ประตูกันไฟ
    W(s*6.7,-1.3,s*5.5,-1.05);W(s*4.5,-1.3,s*4.2,-1.05);W(s*5.5,-1.3,s*4.5,-1.05,2.1);
    k.tag('firedoor').box('door',s*5.48,0,-1.12,s*4.52,2.1,-1.07).tag('core')}
}
function stairs(k,h){k.tag('stair');const n=Math.round(h/.172),hn=Math.floor(n/2),r=h/n;
  for(const s of [-1,1]){const x0=s*4.3,xm=s*5.5,x1=s*6.7;
    for(let i=0;i<hn;i++){const g=3.3/hn;
      k.box('concL',x0,i*r+r-.2,-2.5-i*g,xm-s*.05,i*r+r,-2.5-i*g-g);
      k.box('concL',xm+s*.05,(hn+i)*r+r-.2,-5.8+i*g,x1,(hn+i)*r+r,-5.8+i*g+g)}
    k.box('concL',x0,hn*r-.2,-6.6,x1,hn*r,-5.8);k.box('concL',x0,-.22,-2.5,x1,0,-1.3);
    for(const x of [xm-s*.04,xm+s*.04])k.hex('steel',((a,b,c,d)=>[[x-.02,a,c],[x+.02,a,c],[x+.02,b,d],[x-.02,b,d],[x-.02,a+.05,c],[x+.02,a+.05,c],[x+.02,b+.05,d],[x-.02,b+.05,d]])(...(x*s<xm*s?[hn*r+.9,.95,-5.8,-2.5]:[hn*r+.95,h+.9,-5.8,-2.5])))}
}
function liftDoors(k){k.tag('lift');for(const s of [-1,1])for(const z of [-2.5,-4.95]){
  k.box('steel',s*1.4,0,z-.55,s*1.36,2.2,z-.01).box('steel',s*1.4,0,z+.01,s*1.36,2.2,z+.55)}}
function structure(k){
  k.use('typ','struct').tag('slab').slab('conc',-19.95,-11.95,19.95,8,-.22,0,HOLES).box('conc',-17.8,-.22,8,1,0,11.9).box('conc',1,-.22,8,4,0,10.2).box('conc',4,-.22,8,19.95,0,11.9);
  core(k,FH);stairs(k,FH);liftDoors(k);
  k.use('st','struct');
  const colh=(x,z,y0,y1,w=.32,d=.5)=>k.tag('column').box('conc',x-w,y0,z-d,x+w,y1,z+d);
  for(const [x,z] of COLS){colh(x,z,YT-.22,T1);colh(x,z,-2.2,YT-.22,.5,.6);
    k.tag('pilecap').box('conc',x-1.9,-3.7,z-1.9,x+1.9,-2.2,z+1.9);k.tag('pile');
    for(const a of [-1,1])for(const b of [-1,1])k.cyl('conc',[x+a*1.15,-50,z+b*1.15],[x+a*1.15,-3.7,z+b*1.15],.5,12)}
  k.tag('mat').box('conc',-8.5,-4.7,-13.5,8.5,-2.2,.6);k.tag('pile');
  for(let x=-7;x<=7;x+=2.8)for(let z=-12;z<=0;z+=3)k.cyl('conc',[x,-55,z],[x,-4.7,z],.6,12);
  // เสาฐาน
  for(const x of [-28,-20,-12,-4,4,12,20,28])for(const z of [-15.5,16.5,22.5,27.6]){colh(x,z,-1.6,Y7-.3,.35,.35);k.tag('pilecap').box('conc',x-1.1,-2.6,z-1.1,x+1.1,-1.6,z+1.1);k.tag('pile').cyl('conc',[x,-32,z],[x,-2.6,z],.4,10)}
  for(const x of [-28,28])for(const z of [-8,0,8]){colh(x,z,-1.6,Y7-.3,.35,.35);k.tag('pilecap').box('conc',x-1.1,-2.6,z-1.1,x+1.1,-1.6,z+1.1);k.tag('pile').cyl('conc',[x,-32,z],[x,-2.6,z],.4,10)}
  // พื้นฐานอาคาร
  k.tag('slab').slab('conc',P.x0+.4,P.z0+.4,P.x1-.4,P.z1-.4,-.35,0,HOLES);
  // พื้นถ่ายแรง ชั้น 7
  k.tag('slab').slab('conc',P.x0+.4,P.z0+.4,P.x1-.4,P.z1-.4,Y7-.45,Y7,HOLES);
  for(const z of [11.2,3.2,-3.4,-11.2])k.tag('transfer').box('conc',-19.8,YT-1.25,z-.45,z<0&&z>-9?-7:19.8,YT-.22,z+.45);
  k.tag('transfer').box('conc',7,YT-1.25,-3.85,19.8,YT-.22,-2.95);
  // จอดรถ 5 ชั้น ทางลาดด้านขวา
  k.use('park','struct').tag('slab').slab('conc',P.x0+.4,P.z0+.4,P.x1-.4,P.z1-.4,-.3,0,[...HOLES,[20.6,-12,26.6,12]]);
  k.tag('ramp').hex('concL',[[20.6,-3.25,-12],[26.6,-3.25,-12],[26.6,-.25,12],[20.6,-.25,12],[20.6,-3,-12],[26.6,-3,-12],[26.6,0,12],[20.6,0,12]]);
  core(k,3);stairs(k,3);liftDoors(k);
  // แกนอาคารชั้นพิเศษ
  for(const [y,h] of [[0,7],[Y7,5],[Y34,5.8],[Y35,6]]){const o=new Map();for(const [q,b] of k.b)o.set(q,b.p.length);
    k.use('st','struct');core(k,h);if(y<Y35)stairs(k,h);liftDoors(k);
    for(const [q,b] of k.b)for(let i=(o.get(q)||0)+1;i<b.p.length;i+=3)b.p[i]+=y}
  // ชั้น 34 + ถาดสกายเลานจ์ยื่น
  k.use('st','struct').tag('slab').slab('conc',-19.9,-11.9,19.9,11.9,T1-.3,T1,HOLES);
  k.tag('truss');for(const z of [-11.2,3.2,11.2])k.box('steel',-22,Y35-1.0,z-.2,22,Y35-.35,z+.2);
  for(const x of [-19,-12,0,12,19])k.box('steel',x-.2,Y35-1.0,-13,x+.2,Y35-.35,16.4);
  for(const [x,z] of [[-12,8],[0,8],[12,8],[-12,-9],[12,-9]])colh(x,z,T1,Y35-1,.35,.35);
  k.tag('slab').slab('conc',-23.4,-13.8,23.4,16.8,Y35-.35,Y35,HOLES);
}

/* ---------- ห้องพัก ---------- */
function unit(k,sx,x1,side){
  const w=Math.abs(x1-sx),d=Math.sign(x1-sx),corner=Math.abs(x1)==20,nc=corner&&side>0&&x1<0;
  const bx=(m,u0,y0,v0,u1,y1,v1)=>k.box(m,sx+d*u0,y0,side*(1+v0),sx+d*u1,y1,side*(1+v1));
  const cy=(m,u,y0,v,y1,r,r2=r)=>k.cyl(m,[sx+d*u,y0,side*(1+v)],[sx+d*u,y1,side*(1+v)],r,14,0,r2);
  const H=2.6,D=nc?8.4:10.7,e=.07;
  k.tag('floorwood');
  bx('wood',.1,0,2.95,w-.1,.03,D);bx('marble',.1,0,.1,2.5,.03,2.85);bx('wood',2.6,0,.1,w-.1,.03,2.95);
  k.tag('partition');
  // ผนังห้องน้ำ ประตูห้อง ผนังโถงทางเดิน
  bx('wall',.1,0,2.85,2.6,H,2.97);bx('wall',2.5,0,.1,2.62,H,1.0);bx('wall',2.5,0,1.85,2.62,H,2.97);bx('wall',2.5,2.1,1,2.62,H,1.85);
  bx('wall',0,0,0,2.8,H,.12);bx('wall',3.8,0,0,w,H,.12);bx('wall',2.8,2.1,0,3.8,H,.12);
  k.tag('unitdoor');bx('walnut',2.82,0,.03,3.78,2.1,.09);
  const nb=w>=7?w-3.6:w-3.05;                       // ผนังแบ่งห้องนอน
  k.tag('partition');bx('wall',nb,0,5.3,nb+.1,H,D);bx('wall',nb,0,5.2,w-1,H,5.32);bx('wall',w-1,2.1,5.2,w,H,5.32);
  // ห้องน้ำ
  k.tag('bath');bx('marble',.75,0,.14,2.4,.02,.95);bx('clear',.75,0,.98,2.3,2,1.0);cy('champ',1.5,2.05,.55,2.08,.14);bx('champ',1.48,2.08,.14,1.52,2.1,.55);
  if(corner){bx('white',.7,.03,.15,2.35,.58,.92);bx('marble',.8,.5,.25,2.25,.585,.82)}
  k.tag('wc');bx('white',.12,.35,1.95,.32,.85,2.35);cy('white',.52,.03,2.15,.4,.14,.2);bx('white',.3,.36,1.97,.72,.43,2.33);
  k.tag('basin');bx('walnut',1.15,.45,2.35,2.35,.82,2.83);bx('marble',1.12,.82,2.33,2.38,.86,2.84);cy('white',1.75,.86,2.58,.98,.15,.21);bx('champ',1.73,.86,2.76,1.77,1.12,2.79);bx('mirror',1.15,1.15,2.82,2.35,2.1,2.845);
  // ครัว
  k.tag('kitchen');bx('walnut',.1,.1,3.05,.7,.86,5.7);bx('marble',.1,.86,3.02,.73,.9,5.73);bx('marble',.1,.9,3.02,.12,1.5,5.73);bx('cab',.1,1.5,3.05,.45,2.4,5.7);
  bx('steel',.2,.87,3.5,.6,.905,4.1);bx('champ',.18,.9,3.79,.22,1.2,3.82);bx('dark',.18,.9,4.6,.62,.908,5.2);bx('cab',.1,0,5.75,.75,2.1,6.4);
  k.tag('washer');bx('white',2.72,.03,2.2,3.3,.88,2.8);
  // นั่งเล่น + ทานข้าว
  k.tag('living');const L=nb;
  bx('rug',.9,.03,7.1,L-.25,.045,9.6);bx('sofa',L-1.0,.12,7.0,L-.12,.42,9.3);bx('sofa',L-.34,.42,7.0,L-.12,.82,9.3);bx('sofa',L-1.0,.42,7,L-.3,.6,7.2);
  bx('champ',L-1.75,.3,7.8,L-1.25,.36,8.7);bx('champ',L-1.6,.04,8.1,L-1.4,.3,8.4);
  bx('walnut',.1,.25,7.0,.45,.5,9.6);bx('dark',.11,.85,7.4,.16,1.75,9.1);
  bx('marble',1.55,.7,4.6,2.75,.75,5.5);bx('dark',2.05,.04,4.95,2.25,.7,5.15);
  for(const [u,v] of [[1.75,4.25],[2.5,4.25],[1.75,5.75],[2.5,5.75]]){bx('sofa',u-.22,.4,v-.22,u+.22,.48,v+.22);bx('sofa',u-.22,.48,v<5?v-.22:v+.16,u+.22,.85,v<5?v-.16:v+.22);bx('dark',u-.03,.04,v-.03,u+.03,.4,v+.03)}
  // ห้องนอน
  k.tag('bed');const b0=w-2.15;bx('walnut',b0,.12,6.6,w-.12,.35,8.5);bx('white',b0,.35,6.65,w-.2,.58,8.45);bx('sofa',w-.2,.12,6.4,w-.1,1.2,8.7);
  bx('rug',b0,.58,6.65,b0+.9,.61,8.45);for(const v of [6.8,7.65])bx('white',w-.65,.58,v,w-.25,.72,v+.65);
  bx('walnut',w-.6,.04,5.95,w-.12,.5,6.4);if(!nc)bx('walnut',w-.6,.04,8.75,w-.12,.5,9.2);
  bx('cab',nb+.15,0,5.36,w-1.1,2.4,5.95);
}
function fitout(k){k.use('typ','fit');
  for(const [sx,side,xs] of SHAFTS){for(const x1 of xs)unit(k,sx,x1,side);
    k.tag('shaft').box('wall',sx-.45,0,side*1.12,sx-.38,FH-.22,side*2.45).box('wall',sx+.38,0,side*1.12,sx+.45,FH-.22,side*2.45).box('wall',sx-.45,0,side*2.45,sx+.45,FH-.22,side*2.52);
    k.tag('partition').box('wall',sx-.07,0,side*2.5,sx+.07,FH-.22,side*11.6)}
  for(const x of [-6,6])k.box('wall',x-.07,0,1,x+.07,FH-.22,11.6);
  k.tag('corridor').box('carpet',-19.8,0,-1,19.8,.02,1).box('marble',-1.3,0,-11.4,1.3,.025,-1);
}

/* ---------- ฐาน / สวน / ยอด ---------- */
function podium(k){k.use('st','arch');
  const zones=[[7,11.7],[13,14.9],[16.1,19.7]],sides=[['x',P.z1,P.x0,P.x1,1],['z',P.x0,-10,P.z1,-1],['z',P.x1,-10,P.z1,1],['x',P.z0,-24,24,-1]];
  for(const [ax,c,a,b,s] of sides){const p=face(k,ax,c,s);
    for(const [y0,y1] of zones){k.tag('travertine');p('trav',a,y0,-.35,b,y1,-.12);k.tag('louvrestone');
      for(let y=y0;y<y1-.05;y+=.47){const o=(Math.round(y/.47)%3)*.07;p('trav',a-(ax=='x'?.42:0),y,-.12,b+.42,y+.2,.28+o)}}
    k.tag('travertine');p('trav',a,19.7,-.35,b,ax=='x'&&s>0?21.2:23.1,0)}
  // มุมทึบ
  for(const x of [P.x0,P.x1]){k.box('trav',x+Math.sign(x)*.05,0,P.z0,x-Math.sign(x)*.6,23.1,-10)}
  for(const [a,b] of [[-30,-24],[24,30]])k.box('trav',a,0,P.z0-.05,b,23.1,P.z0+.5);
  k.box('trav',P.x0,21.2,P.z1-.35,-29,23.1,P.z1).box('trav',15,21.2,P.z1-.35,P.x1,23.1,P.z1);
  k.box('trav',P.x0-.05,5.6,P.z0,P.x0+.4,7,P.z1).box('trav',P.x1-.4,5.6,P.z0,P.x1+.05,7,P.z1).box('trav',P.x0,5.6,P.z1-.4,P.x1,7,P.z1+.05).box('trav',P.x0,5.6,P.z0-.05,P.x1,7,P.z0+.4);
  // ชั้นล่าง: เสาหิน + กระจกล็อบบี้
  k.tag('travertine');
  for(let x=-30;x<=30;x+=7.5)k.box('trav',x-.7,0,P.z1-1.1,x+.7,5.6,P.z1);
  for(let z=-10;z<=29;z+=7.8)for(const x of [P.x0,P.x1-1.1])k.box('trav',x,0,z-.7,x+1.1,5.6,z+.7);
  k.tag('lobbyglass');
  for(let i=0;i<8;i++){const a=-29.3+i*7.5,b=a+6.1;k.box('lobby',a,.4,27.5,b,5.6,27.56).box('darkstone',a,0,27.4,b,.4,27.7);for(let j=0;j<=4;j++)k.box('champ',a+j*(b-a)/4-.04,0,27.42,a+j*(b-a)/4+.04,5.6,27.66);k.box('champ',a,3.4,27.42,b,3.48,27.66)}
  for(let z=5.6;z<28;z+=7.8)for(const s of [-1,1]){k.box('lobby',s*28.6,.4,z+.7,s*28.66,5.6,z+7.1).box('darkstone',s*28.5,0,z+.7,s*28.8,.4,z+7.1);for(let j=0;j<=4;j++)k.box('champ',s*28.5,0,z+.7+j*1.6-.04,s*28.74,5.6,z+.7+j*1.6+.04)}
  k.tag('bohwall').box('concL',-29.6,0,-16.6,29.6,5.6,-16.3).box('concL',-29.6,0,-10,-29.3,5.6,5.5).box('concL',29.3,0,-10,29.6,5.6,5.5);
  // กันสาดทางเข้า
  k.tag('canopy');
  k.box('champ',2,4.7,29,20,4.95,32.5);for(let x=2.6;x<20;x+=.6)k.box('bronze',x,4.45,29.2,x+.12,4.7,32.4);
  k.box('champ',-35.4,4.7,2,-30,4.95,22);for(let z=2.6;z<22;z+=.6)k.box('bronze',-35.2,4.45,z,-30.1,4.7,z+.12);
  for(const x of [4,18])k.box('trav',x-.35,0,31.6,x+.35,4.45,32.3);for(const z of [4,20])k.box('trav',-34.8,0,z-.35,-34.1,4.45,z+.35);
  k.use('st','fit').tag('lobby').box('marble',-28,0,3,28,.03,27.4).box('walnut',-7,.03,5,7,4.2,5.3).box('marble',-3,.03,8,3,1.1,9);
  for(const x of [-20,-12,14,22]){k.box('rug',x-2.4,.03,14,x+2.4,.05,19).box('sofa',x-2,.1,14.4,x+2,.45,15.3).box('sofa',x-2,.45,14.4,x+2,.85,14.65).box('sofa',x-1.9,.1,17.8,x-.9,.45,18.7).box('sofa',x+.9,.1,17.8,x+1.9,.45,18.7).box('marble',x-.7,.1,16.2,x+.7,.4,17)}
  // เส้นช่องจอด
  k.use('park','fit').tag('parking');for(let x=-28;x<=19;x+=2.5)for(const [a,b] of [[23.3,28.2],[13,18]])k.box('white',x-.05,0,a,x+.05,.012,b);
}
function deck(k){const y=Y7;k.use('st','arch').tag('deck').slab('timber',P.x0+.4,12.6,P.x1-.4,24,y,y+.12,[]);k.tag('deck').slab('tile',P.x0+.4,P.z0+.4,P.x1-.4,12.6,y,y+.08,[[-7,-11.8,7,-1]]);
  // สระว่ายน้ำไร้ขอบ
  k.tag('pool').box('poolwall',-29,21.2,P.z1-.12,15,23,P.z1+.1).box('poolwall',-29,y,23.8,15,23.0,24.1).box('poolwall',-29.2,y,23.8,-28.9,23.05,P.z1).box('poolwall',14.9,y,23.8,15.2,23.05,P.z1).box('poolfloor',-29,y,24,15,y+.1,28.9);
  k.box('water',-28.9,y+.9,24.05,14.9,y+.98,P.z1-.02);
  const planter=(x0,z0,x1,z1,h=.75)=>{k.tag('planter').box('trav',x0,y,z0,x1,y+h,z1).box('soil',x0+.15,y+h,z0+.15,x1-.15,y+h+.02,z1-.15);
    for(let x=x0+.5;x<x1-.3;x+=.8)for(let z=z0+.5;z<z1-.3;z+=.8)greens.push(['shrub',x+R()*.3,y+h,z+R()*.3,.55+R()*.35])};
  for(const a of [-26,-18.5,-11,-3.5,4,11.5])planter(a,18.2,a+5,20);
  planter(-29.5,14,-28,23.5);planter(17,25.5,29.3,28.4);planter(28,-9,29.4,24);planter(-29.4,-16,-28,12);planter(-27,-16.4,-9,-15);planter(9,-16.4,27,-15);
  for(const a of [-24,-15.5,-8.5,-1.5,6.5,14])greens.push([R()<.35?'palm':'tree',a,y+.6,19.1,.8+R()*.45]);
  for(const q of [[-26,8],[-25,-3],[-24,-13],[25,-13],[26,20],[27,27],[21,27],[25,0],[-28.6,18]])greens.push(['tree',q[0],y+.3,q[1],.7+R()*.4]);
  for(const q of [[22,18],[-22,15.4],[18,15]])greens.push(['palm',q[0],y,q[1],.85+R()*.3]);
  // เตียงริมสระ + ศาลา
  k.tag('lounger');for(let x=-24;x<12;x+=2.6){if(Math.abs((x+24)%10.4)<.1)continue;k.box('timber',x,y+.3,21.3,x+.75,y+.4,23.2);k.hex('white',[[x,y+.4,21.3],[x+.75,y+.4,21.3],[x+.75,y+.4,21.9],[x,y+.4,21.9],[x,y+.95,21.15],[x+.75,y+.95,21.15],[x+.75,y+.5,21.9],[x,y+.5,21.9]]);k.box('white',x+.03,y+.4,21.9,x+.72,y+.48,23.15)}
  k.tag('pavilion');for(const [x0,z0,x1,z1] of [[17,20.6,27.4,25],[-28,-9,-22.5,5]]){k.box('champ',x0,y+3,z0,x1,y+3.25,z1);for(const x of [x0+.4,x1-.4])for(const z of [z0+.4,z1-.4])k.box('bronze',x-.09,y,z-.09,x+.09,y+3,z+.09);k.box('sofa',x0+1,y+.12,z0+.8,x1-1,y+.5,z0+1.7)}
  // ชั้น 7 ใต้ทาวเวอร์
  k.tag('amenity');for(const [a,b] of [[-18,-7.2],[7.2,18]]){k.box('lobby',a,y,9.4,b,YT-1.2,9.46).box('lobby',a,y,-9.5,b,YT-1.2,-9.44)}
  for(const x of [-18,18])k.box('lobby',x-.03,y,-9.5,x+.03,YT-1.2,9.46);k.box('lobby',-7.2,y,9.4,7.2,YT-1.2,9.46);
  k.tag('soffit').box('soffit',-19.95,YT-.75,-11.95,19.95,YT-.5,11.95);
  k.use('st','fit').tag('gym');for(let x=-16;x<-8;x+=2)k.box('dark',x,y,5,x+.8,y+.25,7).box('dark',x,y+.25,5,x+.8,y+1.3,5.2);
}
function crown(k){const y=T1;k.use('st','arch');
  k.tag('greenwall').box('green',-14,y,8.6,14,Y35-1,9).box('green',-14.3,y,-9,-14,Y35-1,9).box('green',14,y,-9,14.3,Y35-1,9).box('concL',-14,y,-9.2,-7,Y35-1,-9).box('concL',7,y,-9.2,14,Y35-1,-9);
  for(let x=-18;x<19;x+=1.5)greens.push(['shrub',x,y+.2,10.6,.9+R()*.4]);for(let z=-10;z<8;z+=1.6)for(const x of [-18.3,18.3])greens.push(['shrub',x,y+.2,z,.9+R()*.4]);
  for(const q of [[-18,6],[-17.5,-10],[-4,10.4],[3,10.4],[9,10.4],[18,10],[18,-9],[13,10.4]])greens.push(['palm',q[0],y,q[1],.5+R()*.12]);
  // ถาดยื่น: ท้องฝ้า เส้นแชมเปญ แถบเทา ราวกระจก
  const ring=(m,x0,z0,x1,z1,y0,y1,t)=>k.box(m,x0,y0,z1-t,x1,y1,z1).box(m,x0,y0,z0,x1,y1,z0+t).box(m,x0,y0,z0,x0+t,y1,z1).box(m,x1-t,y0,z0,x1,y1,z1);
  k.tag('soffit').box('soffit',-23.6,Y35-1.15,-14,23.6,Y35-1.02,17);
  k.tag('crownfascia');ring('champ',-24,-14.4,24,17.4,Y35-1.2,Y35-.85,.45);ring('fascia',-23.8,-14.2,23.8,17.2,Y35-.85,Y35-.45,.3);ring('champ',-23.9,-14.3,23.9,17.3,Y35-.45,Y35-.25,.4);ring('fascia',-23.6,-14,23.6,17,Y35-.25,Y35+1.0,.3);
  rail(k,'x',16.8,-23.4,23.2,Y35+1,.95);rail(k,'x',-13.8,-23.4,23.2,Y35+1,.95);rail(k,'z',-23.4,-13.8,16.8,Y35+1,.95);
  k.tag('deck').slab('timber',-23.2,-13.7,23.2,16.7,Y35,Y35+.1,[[-7,-11.8,7,-1]]);
  k.tag('crownfascia').box('fascia',-23.9,Y35+1.0,9.5,-15.5,Y35+1.7,17.3).box('champ',-24.05,Y35+1.0,9.4,-15.4,Y35+1.14,17.45);rail(k,'x',17.1,-23.7,-15.6,Y35+1.7,.95);rail(k,'z',-23.7,9.6,17.1,Y35+1.7,.95);
  for(const q of [[-21,14.5],[-18,15],[-22,11.4],[-22,-3],[-21,-10],[-3,15.2],[17,14.5],[20,14.8],[20.5,10],[20,-8]])greens.push(['tree',q[0],Y35+(q[0]<-15&&q[1]>9?1.5:.1),q[1],.42+R()*.14]);
  for(let x=-14;x<21;x+=1.4)if(R()<.6)greens.push(['shrub',x,Y35+.3,16,.6+R()*.3]);
  // หลังคาบาง ช่องแสง และกรอบปลายขวา
  k.tag('roof').slab('soffit',-24,-14.4,24,17.4,YR,YR+.25,[[5,5,15,13]]).slab('tile',-24,-14.4,24,17.4,YR+.25,YTOP-.1,[[5,5,15,13]]);
  ring('champ',-24.15,-14.55,24.15,17.55,YR-.02,YR+.3,.5);ring('champ',-24.05,-14.45,24.05,17.45,YR+.5,YTOP,.5);
  for(let x=6.4;x<15;x+=1.6)k.box('champ',x,YR+.1,5,x+.14,YR+.6,13);
  k.box('fascia',23.4,Y35-1.2,17.0,24,YR+.3,17.4).box('champ',24,Y35-1.2,16.9,24.12,YR+.3,17.5).box('fascia',23.4,Y35-1.2,-14.4,24,YR+.3,-14).box('champ',24,Y35-1.2,-14.5,24.12,YR+.3,-13.9);
  for(const [x,z] of [[-16,8],[0,12],[16,0],[-16,-9],[16,-11]])k.tag('column').box('bronze',x-.25,Y35,z-.25,x+.25,YR,z+.25);
  k.tag('skylounge');for(const [a,c,b] of [['x',2,1],['x',-1,0]])if(b)k.box('lobby',-13,Y35+.1,c,13,YR,c+.06);k.box('lobby',-13,Y35+.1,-11.8,-12.94,YR,2).box('lobby',12.94,Y35+.1,-11.8,13,YR,2);
  k.box('walnut',-6,Y35+.1,4,2,Y35+1.2,4.7).box('marble',-6.1,Y35+1.2,3.9,2.1,Y35+1.26,4.8);
  for(const x of [-13,-9,5,9,18])for(const z of [9,13]){if(x==9)continue;k.cyl('marble',[x,Y35+.8,z],[x,Y35+.86,z],.5,14).cyl('dark',[x,Y35+.1,z],[x,Y35+.8,z],.05);for(const a of [-1,1])k.box('sofa',x+a*.95-.28,Y35+.4,z-.28,x+a*.95+.28,Y35+.5,z+.28).box('sofa',x+a*1.2-.04,Y35+.5,z-.28,x+a*1.2+.04,Y35+.95,z+.28).box('dark',x+a*.95-.03,Y35+.1,z-.03,x+a*.95+.03,Y35+.4,z+.03)}
}
export function build(k){typicalFacade(k);towerFins(k);structure(k);fitout(k);podium(k);deck(k);crown(k)}
