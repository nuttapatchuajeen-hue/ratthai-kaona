// สภาพแวดล้อม: ท้องฟ้า ถนน เมือง ต้นไม้ รถ
import * as THREE from 'three';
import {Kit,rng} from './kit.js';
import {material,textures,tex,planes,U} from './materials.js';
import {P,PK} from './dim.js';
export const MOODS={
 day:{sun:[70,62,78],sc:'#ffecd2',si:3.7,top:'#5c93c6',mid:'#bcd2df',hor:'#e6e1d8',glow:'#ffd9a0',env:.85,exp:.92,fog:'#e6e1d8',n:0},
 dusk:{sun:[95,17,45],sc:'#ffb887',si:2.6,top:'#51648f',mid:'#a99aa8',hor:'#dcb9a2',glow:'#c98458',env:.85,exp:1,fog:'#dcb9a2',n:.6},
 night:{sun:[-60,80,70],sc:'#a9bfff',si:1.15,top:'#070c1c',mid:'#141d38',hor:'#262843',glow:'#1c1f36',env:1.1,exp:1.15,fog:'#262843',n:1},
 studio:{sun:[70,75,60],sc:'#ffffff',si:3.1,top:'#d2d2d2',mid:'#d6d6d5',hor:'#dcdcda',glow:'#e6e6e4',env:.6,exp:.9,fog:'#dcdcda',n:0}};
export function sky(){const u={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},hor:{value:new THREE.Color()},glow:{value:new THREE.Color()},sun:{value:new THREE.Vector3()}};
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 d;uniform vec3 top,mid,hor,glow,sun;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.28,h));c=mix(c,top,smoothstep(.2,.95,h));float s=max(dot(n,normalize(sun)),0.);c+=glow*(pow(s,6.)*.35+pow(s,90.)*1.2);gl_FragColor=vec4(c,1.);}'});
  const s=new THREE.Mesh(new THREE.SphereGeometry(1600,32,20),m);s.renderOrder=-10;s.userData.noAO=true;return s}

