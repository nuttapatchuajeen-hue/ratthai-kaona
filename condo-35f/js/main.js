import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Kit,part,rng} from './kit.js';
import {FH,NT,YT,Y7,Y34,Y35,YTOP,PK,levelY} from './dim.js';
import {build,panels,greens} from './building.js';
import {mep} from './mep.js';
import {material,planes,planesM,U} from './materials.js';
import {site,sky,plants,MOODS} from './site.js';
import {INFO} from './info.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const stage=$('#stage'),cv=$('#gl'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}
catch(e){stage.classList.add('nogl');throw e}
const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
const soft=/swiftshader|basic render|llvmpipe/i.test(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):''),small=Math.min(innerWidth,innerHeight)<600;
const Q={ao:!small&&!soft,pr:Math.min(devicePixelRatio,small?1.75:2)};
const qs=new URLSearchParams(location.search);if(qs.has('ao'))Q.ao=qs.get('ao')=='1';
renderer.setPixelRatio(Q.pr);renderer.localClippingEnabled=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,1,3500);scene.fog=new THREE.Fog('#d9dbd8',230,780);
const sun=new THREE.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?2048:4096);
Object.assign(sun.shadow.camera,{left:-85,right:85,top:95,bottom:-75,near:10,far:420});sun.shadow.bias=-.0004;sun.shadow.normalBias=.09;scene.add(sun,sun.target);sun.target.position.set(0,45,0);
const hemi=new THREE.HemisphereLight('#fff3e2','#a08a70',.35);scene.add(hemi);
const dome=sky();scene.add(dome);

/* ---------- ประกอบโมเดล ---------- */
const kit=new Kit();build(kit);mep(kit);
const LAYERS=['arch','fit','struct','water','drain','fire','elec','hvac'],groups={},mats=[],pick=[];
for(const l of LAYERS){groups[l]=new THREE.Group();scene.add(groups[l])}
const M4=new THREE.Matrix4();let tris=0;
for(const [key,b] of kit.b){const [set,layer,mat]=key.split('|'),g=kit.geo(b),m=material(layer,mat,mat=='earth'?.6:set=='st'?2:.7);mats.push(m);
  const n=set=='typ'?NT:set=='park'?PK.length:0;let o;tris+=b.i.length/3*(n||1);
  if(n){o=new THREE.InstancedMesh(g,m,n);for(let i=0;i<n;i++)o.setMatrixAt(i,M4.makeTranslation(0,set=='typ'?YT+i*FH:PK[i],0));o.computeBoundingSphere()}else o=new THREE.Mesh(g,m);
  o.userData={set,layer};o.castShadow=o.receiveShadow=true;if(m.transparent&&mat!='glass')o.castShadow=false;if(mat=='water')o.castShadow=false;
  groups[layer].add(o);pick.push(o)}
const env=site();scene.add(env);
const garden=plants(greens,true);groups.arch.add(garden);
// ม่านและไฟในห้อง
const cur=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({color:'#e9e2d4',roughness:1,side:THREE.DoubleSide,clippingPlanes:planes}),panels.length*NT);
const glow=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({clippingPlanes:planes,side:THREE.DoubleSide,fog:false}),panels.length*NT);
{const r=rng(5),o=new THREE.Object3D(),c=new THREE.Color();let i=0,j=0;
 for(let f=0;f<NT;f++)for(const p of panels){const w=p.b-p.a,y=YT+f*FH,mid=(p.a+p.b)/2,H=2.55,uid=Math.round((mid+30)/6)*7+(p.ax=='x'?p.s:p.s*3)+f*131,lr=rng(uid)();
  const put=(m,k,d,s,off)=>{const q=p.c-p.s*d;p.ax=='x'?o.position.set(mid+off,y+H/2+.03,q):o.position.set(q,y+H/2+.03,mid+off);o.rotation.set(0,p.ax=='x'?0:Math.PI/2,0);o.scale.set(s,H,1);o.updateMatrix();m.setMatrixAt(k,o.matrix)};
  if(r()<.5){const s=w*(.25+r()*.7);put(cur,i,.2,s,(w-s)/2*(r()<.5?1:-1));const v=.75+r()*.25;cur.setColorAt(i++,c.setRGB(v,v*.97,v*.92))}
  if(lr<.46){put(glow,j,1.1,w,0);const v=.7+lr*2.6;glow.setColorAt(j++,lr<.05?c.setRGB(v*.8,v*.95,v*1.3):c.setRGB(v*1.5,v*.93,v*.45))}}
 cur.count=i;glow.count=j;groups.arch.add(cur,glow)}
