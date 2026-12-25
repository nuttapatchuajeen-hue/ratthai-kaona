// เครื่องมือปั้นรูปทรง: รวมชิ้นส่วนตามวัสดุเป็นก้อนเดียว (วาดเร็ว) แต่ยังจำได้ว่าชิ้นไหนคืออะไร (กดดูข้อมูลได้)
import * as THREE from 'three';
const V=(a)=>new THREE.Vector3(a[0],a[1],a[2]);
export class Kit{
  constructor(){this.b=new Map();this.set='st';this.layer='arch';this.t=null}
  use(set,layer){this.set=set;this.layer=layer;this.t=null;return this}
  tag(t){this.t=t;return this}
  buf(mat){const k=this.set+'|'+this.layer+'|'+mat;let b=this.b.get(k);
    if(!b){b={p:[],n:[],u:[],i:[],r:[]};this.b.set(k,b)}
    if(!this.hold)b.r.push([b.i.length,this.t]);return b}
  // c = 8 มุม: ล่าง 0-3, บน 4-7
  hex(mat,c){const b=this.buf(mat);
    for(const f of [[0,1,2,3],[7,6,5,4],[3,2,6,7],[1,0,4,5],[2,1,5,6],[0,3,7,4]]){
      const [A,B,C]=[c[f[0]],c[f[1]],c[f[2]]];
      const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],X=C[0]-A[0],Y=C[1]-A[1],Z=C[2]-A[2];
      let nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      const o=b.p.length/3,ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
      for(const j of f){const q=c[j];b.p.push(q[0],q[1],q[2]);b.n.push(nx,ny,nz);
        if(ay>=ax&&ay>=az)b.u.push(q[0],q[2]);else if(ax>az)b.u.push(q[2],q[1]);else b.u.push(q[0],q[1])}
      b.i.push(o,o+1,o+2,o,o+2,o+3)}
    return this}
  box(mat,x0,y0,z0,x1,y1,z1){
    if(x0>x1)[x0,x1]=[x1,x0];if(y0>y1)[y0,y1]=[y1,y0];if(z0>z1)[z0,z1]=[z1,z0];
    return this.hex(mat,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]])}
  cyl(mat,a,c,r,seg=8,len=0,r2=r,caps=true){
    const b=this.buf(mat),A=V(a),D=V(c).sub(A),L=D.length();D.normalize();
    const P=Math.abs(D.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
    const U=new THREE.Vector3().crossVectors(P,D).normalize(),W=new THREE.Vector3().crossVectors(D,U);
    const o=b.p.length/3;
    for(let i=0;i<=seg;i++){const t=i/seg*Math.PI*2,cx=Math.cos(t),s=Math.sin(t);
      const n=[U.x*cx+W.x*s,U.y*cx+W.y*s,U.z*cx+W.z*s];
      for(const e of [0,1]){const R=e?r2:r;b.p.push(a[0]+D.x*L*e+n[0]*R,a[1]+D.y*L*e+n[1]*R,a[2]+D.z*L*e+n[2]*R);b.n.push(...n);b.u.push(len+L*e,i/seg)}
      if(i<seg){const q=o+i*2;b.i.push(q,q+2,q+3,q,q+3,q+1)}}
    if(caps)for(const e of [0,1]){const R=e?r2:r,m=b.p.length/3,s=e?1:-1;
      b.p.push(a[0]+D.x*L*e,a[1]+D.y*L*e,a[2]+D.z*L*e);b.n.push(D.x*s,D.y*s,D.z*s);b.u.push(len+L*e,0);
      for(let i=0;i<=seg;i++){const t=i/seg*Math.PI*2,cx=Math.cos(t),q=Math.sin(t);
        b.p.push(a[0]+D.x*L*e+(U.x*cx+W.x*q)*R,a[1]+D.y*L*e+(U.y*cx+W.y*q)*R,a[2]+D.z*L*e+(U.z*cx+W.z*q)*R);
        b.n.push(D.x*s,D.y*s,D.z*s);b.u.push(len+L*e,0);
        if(i<seg)e?b.i.push(m,m+1+i,m+2+i):b.i.push(m,m+2+i,m+1+i)}}
    return this}
  ball(mat,c,r,len=0){const b=this.buf(mat),o=b.p.length/3,S=8,H=5;
    for(let j=0;j<=H;j++)for(let i=0;i<=S;i++){const v=j/H*Math.PI,u=i/S*Math.PI*2,n=[Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u)];
      b.p.push(c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r);b.n.push(...n);b.u.push(len,0);
      if(i<S&&j<H){const q=o+j*(S+1)+i;b.i.push(q,q+1,q+S+2,q,q+S+2,q+S+1)}}
    return this}
  // ท่อเดินตามจุด pts, UV.x = ระยะทางสะสม (ใช้ทำแสงไหลตามทิศน้ำ/ไฟ)
  pipe(mat,pts,r,seg=8){this.buf(mat);this.hold=true;let L=0;
    for(let i=1;i<pts.length;i++){const a=pts[i-1],c=pts[i],d=Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2]);if(d<1e-4)continue;
      this.cyl(mat,a,c,r,seg,L,r,i==1||i==pts.length-1);L+=d;if(i<pts.length-1)this.ball(mat,c,r*1.18,L)}
    this.hold=false;return this}
  // พื้นที่มีช่องเปิด holes=[[x0,z0,x1,z1]]
  slab(mat,x0,z0,x1,z1,y0,y1,holes=[]){
    const xs=[...new Set([x0,x1,...holes.flatMap(h=>[h[0],h[2]])])].filter(v=>v>=x0&&v<=x1).sort((a,b)=>a-b);
    const zs=[...new Set([z0,z1,...holes.flatMap(h=>[h[1],h[3]])])].filter(v=>v>=z0&&v<=z1).sort((a,b)=>a-b);
    for(let j=0;j<zs.length-1;j++){let s=null;const zc=(zs[j]+zs[j+1])/2;
      for(let i=0;i<xs.length-1;i++){const xc=(xs[i]+xs[i+1])/2;
        const h=holes.some(q=>xc>q[0]&&xc<q[2]&&zc>q[1]&&zc<q[3]);
        if(!h&&s===null)s=xs[i];
        if(h&&s!==null){this.box(mat,s,y0,zs[j],xs[i],y1,zs[j+1]);s=null}}
      if(s!==null)this.box(mat,s,y0,zs[j],x1,y1,zs[j+1])}
    return this}
  geo(b){const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
    g.setIndex(b.i);g.userData.r=b.r;return g}
}
// หาว่าสามเหลี่ยมที่กดอยู่ในชิ้นไหน
export function part(g,face){const r=g.userData.r,k=face*3;let a=0,b=r.length-1;
  while(a<b){const m=(a+b+1)>>1;r[m][0]<=k?a=m:b=m-1}
  return {tag:r[a][1],from:r[a][0],to:a+1<r.length?r[a+1][0]:g.index.count}}
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