function leafTex(palm){const r=rng(palm?4:3),c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  if(palm){x.translate(128,0);for(let i=0;i<46;i++){const y=6+i*5.3,l=(i<6?i*12:Math.min(118,118-(i-30)*4));for(const s of [-1,1]){x.strokeStyle=['#5f8a3a','#4b742f','#79a04a'][i%3];x.lineWidth=4;x.beginPath();x.moveTo(0,y);x.quadraticCurveTo(s*l*.6,y+4,s*Math.max(l,14),y+20);x.stroke()}}x.strokeStyle='#8c9a55';x.lineWidth=5;x.beginPath();x.moveTo(0,0);x.lineTo(0,256);x.stroke()}
  else for(let i=0;i<150;i++){const a=r()*6.28,d=Math.sqrt(r())*108,l=10+r()*9;x.save();x.translate(128+Math.cos(a)*d,128+Math.sin(a)*d);x.rotate(r()*6.28);x.fillStyle=['#3f6428','#517a33','#66923f','#345522','#7da650'][r()*5|0];x.beginPath();x.ellipse(0,0,l,l*.42,0,0,7);x.fill();x.restore()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function quads(list){const p=[],n=[],u=[],ix=[];for(const q of list){const o=p.length/3;q.c.forEach((v,i)=>{p.push(...v);n.push(...(q.n));u.push(...[[0,0],[1,0],[1,1],[0,1]][i])});ix.push(o,o+1,o+2,o,o+2,o+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g}
function foliage(blobs,n,size,seed){const r=rng(seed),L=[];const A=new THREE.Vector3(),B=new THREE.Vector3(),N=new THREE.Vector3();
  for(let i=0;i<n;i++){const b=blobs[i%blobs.length],t=r()*6.28,ph=Math.acos(2*r()-1),q=.55+.45*Math.sqrt(r());N.set(Math.sin(ph)*Math.cos(t),Math.cos(ph),Math.sin(ph)*Math.sin(t));
    const c=[b[0]+N.x*b[3]*q,b[1]+N.y*b[3]*q*.8,b[2]+N.z*b[3]*q];A.set(r()-.5,r()-.5,r()-.5).normalize();B.set(r()-.5,r()-.5,r()-.5).cross(A).normalize();const s=size*(.7+r()*.6)/2;
    const v=(a,d)=>[c[0]+A.x*a*s+B.x*d*s,c[1]+A.y*a*s+B.y*d*s,c[2]+A.z*a*s+B.z*d*s];const nn=N.clone().add(new THREE.Vector3(0,.35,0)).normalize();L.push({c:[v(-1,-1),v(1,-1),v(1,1),v(-1,1)],n:[nn.x,nn.y,nn.z]})}
  return quads(L)}
function palmGeo(){const L=[],r=rng(8);for(let i=0;i<17;i++){const a=i*2.4,up=.55+r()*.75,len=2.7+r()*.6;let p=[0,5.6,0],pit=up;const w=.62,sx=-Math.sin(a)*w,sz=Math.cos(a)*w;
    for(let k=0;k<4;k++){const q=[p[0]+Math.cos(a)*Math.cos(pit)*len/4,p[1]+Math.sin(pit)*len/4,p[2]+Math.sin(a)*Math.cos(pit)*len/4];L.push({c:[[p[0]-sx,p[1],p[2]-sz],[p[0]+sx,p[1],p[2]+sz],[q[0]+sx,q[1],q[2]+sz],[q[0]-sx,q[1],q[2]-sz]],n:[Math.cos(a)*.4,.9,Math.sin(a)*.4],v:k});p=q;pit-=.62}}
  const g=quads(L),u=g.attributes.uv;L.forEach((q,i)=>{for(let j=0;j<4;j++)u.setY(i*4+j,1-(q.v+(j>1?1:0))/4)});return g}
export function plants(list,clip){const G=new THREE.Group(),bark=new THREE.MeshStandardMaterial({color:'#6b5643',roughness:1,clippingPlanes:clip?planes:null});
  const lm=t=>new THREE.MeshStandardMaterial({map:t,alphaTest:.45,side:THREE.DoubleSide,roughness:.85,clippingPlanes:clip?planes:null});
  const tk=(f)=>{const k=new Kit();f(k);return k.geo([...k.b.values()][0])};
  const kinds={tree:[foliage([[0,4.6,0,1.7],[1.5,3.9,.4,1.3],[-1.3,4,.7,1.35],[.2,3.8,-1.5,1.3],[-.5,5.6,-.3,1.1]],340,1.25,5),tk(k=>{k.cyl('b',[0,0,0],[.1,2.6,0],.16,8,0,.11);for(const q of [[1.3,3.8,.4],[-1.1,3.9,.6],[.1,3.7,-1.3],[0,4.8,0]])k.cyl('b',[.1,2.4,0],q,.08,6,0,.03)}),lm(leafTex())],
   shrub:[foliage([[0,.35,0,.62]],34,.72,6),null,lm(leafTex())],palm:[palmGeo(),tk(k=>{k.cyl('b',[0,0,0],[.12,2.8,0],.17,9,0,.13);k.cyl('b',[.12,2.8,0],[0,5.7,0],.13,9,0,.1)}),lm(leafTex(true))]};
  const r=rng(77),o=new THREE.Object3D(),col=new THREE.Color();
  for(const kd in kinds){const it=list.filter(q=>q[0]==kd);if(!it.length)continue;const [lg,tg,m]=kinds[kd];
    const a=new THREE.InstancedMesh(lg,m,it.length),b=tg&&new THREE.InstancedMesh(tg,bark,it.length);
    it.forEach((q,i)=>{o.position.set(q[1],q[2],q[3]);o.rotation.y=r()*6.28;o.scale.setScalar(q[4]);o.updateMatrix();a.setMatrixAt(i,o.matrix);b&&b.setMatrixAt(i,o.matrix);const v=.8+r()*.4;a.setColorAt(i,col.setRGB(v*(.95+r()*.15),v,v*.92))});
    a.castShadow=true;a.receiveShadow=true;a.userData.noAO=true;a.userData.plant=true;G.add(a);if(b){b.castShadow=true;b.userData.plant=true;G.add(b)}}
  return G}

function carGeo(){const k=new Kit(),pr=(m,a,b,w0,w1)=>k.hex(m,[[a[0],a[4],-w0],[a[1],a[4],-w0],[a[1],a[4],w0],[a[0],a[4],w0],[a[2],a[5],-w1],[a[3],a[5],-w1],[a[3],a[5],w1],[a[2],a[5],w1]]);
  pr('paint',[-2.25,2.25,-2.28,2.2,.28,.62],0,.88,.9);pr('paint',[-2.28,2.2,-2.1,2.0,.62,.92],0,.9,.82);pr('glass',[-1.85,1.05,-1.2,.35,.92,1.38],0,.8,.62);pr('paint',[-1.25,.4,-1.2,.33,1.38,1.44],0,.64,.6);
  for(const x of [-1.4,1.4])for(const z of [-.82,.82]){k.cyl('tyre',[x,.33,z-.11],[x,.33,z+.11],.33,16);k.cyl('rim',[x,.33,z-.125],[x,.33,z+.125],.2,12)}
  k.box('tail',-2.29,.62,-.78,-2.22,.76,-.45).box('tail',-2.29,.62,.45,-2.22,.76,.78).box('head',2.12,.58,-.78,2.23,.72,-.42).box('head',2.12,.58,.42,2.23,.72,.78);return k}
export function cars(){const k=carGeo(),G=new THREE.Group(),r=rng(12),L=[];const cs=['#e8e8e6','#1b1c1f','#7b8084','#b9bcbe','#4a4640','#6e1d1b','#26374d'];
  PK.forEach(y=>{for(let i=0;i<19;i++)for(const z of [25.7,15.5])if(r()<.72&&Math.abs((-26.75+i*2.5+28)%8)>.9)L.push({x:-26.75+i*2.5,y,z,a:r()<.5?Math.PI/2:-Math.PI/2,c:cs[r()*cs.length|0],p:1})});
  const lane=[[37.4,1],[40.8,1],[46.6,-1],[50,-1]];lane.forEach(([z,d])=>{for(let i=0;i<9;i++)L.push({x:-150+i*34+r()*16,y:.02,z,a:d>0?0:Math.PI,c:r()<.32?'taxi':cs[r()*cs.length|0],v:d*(7+r()*1.5)})});
  const M={paint:new THREE.MeshPhysicalMaterial({roughness:.35,metalness:.35,clearcoat:1,clearcoatRoughness:.08,clippingPlanes:planes}),glass:material('site','dark'),tyre:new THREE.MeshStandardMaterial({color:'#141414',roughness:.9,clippingPlanes:planes}),rim:material('site','steel'),tail:new THREE.MeshStandardMaterial({color:'#a01812',emissive:'#ff2a18',emissiveIntensity:.3,clippingPlanes:planes}),head:new THREE.MeshStandardMaterial({color:'#fff',emissive:'#fff2d0',emissiveIntensity:.3,clippingPlanes:planes})};
  M.glass.roughness=.06;const ms=[],o=new THREE.Object3D(),c=new THREE.Color();
  for(const [q,b] of k.b){const n=q.split('|')[2],m=new THREE.InstancedMesh(k.geo(b),M[n],L.length);m.castShadow=n=='paint';m.frustumCulled=false;ms.push(m);G.add(m);if(n=='paint')L.forEach((l,i)=>m.setColorAt(i,c.set(l.c=='taxi'?'#e8b90c':l.c)))}
  // หลังคา/แถบเขียวแท็กซี่
  const tx=L.filter(l=>l.c=='taxi'),tk=new Kit();tk.box('g',-2.27,.3,-.905,2.22,.64,.905);const tg=new THREE.InstancedMesh(tk.geo([...tk.b.values()][0]),new THREE.MeshStandardMaterial({color:'#12803c',roughness:.35,metalness:.2,clippingPlanes:planes}),Math.max(1,tx.length));tg.frustumCulled=false;G.add(tg);
  const place=all=>{L.forEach((l,i)=>{if(!all&&l.p)return;o.position.set(l.x,l.y,l.z);o.rotation.set(0,l.a,0);o.updateMatrix();ms.forEach(m=>m.setMatrixAt(i,o.matrix))});tx.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);o.rotation.set(0,l.a,0);o.updateMatrix();tg.setMatrixAt(i,o.matrix)});ms.forEach(m=>m.instanceMatrix.needsUpdate=true);tg.instanceMatrix.needsUpdate=true};place(true);
  G.userData={step:dt=>{L.forEach(l=>{if(!l.v)return;l.x+=l.v*dt;if(l.x>160)l.x=-160;if(l.x<-160)l.x=160});place()},mats:M};return G}

export function site(){const G=new THREE.Group(),t=textures(),r=rng(21),mats={};
  const gm=(n,o)=>mats[n]=new THREE.MeshStandardMaterial({roughness:.95,...o});
  gm('pave',{map:t.pave});gm('asphalt',{map:t.asphalt,color:'#ffffff',roughness:.85});gm('grass',{map:t.green,color:'#ffffff'});gm('line',{color:'#e9e6dd'});gm('kerb',{color:'#c9c4bb'});gm('kerbr',{color:'#b3392c'});gm('pole',{color:'#aaa59b'});gm('wire',{color:'#22201f'});gm('land',{color:'#a7a69c'});
  const k=new Kit();const b=(...a)=>k.box(...a);
  // พื้นดินแผ่นเดียว (โปร่งได้ตอนดูใต้ดิน)
  b('land',-1200,-.4,-1200,1200,-.12,1200);b('pave',-37.5,-.12,-26,40,0,33.6);b('asphalt',-1200,-.12,35.6,1200,-.02,52.2);b('asphalt',-54,-.12,-900,-39.5,-.015,35.6);
  b('kerb',-37.5,-.12,33.6,1200,.12,35.6);b('kerb',-39.5,-.12,-900,-37.5,.12,34);b('kerb',-1200,-.12,33.6,-54,.12,35.6);b('kerb',-1200,-.12,52.2,1200,.12,56);
  for(let x=-34;x<40;x+=2)b((x/2)%2?'kerbr':'line',x,-.1,35.6,x+2,.13,35.72);
  b('grass',-1200,-.05,43.1,1200,.28,44.3);for(let x=-400;x<400;x+=6){b('line',x,-.02,39,x+2.6,-.008,39.14);b('line',x,-.02,48.2,x+2.6,-.008,48.34)}for(let z=-300;z<32;z+=6)b('line',-46.8,-.015,z,-46.66,-.006,z+2.6);
  for(let i=0;i<9;i++)b('line',-37+i*0,-.02,0,-37,0,0);for(let i=0;i<12;i++)b('line',-53+i*1.15,-.014,30,-52.4+i*1.15,-.005,33.4);
  b('grass',30.6,0,-16,39,.35,24);b('grass',-37,0,-24,-31,.35,0);
  // เสาไฟฟ้าและสายไฟริมถนน
  for(let x=-187.4;x<=200;x+=40){k.cyl('pole',[x,0,33],[x,11.5,33],.2,10,0,.13);b('pole',x-1.2,10,32.93,x+1.2,10.15,33.07);b('pole',x-.9,8.6,32.93,x+.9,8.72,33.07);
    for(const [a,y] of [[-1.1,10.3],[0,10.3],[1.1,10.3],[-.8,8.8],[.8,8.8]]){const p=[];for(let i=0;i<=8;i++){const s=i/8;p.push([x+a*.2+s*40,y-Math.sin(s*Math.PI)*.75,33+a*.55])}for(let i=0;i<8;i++)k.cyl('wire',p[i],p[i+1],.02,4,0,.02,false)}}
  for(let x=-90;x<=110;x+=28){k.cyl('pole',[x,0,43.7],[x,8.5,43.7],.1,8,0,.06);for(const s of [-1,1]){k.cyl('pole',[x,8.4,43.7],[x,9,43.7+s*2.6],.05,6);k.box('lampS',x-.12,8.96,43.7+s*2.2,x+.12,9.04,43.7+s*3)}}
  mats.lampS=new THREE.MeshStandardMaterial({color:'#eee',emissive:'#ffd9a0',emissiveIntensity:0});
  for(const [q,bf] of k.b){const n=q.split('|')[2],m=new THREE.Mesh(k.geo(bf),mats[n]);m.receiveShadow=true;m.castShadow=n=='pole';m.name=n;G.add(m)}
  // เมืองรอบ ๆ
  const cv=(lit)=>{const q=rng(44),c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle=lit?'#000':'#ddd6ca';x.fillRect(0,0,512,512);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const on=q()<.38;x.fillStyle=lit?(on?['#ffcf87','#ffe3b4','#d8e4ff'][q()*3|0]:'#000'):['#5c6c78','#6d7c86','#4d5b66'][q()*3|0];x.fillRect(i*64+9,j*64+14,46,34);if(!lit){x.fillStyle='rgba(0,0,0,.16)';x.fillRect(i*64,j*64+58,64,6)}}return c};
  const cm=tex(cv(0),26),ce=tex(cv(1),26),city=['#ffffff','#d9d6d2','#c5cdd3','#e6d8c4'].map(c=>new THREE.MeshStandardMaterial({color:c,map:cm,emissiveMap:ce,emissive:'#ffffff',emissiveIntensity:0,roughness:.8}));
  const ck=new Kit();for(let i=0;i<520;i++){const a=r()*6.283,d=85+Math.pow(r(),.8)*700,x=Math.cos(a)*d,z=Math.sin(a)*d,w=9+r()*13,e=9+r()*13;
    if((z+e>30&&z-e<60)||(x+w>-58&&x-w<-34)||(Math.abs(x)<56&&z<45&&z>-42))continue;let h=r()<.66?7+r()*18:28+r()*95;if(d<250)h=Math.min(h,8+r()*12);else if(d<380)h=Math.min(h,48);
    for(const q of [2.214,-1.163])if(d<560&&Math.cos(a-q)>.9)h=Math.min(h,4+(i%5)); // เปิดมุมกล้องหลักให้เห็นตึก
    const m='c'+(r()*4|0);ck.box(m,x-w,-.2,z-e,x+w,h,z+e);if(h>30)ck.box(m,x-w*.4,h,z-e*.4,x+w*.4,h+5,z+e*.4)}
  const cg=new THREE.Group();for(const [q,bf] of ck.b){for(let i=0;i<bf.p.length/3;i++)if(Math.abs(bf.n[i*3+1])>.5)bf.u[i*2]=bf.u[i*2+1]=0;const m=new THREE.Mesh(ck.geo(bf),city[+q.split('|')[2][1]]);m.receiveShadow=true;m.userData.noAO=true;cg.add(m)}G.add(cg);
  const tl=[];for(let x=-150;x<180;x+=8.5){tl.push(['tree',x+r()*2,0,58+r()*5,1.1+r()*.6]);if(x<-58||x>44)tl.push(['tree',x,0,28+r()*4,1+r()*.6])}for(let z=-120;z<20;z+=8)tl.push(['tree',-34.5+r()*2,.2,z<-24||z>-2?z-24:z,.9+r()*.5],['tree',-59-r()*4,0,z,1.1+r()*.6]);
  for(let z=-14;z<24;z+=6)tl.push([r()<.4?'palm':'tree',34.5+r()*2,.3,z,.9+r()*.5]);for(let i=0;i<70;i++)tl.push(['tree',-32+r()*76,0,-28-r()*14,.9+r()*.7]);for(let x=-140;x<160;x+=1.5)tl.push(['shrub',x,.25,43.7,.62]);for(let z=-15;z<23;z+=1.4)tl.push(['shrub',31.4,.3,z,.9]);
  const pl=plants(tl);G.add(pl);const cr=cars();G.add(cr);
  G.userData={mats,city,cg,cars:cr,pl};return G}