// ตัวลิฟต์
const cabs=[[-2.6,-2.5],[-2.6,-4.95],[2.6,-2.5],[2.6,-4.95]].map(([x,z],i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(2,2.4,2),material('struct','champ'));m.position.set(x,30+i*17,z);groups.struct.add(m);return m});
const hl=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:'#ff5a2a',transparent:true,opacity:.6,depthTest:false,side:THREE.DoubleSide,clippingPlanes:planesM}));hl.renderOrder=99;hl.visible=false;hl.userData.noAO=true;hl.frustumCulled=false;scene.add(hl);

/* ---------- ภาพหลังกล้อง ---------- */
const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:soft?0:4}),comp=new EffectComposer(renderer,rt);
comp.addPass(new RenderPass(scene,cam));const ao=new GTAOPass(scene,cam,4,4);ao.enabled=Q.ao;ao.blendIntensity=.9;
ao.updateGtaoMaterial({radius:2.2,distanceExponent:1.4,thickness:3,scale:1.15,samples:12,distanceFallOff:1,screenSpaceRadius:false});ao.normalMaterial.clippingPlanes=planes;
const ov=ao.overrideVisibility.bind(ao);ao.overrideVisibility=()=>{ov();scene.traverse(o=>{if(o.isMesh&&(o.userData.noAO||o.material.depthWrite===false))o.visible=false})};
comp.addPass(ao);comp.addPass(new OutputPass());

/* ---------- แสงและบรรยากาศ ---------- */
const pm=new THREE.PMREMGenerator(renderer),envS=new THREE.Scene(),dome2=sky();dome2.material=dome.material;envS.add(dome2);
const envCity=new THREE.MeshBasicMaterial({color:'#8d8f90'}),envG=new THREE.MeshBasicMaterial({color:'#77736a'});
{const r=rng(3);for(let i=0;i<46;i++){const a=i/46*6.283,h=30+r()*150,m=new THREE.Mesh(new THREE.BoxGeometry(50+r()*40,h,30),envCity);m.position.set(Math.cos(a)*560,h/2-55,Math.sin(a)*560);m.lookAt(0,h/2-55,0);envS.add(m)}
 const g=new THREE.Mesh(new THREE.CircleGeometry(1500,40),envG);g.rotation.x=-Math.PI/2;g.position.y=-55;envS.add(g)}
let mood='',envRT;
function setMood(n){if(mood==n)return;mood=n;const m=MOODS[n],u=dome.material.uniforms;
  for(const k of ['top','mid','hor','glow'])u[k].value.set(m[k]);u.sun.value.set(...m.sun).normalize();
  envCity.color.set(m.fog).multiplyScalar(n=='night'?.5:.55);envG.color.set(m.fog).multiplyScalar(n=='night'?.35:.42);
  const old=envRT;envRT=pm.fromScene(envS,0,1,3000);scene.environment=envRT.texture;old&&old.dispose();scene.environmentIntensity=m.env;
  scene.fog.color.set(m.fog);renderer.toneMappingExposure=m.exp;sun.color.set(m.sc);sun.intensity=m.si;sun.position.set(...m.sun).normalize().multiplyScalar(210).add(sun.target.position);hemi.intensity=n=='night'?.12:.55;
  glow.material.color.setScalar(m.n?m.n*1.25:1);for(const c of env.userData.city)c.emissiveIntensity=m.n*.4;env.userData.mats.lampS.emissiveIntensity=m.n*5;
  const cm=env.userData.cars.userData.mats;cm.head.emissiveIntensity=.3+m.n*6;cm.tail.emissiveIntensity=.3+m.n*3;
  for(const q of mats){const w={soffit:.34,lobby:.5,trav:.05,champ:.05,water:.25,timber:.1}[q.userData.name];if(w&&q.userData.layer=='arch'){q.emissive.set(q.userData.name=='water'?'#2fb7c4':'#ffb866');q.emissiveIntensity=w*m.n}}
  renderer.shadowMap.needsUpdate=true;dirty=true}

