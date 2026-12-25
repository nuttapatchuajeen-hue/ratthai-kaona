(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const c=$('.cmp');c.querySelector('input').addEventListener('input',e=>c.style.setProperty('--x',e.target.value+'%'));
// แกลเลอรี: จอกว้างเลื่อนลงแล้วภาพเดินไปด้านข้าง จอแคบเลื่อนลงตามปกติ
const sec=$('#rooms'),tr=$('.track'),bar=$('.map i'),mq=matchMedia('(min-width:901px) and (prefers-reduced-motion:no-preference)');let max=0;
const size=()=>{if(mq.matches){max=Math.max(0,tr.scrollWidth-innerWidth);sec.style.height=max+innerHeight+'px'}else{max=0;sec.style.height='';tr.style.transform=''}move()};
const move=()=>{if(!max)return;const p=Math.min(1,Math.max(0,-sec.getBoundingClientRect().top/max));tr.style.transform=`translate3d(${-p*max}px,0,0)`;bar.style.transform=`scaleX(${p})`};
addEventListener('scroll',move,{passive:true});addEventListener('resize',size);addEventListener('load',size);mq.addEventListener('change',size);document.fonts?.ready.then(size);size();
const go=id=>{const e=document.getElementById(id);if(!max){e.scrollIntoView({behavior:'smooth',block:'center'});return}
  const x=e.offsetLeft-(innerWidth-e.offsetWidth)/2;scrollTo({top:sec.offsetTop+Math.min(max,Math.max(0,x)),behavior:'smooth'})};
$$('.rm').forEach(g=>{g.setAttribute('tabindex',0);g.setAttribute('role','button');g.setAttribute('aria-label','ดูภาพ'+g.querySelector('text').textContent);g.onclick=()=>go(g.dataset.go);g.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();go(g.dataset.go)}}});
$$('.sw button').forEach(b=>b.onclick=()=>{const i=$('#r-liv img');$$('.sw button').forEach(q=>q.setAttribute('aria-pressed',q==b));const n=new Image();n.onload=()=>{i.src=n.src};n.src=`img/${b.dataset.img}.webp`});
})();
