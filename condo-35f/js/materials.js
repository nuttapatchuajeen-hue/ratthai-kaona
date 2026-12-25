import * as THREE from 'three';
import {rng} from './kit.js';
export const U={time:{value:0},flow:{value:0},night:{value:0},fat:{value:0},poche:{value:new THREE.Color('#A35236')}};
const pl=()=>[new THREE.Plane(new THREE.Vector3(0,-1,0),999),new THREE.Plane(new THREE.Vector3(0,0,-1),999)];
export const planes=pl(),planesM=pl();   // ระนาบตัด: อาคาร / งานระบบ (ตัดสูงกว่า จึงเห็นท่อเหนือฝ้า)
const C=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
export const tex=(c,m,srgb=true)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/m,1/m);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
const noise=(x,w,h,n,a,r)=>{for(let i=0;i<n;i++){const v=r()<.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${r()*a})`;const s=1+r()*3;x.fillRect(r()*w,r()*h,s,s)}};
const wrapStroke=(x,w,h,f)=>{for(const a of [-w,0,w])for(const b of [-h,0,h]){x.save();x.translate(a,b);f();x.restore()}};
function T(){const r=rng(9),o={};
  o.trav=tex(C(1024,1024,(x,w,h)=>{x.fillStyle='#c9ab85';x.fillRect(0,0,w,h);
    for(let i=0;i<520;i++){const y=r()*h,l=80+r()*500,q=r()*w,c=r()<.5?'150,115,78':'236,214,184';x.fillStyle=`rgba(${c},${.05+r()*.13})`;for(const d of [0,-w])x.fillRect(q+d,y,l,1+r()*7)}
    for(let i=0;i<700;i++){x.fillStyle=`rgba(96,70,46,${.15+r()*.3})`;x.fillRect(r()*w,r()*h,2+r()*14,1+r()*2)}noise(x,w,h,6000,.06,r);
    x.strokeStyle='rgba(80,58,38,.5)';x.lineWidth=3;for(let j=0;j<4;j++){x.strokeRect(-5,j*256,w+10,256);for(let i=0;i<2;i++){x.beginPath();x.moveTo(i*512+(j%2)*256,j*256);x.lineTo(i*512+(j%2)*256,j*256+256);x.stroke()}}}),4.8);
  o.conc=tex(C(512,512,(x,w,h)=>{x.fillStyle='#a9a7a2';x.fillRect(0,0,w,h);for(let i=0;i<160;i++){const g=r()*70,q=r()*w,y=r()*h;wrapStroke(x,w,h,()=>{const G=x.createRadialGradient(q,y,0,q,y,g+4);const v=r()<.5?90:210;G.addColorStop(0,`rgba(${v},${v},${v},.07)`);G.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=G;x.fillRect(q-g-4,y-g-4,g*2+8,g*2+8)})}noise(x,w,h,5000,.07,r)}),3);
  o.wood=tex(C(1024,1024,(x,w,h)=>{const P=['#7b4f33','#6c432a','#85583a','#744a30','#5f3a25'];const a=64,L=256;x.fillStyle='#50301f';x.fillRect(0,0,w,h);
    for(let j=-6;j<22;j++)for(let i=-3;i<6;i++){for(const v of [0,1]){x.save();const X=i*L*1+j*a,Y=j*a-i*0;x.translate(((X%w)+w)%w,Y);const n=(i*7+j*13+v*5+700)%5;x.fillStyle=P[n];if(v){x.translate(0,a);x.fillRect(1,1,a-2,L-2)}else x.fillRect(1,1,L-2,a-2);x.globalAlpha=.16;x.fillStyle='#2a150a';for(let q=0;q<9;q++)v?x.fillRect(r()*a,2,1.5,L-4):x.fillRect(2,r()*a,L-4,1.5);x.restore()}}}),2);
  o.marble=tex(C(1024,1024,(x,w,h)=>{x.fillStyle='#e9e4dc';x.fillRect(0,0,w,h);for(let i=0;i<30;i++){let q=r()*w,y=r()*h;const p=[[q,y]];for(let j=0;j<26;j++){q+=12+r()*24;y+=(r()-.32)*42;p.push([q,y])}const lw=r()<.25?7:1.5,al=.12+r()*.25;wrapStroke(x,w,h,()=>{x.strokeStyle=`rgba(125,104,84,${al})`;x.lineWidth=lw;x.beginPath();p.forEach((a,k)=>k?x.lineTo(...a):x.moveTo(...a));x.stroke()})}}),3);
  o.timber=tex(C(512,512,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=['#a58a6c','#9a7f62','#ad9377','#93795c'][i%4];x.fillRect(0,i*64,w,62);x.fillStyle='rgba(60,40,24,.12)';for(let q=0;q<14;q++)x.fillRect(0,i*64+r()*60,w,1);x.fillStyle='#4b3a2a';x.fillRect(0,i*64+61,w,3)}}),1.2);
  o.tile=tex(C(256,256,(x,w,h)=>{x.fillStyle='#b9b2a6';x.fillRect(0,0,w,h);noise(x,w,h,900,.08,r);x.strokeStyle='rgba(70,62,52,.5)';x.lineWidth=2;x.strokeRect(0,0,w,h)}),.9);
  o.green=tex(C(512,512,(x,w,h)=>{x.fillStyle='#1f3316';x.fillRect(0,0,w,h);for(let i=0;i<3800;i++){const q=r()*w,y=r()*h,l=4+r()*12;x.fillStyle=['#2e4a1f','#3d6128','#4f7a34','#27401b','#6a9145'][r()*5|0];x.beginPath();x.ellipse(q,y,l,l*.4,r()*6,0,7);x.fill()}}),2.6);
  o.asphalt=tex(C(512,512,(x,w,h)=>{x.fillStyle='#4c4b4b';x.fillRect(0,0,w,h);noise(x,w,h,16000,.13,r)}),5);
  o.pave=tex(C(512,512,(x,w,h)=>{x.fillStyle='#a19a90';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=140+r()*34;x.fillStyle=`rgb(${v},${v*.96},${v*.9})`;x.fillRect(i*64+1,j*64+1,62,62)}noise(x,w,h,5000,.07,r)}),3.2);
  return o}
let tx;
// ชนิดวัสดุ: [สี, ความหยาบ, โลหะ, ลาย, อื่น ๆ]
const D={
 glass:['#8fa6b5',.05,.92,0,{opacity:.8,transparent:true,envMapIntensity:1.35}],clear:['#bcd3d6',.05,.2,0,{opacity:.28,transparent:true,depthWrite:false,envMapIntensity:1.5}],lobby:['#5d6a70',.05,.7,0,{opacity:.6,transparent:true,envMapIntensity:1.2}],
 frame:['#3b3632',.4,.75],spandrel:['#5a6770',.18,.8],champ:['#dccbb0',.38,.5],bronze:['#7d6d5c',.42,.6],dark:['#1d1e20',.4,.4],fascia:['#5d5a57',.5,.45],soffit:['#54483d',.5,.45],
 conc:['#ffffff',.9,0,'conc',{solid:1}],concL:['#e3e0da',.9,0,'conc',{solid:1}],steel:['#a8abad',.32,.9],door:['#8d3b2a',.6,.1],trav:['#ffffff',.72,0,'trav',{solid:1}],darkstone:['#26272a',.2,.2],
 marble:['#ffffff',.22,0,'marble'],walnut:['#5b3925',.5,0],wood:['#ffffff',.42,0,'wood'],wall:['#e9e4da',.92,0,0,{solid:1}],cab:['#a39585',.55,0],white:['#f3f1ec',.4,0],mirror:['#dfe6e8',.03,1],sofa:['#d8cdbb',.95,0],rug:['#c9bca6',1,0],carpet:['#7a6c5e',1,0],
 timber:['#ffffff',.75,0,'timber'],tile:['#ffffff',.8,0,'tile'],soilbed:['#3a2c20',1,0],poolwall:['#39444a',.35,.1],poolfloor:['#1f8a93',.5,0],water:['#2f8a96',.04,.35,0,{opacity:.78,transparent:true,envMapIntensity:1.4}],green:['#ffffff',.95,0,'green'],
 cold:['#1f7fe0',.4,.1,0,{flow:1}],hot:['#ff6a3d',.4,.1,0,{flow:1}],valve:['#d8b23c',.35,.6],meter:['#22344a',.4,.3],blue:['#1c5fae',.45,.3],tank:['#3b9bf0',.3,0,0,{opacity:.42,transparent:true,depthWrite:false}],
 soil:['#8a5a34',.55,0,0,{flow:1}],waste:['#2f9a78',.5,0,0,{flow:1}],vent:['#c9c6bd',.6,0,0,{flow:.6}],sewer:['#77716a',.9,0],rain:['#49c3d6',.45,0,0,{flow:1}],wtank:['#4f8f6a',.4,0,0,{opacity:.42,transparent:true,depthWrite:false}],rtank:['#49c3d6',.4,0,0,{opacity:.4,transparent:true,depthWrite:false}],
 fire:['#d8261c',.4,.15,0,{flow:.7}],head:['#e9d9a6',.3,.8],firebox:['#c71f17',.4,.2],ftank:['#e2473b',.4,0,0,{opacity:.4,transparent:true,depthWrite:false}],redm:['#b7201a',.45,.3],
 power:['#f2a900',.45,.1,0,{flow:1.4}],hv:['#e0531f',.5,.1,0,{flow:1.4}],emer:['#ff5f8a',.45,.1,0,{flow:1}],comm:['#8d5cf0',.5,0,0,{flow:1}],earth:['#4fb04a',.4,.4,0,{flow:0}],gray:['#8f969b',.45,.45],lamp:['#fff0c8',.4,0,0,{emissive:'#ffd890',emissiveIntensity:2.2}],tray:['#b5babd',.35,.8],coil:['#a3361f',.5,.1],green2:['#3d6b4e',.5,.2],
 duct:['#b9c2c6',.35,.75],refrig:['#c9793d',.35,.7,0,{flow:.8}]};
const MEP=new Set(['water','drain','fire','elec','hvac']);
export function material(layer,name,fk=1){tx??=T();
  if(name=='soil'&&layer=='arch')name='soilbed';
  const d=D[name];if(!d)throw Error('ไม่มีวัสดุ '+name);const e={...(d[4]||{})},flow=e.flow,solid=e.solid;delete e.flow;delete e.solid;
  const m=new THREE.MeshStandardMaterial({color:d[0],roughness:d[1],metalness:d[2],side:solid?THREE.DoubleSide:THREE.FrontSide,clippingPlanes:MEP.has(layer)?planesM:planes,clipShadows:true,...e});
  if(solid)m.shadowSide=THREE.FrontSide;
  if(d[3]){m.map=tx[d[3]];if(['trav','conc','timber','green'].includes(d[3])){m.bumpMap=tx[d[3]];m.bumpScale=d[3]=='green'?4:1.2}}
  if(MEP.has(layer)&&!e.transparent){m.emissive=new THREE.Color(d[0]);m.emissiveIntensity=name=='lamp'?2.2:.22}
  if(flow!==undefined||solid){m.defines={...(m.defines||{}),USE_UV:''};
    m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uF=U.flow;s.uniforms.uP=U.poche;s.uniforms.uK=U.fat;
      if(flow!==undefined)s.vertexShader='uniform float uK;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*uK*'+fk.toFixed(1)+';');
      s.fragmentShader='uniform float uT,uF;uniform vec3 uP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
       (flow?`float fl=fract(vUv.x/3.1-uT*${(flow*.55).toFixed(2)});outgoingLight+=(diffuse*1.1+.35)*uF*smoothstep(.72,.96,fl)*(1.-smoothstep(.96,1.,fl));\n`:'')+
       (solid?'if(!gl_FrontFacing)outgoingLight=uP*.55;\n':'')+'#include <opaque_fragment>')};
    m.customProgramCacheKey=()=>'c'+fk+(flow??'')+(solid??'')}
  m.userData={name,layer,color:m.color.clone(),map:m.map,rough:m.roughness,metal:m.metalness,op:m.opacity,tr:m.transparent,dw:m.depthWrite};
  return m}
export const textures=()=>tx??=T();