/* ---------- สถานะ ---------- */
const S={layers:new Set(['arch','fit','struct']),ghost:false,clay:false,mood:'day',floor:36,depth:100,flow:false,levels:false,tags:true,step:0};
let dirty=true,explore=false;
function apply(){
  const mepOn=['water','drain','fire','elec','hvac'].some(l=>S.layers.has(l)),gh=S.ghost;
  setMood(S.clay?'studio':S.mood);
  for(const l of LAYERS)groups[l].visible=S.layers.has(l)||(gh&&(l=='arch'||l=='struct'));
  for(const m of mats){const u=m.userData,g=gh&&((u.layer=='arch')||(u.layer=='fit')||(u.layer=='struct'&&mepOn)),cl=S.clay&&(u.layer=='arch'||u.layer=='struct'||u.layer=='fit');
    const map=cl?null:u.map;if(m.map!==map){m.map=map;m.needsUpdate=true}
    m.color.copy(u.color);if(cl)m.color.set(u.name=='glass'?'#bdbdbd':u.name=='water'?'#cfcfcf':'#d2d1cf');
    m.roughness=cl?.92:u.rough;m.metalness=cl?0:u.metal;
    const tr=g||(cl?false:u.tr),op=g?(u.layer=='struct'?.085:u.name=='champ'?.05:u.name=='clear'?.02:.028):(cl&&!(u.name=='clear')?1:u.op);
    if(m.transparent!==tr){m.transparent=tr;m.needsUpdate=true}m.opacity=op;m.depthWrite=g?false:(cl?true:u.dw)}
  for(const l of LAYERS)if(!A.includes(l))for(const o of groups[l].children){const m=o.material;o.renderOrder=gh?(m.userData.tr?4:5):0;const t=gh||m.userData.tr;if(m.transparent!==t){m.transparent=t;m.needsUpdate=true}}
  for(const l of ['arch','fit','struct'])for(const o of groups[l].children){if(o.userData.cs===undefined)o.userData.cs=o.castShadow;o.castShadow=o.userData.cs&&!(gh&&(l!='struct'||mepOn))}
  garden.visible=!gh;cur.visible=!gh&&!S.clay;glow.visible=!gh&&!S.clay&&MOODS[S.mood].n>0;
  garden.children.forEach(o=>{if(!o.material.map)return;o.material.userData.m??=o.material.color.clone();o.material.color.set(S.clay?'#e6ebe2':'#fff');o.material.emissive.set(S.clay?'#767873':'#000')});
  env.userData.cg.visible=env.userData.pl.visible=env.userData.cars.visible=!S.clay&&!gh;
  for(const [n,m] of Object.entries(env.userData.mats)){m.userData.c??=m.color.clone();m.color.copy(m.userData.c);if(m.map!==undefined){m.userData.t??=m.map||0;const t=S.clay?null:(m.userData.t||null);if(m.map!==t){m.map=t;m.needsUpdate=true}}
    if(S.clay)m.color.set('#cfcfcd');if(m.transparent!==gh){m.transparent=gh;m.needsUpdate=true}m.opacity=gh?(n=='land'?.0:.16):1;m.depthWrite=!gh}
  cabs.forEach(c=>c.visible=gh);
  const f=S.floor,y=f>35?999:levelY(f)+2,ym=f>35?999:levelY(f)+2.85,z=S.depth>=100?999:-17+S.depth/100*46;
  planes[0].constant=y;planesM[0].constant=ym;planes[1].constant=planesM[1].constant=z;
  U.flow.value=S.flow?1:0;renderer.shadowMap.needsUpdate=true;ao.blendIntensity=gh?.35:.9;hl.visible=false;$('#card').hidden=true;labels();dirty=true}

/* ---------- ป้ายกำกับ ---------- */
const TAGS=[['water',[12,-2.8,21.3],'ถังเก็บน้ำใต้ดิน'],['water',[11,2.2,-13],'ปั๊มสูบน้ำขึ้นยอด'],['water',[-10.7,Y34+3.7,3],'ถังน้ำชั้น 34'],['water',[-3.35,levelY(25)+3.4,-10.3],'วาล์วลดแรงดัน'],['water',[-3.35,levelY(16)+3.4,-9],'วาล์วลดแรงดัน'],['water',[27,-1.4,40],'ท่อประปาใต้ถนน'],
 ['drain',[-16,-3,21.3],'บ่อบำบัดน้ำเสีย'],['drain',[-8.4,12,-8],'ท่อลงรวม'],['drain',[-12.2,70,1.6],'ท่อโสโครก น้ำทิ้ง และอากาศ'],['drain',[-26.5,-2.7,43],'ท่อระบายสาธารณะ'],['drain',[0,-3,21.3],'บ่อหน่วงน้ำฝน'],
 ['fire',[24,-3,21.3],'ถังน้ำดับเพลิง'],['fire',[22.5,1.5,-13.5],'ปั๊มดับเพลิง'],['fire',[6.55,85,-1.5],'ท่อยืนในบันไดหนีไฟ'],
 ['elec',[-27.4,10.2,33],'ไฟแรงสูงจากเสา'],['elec',[-27.4,9,-11],'หม้อแปลง'],['elec',[-17.4,8.9,-13.8],'เครื่องปั่นไฟสำรอง'],['elec',[3.4,72,-10.9],'รางไฟหลักขึ้นตึก'],['elec',[23.6,YTOP+1,17],'เสาล่อฟ้า'],
 ['hvac',[10.2,Y34+2,0],'ชุดระบายความร้อน'],['hvac',[-5.4,60,-10.5],'ท่ออัดอากาศบันไดหนีไฟ'],
 ['struct',[-6,-40,-6],'เสาเข็มเจาะ'],['struct',[0,60,-11],'แกนคอนกรีต'],['struct',[19.3,YT-1,3],'คานถ่ายแรง'],['struct',[22,Y35-.7,11],'โครงเหล็กยื่น']];
const LV=[[1,'ล็อบบี้'],[2,'จอดรถ 2–6'],[7,'สระและส่วนกลาง'],[8,'ห้องพัก 8–33'],[20,''],[33,''],[34,'งานระบบ'],[35,'สกายเลานจ์']];
let lab=[];const box=$('#labels');
function labels(){box.textContent='';lab=[];const add=(p,h,c)=>{const e=document.createElement('div');e.className='lb '+c;e.innerHTML=h;box.append(e);lab.push({p:new THREE.Vector3(...p),e,w:0})};
  if(S.ghost&&S.tags)for(const [l,p,t] of TAGS)if(S.layers.has(l)&&(l!='struct'||![...S.layers].some(q=>['water','drain','fire','elec','hvac'].includes(q))))add(p,`<b>${t}</b>`,l);
  if(S.levels)for(const [f,t] of LV)add([P7(f),levelY(f),f<=7?29:12.5],`<i>+${levelY(f).toFixed(2)}</i> ชั้น ${f}${t?' · '+t:''}`,'lv')}
const P7=f=>f<=7?31:f==35?25:21.6;
const v3=new THREE.Vector3();
function placeLabels(){const W=stage.clientWidth,H=stage.clientHeight,used=[];for(const l of lab){v3.copy(l.p).project(cam);const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H;l.w||=l.e.offsetWidth;
  let hide=v3.z>1||x<4||x>W-4||y<56||y>H-10;const left=x+l.w+22>W,a=left?x-l.w-16:x,b=left?x:x+l.w+16;
  if(!hide)hide=used.some(u=>a<u[1]&&b>u[0]&&Math.abs(y-u[2])<27);if(!hide)used.push([a,b,y]);
  l.e.style.transform=`translate(${x}px,${y}px)`;l.e.classList.toggle('l',left);l.e.style.visibility=hide?'hidden':''}}

/* ---------- เรื่องเล่าตามการเลื่อน ---------- */
const A=['arch','fit','struct'],STEPS=[
 {p:[-150,62,200],t:[2,62,0],s:{layers:A}},
 {p:[-58,21,84],t:[2,14,10],s:{layers:A}},
 {p:[-46,79,58],t:[-5,71,2],s:{layers:A}},
 {p:[-66,136,76],t:[0,113,0],s:{layers:A,mood:'dusk'}},
 {p:[-190,64,240],t:[2,33,0],s:{layers:['struct'],ghost:true}},
 {p:[170,82,226],t:[2,57,2],s:{layers:['water'],ghost:true,flow:true}},
 {p:[-150,36,190],t:[-2,46,4],s:{layers:['drain'],ghost:true,flow:true}},
 {p:[-190,74,-180],t:[0,57,0],s:{layers:['elec'],ghost:true,flow:true}},
 {p:[-36,levelY(20)+50,50],t:[1,levelY(20)-1,.5],s:{layers:[...A,'water','drain','fire','elec','hvac'],floor:20,flow:true}}];
const secs=$$('.step'),ctl=new OrbitControls(cam,cv);ctl.enabled=false;ctl.enableDamping=true;ctl.dampingFactor=.07;ctl.maxDistance=420;ctl.minDistance=4;ctl.zoomToCursor=true;ctl.addEventListener('change',()=>dirty=true);
let yaw=0,yawT=0,cp=new THREE.Vector3(...STEPS[0].p),ct=new THREE.Vector3(...STEPS[0].t),tp=cp.clone(),tt=ct.clone(),cur0=-1;
const fit=()=>{const a=cam.aspect;return a<1?Math.min(2.1,1.16/Math.pow(a,.72)):a<1.4?1.15:1};
function storyTarget(){const H=innerHeight;let i=0;const mid=H*.5;secs.forEach((s,k)=>{if(s.getBoundingClientRect().top<mid)i=k});
  const r=secs[i].getBoundingClientRect(),q=(mid-r.top)/r.height,n=Math.min(i+1,STEPS.length-1),e=THREE.MathUtils.smoothstep(q,.62,1.0)*.5+0,a=STEPS[i],b=STEPS[n],pr=STEPS[Math.max(i-1,0)],e0=(1-THREE.MathUtils.smoothstep(q,0,.38))*.5;
  tp.set(...a.p);tt.set(...a.t);if(e>0){tp.lerp(v3.set(...b.p),e);tt.lerp(v3.set(...b.t),e)}else if(i&&e0>0){tp.lerp(v3.set(...pr.p),e0);tt.lerp(v3.set(...pr.t),e0)}
  if(i!=cur0){cur0=i;yawT=0;Object.assign(S,{ghost:false,clay:false,mood:'day',floor:36,depth:100,flow:false,levels:false,tags:true},a.s,{layers:new Set(a.s.layers),step:i});offset();apply();secs.forEach((s,k)=>s.classList.toggle('on',k==i))}}
function offset(){const w=stage.clientWidth,h=stage.clientHeight;let x=0,y=0;if(w>900){x=explore?-.09*w:-.17*w;y=explore?0:-26}else y=explore?.1*h:cur0<=0?.03*h:.17*h;cam.setViewOffset(w,h,x,y,w,h)}
function size(){const w=stage.clientWidth,h=stage.clientHeight;cam.aspect=w/h;renderer.setPixelRatio(Q.pr);renderer.setSize(w,h,false);comp.setPixelRatio(Q.pr);comp.setSize(w,h);offset();cam.updateProjectionMatrix();lab.forEach(l=>l.w=0);dirty=true}
new ResizeObserver(size).observe(stage);

/* ---------- วนวาดภาพ ---------- */
let last=performance.now(),vis=true,slow=0,fly=null;
new IntersectionObserver(e=>{vis=e[0].isIntersecting;dirty=true}).observe(stage);
function draw(){scene.fog.near=Math.max(230,cam.position.distanceTo(sun.target.position)+15);scene.fog.far=scene.fog.near+560;U.fat.value=S.ghost?Math.min(.2,Math.max(0,cam.position.distanceTo(explore?ctl.target:ct)-30)*.00068):0;comp.render();placeLabels()}
function tick(now){if(qs.has('still'))return;requestAnimationFrame(tick);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;if(!explore&&!vis)return;
  if(explore){if(fly){fly.k=Math.min(1,fly.k+dt/1.1);const e=1-Math.pow(1-fly.k,3);cam.position.lerpVectors(fly.a,fly.b,e);ctl.target.lerpVectors(fly.c,fly.d,e);dirty=true;if(fly.k==1)fly=null}ctl.update()}
  else{storyTarget();const k=reduce?1:1-Math.exp(-dt*4.2);yaw+=(yawT-yaw)*k;
    if(cp.distanceToSquared(tp)>1e-4||ct.distanceToSquared(tt)>1e-4||Math.abs(yaw-yawT)>1e-4||dirty){cp.lerp(tp,k);ct.lerp(tt,k);v3.copy(cp).sub(ct).multiplyScalar(cur0==8?Math.min(fit(),1.7):fit()).applyAxisAngle(cam.up,yaw).add(ct);cam.position.copy(v3);cam.lookAt(ct);dirty=true}}
  if(!reduce){if(S.flow){U.time.value+=dt;dirty=true}
    if(S.ghost){cabs.forEach((c,i)=>c.position.y=8.4+(Math.sin(now/1000*(.11+i*.025)+i*1.9)*.5+.5)*95);dirty=true}
    if(env.userData.cars.visible&&(cur0<4||explore)&&Q.pr>=1&&!soft){env.userData.cars.userData.step(dt);dirty=true}}
  if(!dirty)return;dirty=false;draw();
  // เครื่องช้า: ลดเงาละเอียดก่อน แล้วค่อยลดความคมชัด
  if(raw>.045&&raw<.5&&!document.hidden)slow++;else slow=Math.max(0,slow-.5);
  if(slow>40){slow=0;if(ao.enabled)ao.enabled=false;else if(Q.pr>1){Q.pr=Math.max(1,Q.pr-.35);size()}}}
// ลากหมุนระหว่างอ่านเรื่อง
let drag=null;cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw:yawT,t:e.timeStamp}});
addEventListener('pointermove',e=>{if(drag&&!explore){yawT=drag.yaw-(e.clientX-drag.x)*.006;dirty=true}});
addEventListener('pointerup',e=>{const d=drag;drag=null;if(d&&explore&&e.target==cv&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)hit(e)});addEventListener('pointercancel',()=>drag=null);

/* ---------- กดดูชิ้นส่วน ---------- */
const rc=new THREE.Raycaster(),LN={arch:'สถาปัตยกรรม',fit:'ภายในห้อง',struct:'โครงสร้าง',water:'ประปา',drain:'ระบายน้ำ',fire:'ดับเพลิง',elec:'ไฟฟ้า',hvac:'ปรับอากาศ'};
function floorOf(y){let f=1;for(let i=1;i<=35;i++)if(y>=levelY(i)-.45)f=i;return f}
function hit(e){const r=cv.getBoundingClientRect();rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
  const hs=rc.intersectObjects(pick.filter(o=>o.parent.visible&&!(o.material.opacity<.1)),false).filter(h=>{const p=h.object.material.clippingPlanes;return p.every(q=>q.distanceToPoint(h.point)>0)});
  // งานระบบมาก่อน ถ้าอยู่หลังกระจกหรือผิวไม่เกิน 1.2 ม.
  let h=hs[0];const c=$('#card');if(!h){c.hidden=true;hl.visible=false;dirty=true;return}
  const m=hs.find(q=>q.distance<h.distance+1.2&&['water','drain','fire','elec','hvac'].includes(q.object.userData.layer));if(m)h=m;
  const o=h.object,pt=part(o.geometry,h.faceIndex),i=INFO[pt.tag]||[LN[o.userData.layer],''];
  const g=new THREE.BufferGeometry();g.setAttribute('position',o.geometry.attributes.position);g.setIndex([...o.geometry.index.array.slice(pt.from,pt.to)]);hl.geometry.dispose();hl.geometry=g;
  hl.matrixAutoUpdate=false;if(o.isInstancedMesh)o.getMatrixAt(h.instanceId,hl.matrix);else hl.matrix.identity();hl.matrixWorldNeedsUpdate=true;hl.visible=true;dirty=true;
  const f=h.point.y<-.3?'ใต้ดิน':'ชั้น '+floorOf(h.point.y);
  c.hidden=false;$('#c-t').textContent=i[0];$('#c-m').textContent=`${LN[o.userData.layer]} · ${f} · ระดับ ${h.point.y>=0?'+':'−'}${Math.abs(h.point.y).toFixed(1)} ม.`;$('#c-d').textContent=i[1];$('#c-d').hidden=!i[1]}
$('#c-x').onclick=()=>{$('#card').hidden=true;hl.visible=false;dirty=true};

/* ---------- แผงสำรวจ ---------- */
const VIEWS={ทั้งตึก:[[-150,56,200],[2,58,0]],ทางเข้า:[[-52,9,74],[0,9,12]],สระ:[[-44,40,58],[0,23,14]],ยอดตึก:[[-60,132,70],[0,114,0]],ด้านหลัง:[[95,64,-220],[0,57,0]],ใต้ดิน:[[-70,-14,95],[0,-8,5]]};
const PRE={water:['water'],drain:['drain'],elec:['elec'],fire:['fire'],hvac:['hvac'],struct:['struct']};
function go(p,t){const d=v3.set(...p).sub(new THREE.Vector3(...t)).multiplyScalar(fit());fly={k:reduce?.999:0,a:cam.position.clone(),b:new THREE.Vector3(...t).add(d),c:ctl.target.clone(),d:new THREE.Vector3(...t)}}
function sync(){$$('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',S.layers.has(b.dataset.layer)));$$('[data-mood]').forEach(b=>b.setAttribute('aria-pressed',!S.clay&&S.mood==b.dataset.mood));
  $('#t-ghost').setAttribute('aria-pressed',S.ghost);$('#t-clay').setAttribute('aria-pressed',S.clay);$('#t-flow').setAttribute('aria-pressed',S.flow);$('#t-lv').setAttribute('aria-pressed',S.levels);
  $('#r-f').value=S.floor;$('#o-f').textContent=S.floor>35?'ไม่ตัด':'ชั้น '+S.floor;$('#r-d').value=S.depth;$('#o-d').textContent=S.depth>=100?'ไม่ผ่า':S.depth+'%'}
const upd=()=>{apply();sync()};
$$('[data-layer]').forEach(b=>b.onclick=()=>{const l=b.dataset.layer;S.layers.has(l)?S.layers.delete(l):S.layers.add(l);
  if(PRE[l]&&l!='struct'&&S.layers.has(l)&&!S.ghost&&S.floor>35&&S.depth>=100){S.ghost=true;S.flow=true}upd()});
$$('[data-mood]').forEach(b=>b.onclick=()=>{S.mood=b.dataset.mood;S.clay=false;upd()});
$('#t-ghost').onclick=()=>{S.ghost=!S.ghost;upd()};$('#t-clay').onclick=()=>{S.clay=!S.clay;upd()};$('#t-flow').onclick=()=>{S.flow=!S.flow;upd()};$('#t-lv').onclick=()=>{S.levels=!S.levels;upd()};
$('#r-f').oninput=e=>{S.floor=+e.target.value;upd()};$('#r-d').oninput=e=>{S.depth=+e.target.value;upd()};
$('#r-f').onchange=()=>{if(S.floor<36){const y=levelY(S.floor),l=S.floor<=7;go(l?[-48,y+62,78]:[-27,y+38,39],[l?0:1,y-1,l?5:.5])}};
const vb=$('#views');for(const n in VIEWS){const b=document.createElement('button');b.textContent=n;b.onclick=()=>{if(n=='ใต้ดิน'&&!S.ghost){S.ghost=true;upd()}go(...VIEWS[n])};vb.append(b)}
$('#reset').onclick=()=>{Object.assign(S,{layers:new Set(A),ghost:false,clay:false,mood:'day',floor:36,depth:100,flow:false,levels:false});upd();go(...VIEWS['ทั้งตึก'])};
$('#fold').onclick=()=>{const c=$('#panel').classList.toggle('min');$('#fold').setAttribute('aria-expanded',!c)};
let y0=0,opener;
function open(ev){if(explore)return;opener=ev?.currentTarget;y0=scrollY;explore=true;document.documentElement.classList.add('explore');ctl.target.copy(ct);ctl.enabled=true;yaw=yawT=0;if(small)$('#panel').classList.add('min');$('#fold').setAttribute('aria-expanded',!small);size();sync();
  $$('main>*:not(#story),header,footer,.steps').forEach(e=>e.inert=true);$('#close').focus({preventScroll:true})}
function close(){if(!explore)return;explore=false;fly=null;document.documentElement.classList.remove('explore');ctl.enabled=false;cur0=-1;$$('[inert]').forEach(e=>e.inert=false);scrollTo({top:y0,behavior:'instant'});cp.copy(tp);ct.copy(tt);size();opener?.focus({preventScroll:true})}
$$('[data-open]').forEach(b=>b.onclick=open);$('#close').onclick=close;addEventListener('keydown',e=>{if(e.key=='Escape')close()});

size();storyTarget();cp.copy(tp);ct.copy(tt);
renderer.compile(scene,cam);requestAnimationFrame(t=>{last=t;tick(t);stage.classList.add('ready')});
// ใช้ทดสอบ: วาดภาพนิ่งตามสถานะที่กำหนด
window.CONDO={S,upd,cam,ctl,tris,renderer,scene,open,close,go,still(p,t){fly=null;if(p){cam.position.set(...p);ctl.target.set(...t);cam.lookAt(ctl.target)}cam.updateMatrixWorld();draw()},step(i){secs[i].scrollIntoView({block:'center',behavior:'instant'});storyTarget();cp.copy(tp);ct.copy(tt);v3.copy(cp).sub(ct).multiplyScalar(fit()).add(ct);cam.position.copy(v3);cam.lookAt(ct);cam.updateMatrixWorld();draw()}};
