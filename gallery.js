const gallery=document.querySelector('.gallery');
const globe=gallery.querySelector('canvas');
const orbit=gallery.querySelector('.orbit');
const context=globe.getContext('2d');
const pictures=[
  ['guitar','老谢弹唱'],['band','老谢和乐队'],['dudu','嘟嘟'],['axiang','阿香的火锅店'],
  ['crowd','音乐节现场'],['stage','舞台灯光'],['south','回到南方'],['portrait','大冰的小屋老谢']
];
const orbitCards=pictures.map(([file,title])=>{
  const btn=document.createElement('button');btn.type='button';btn.setAttribute('aria-label','放大'+title);
  const img=new Image();img.src='cartoon-'+file+'.webp';img.alt=title;
  btn.append(img);orbit.append(btn);
  btn.onclick=()=>{
    if(performance.now()<preventOpen)return;
    opener=btn;document.querySelector('#dialog-title').textContent=title;
    document.querySelector('#dialog-category').textContent='现场影像';
    document.querySelector('#dialog-description').textContent='';
    dialogMedia.replaceChildren(img.cloneNode());dialog.showModal();
  };
  return btn;
});
const ring=document.createElement('div');
ring.className='title-ring';ring.setAttribute('aria-hidden','true');
const letters=Array.from('现场影像 · 老谢和乐队 · ');
const ringLetters=letters.map(character=>{const letter=document.createElement('span');letter.textContent=character;ring.append(letter);return letter;});
gallery.insertBefore(ring,orbit);
const newsText='《回到南方》 2011　 •　《回家的路》 2014　 •　《风吹花落》 2017　 •　《四十快到》 2019　 •　《嘟嘟》 2023　 •　 大冰的小屋重庆分舵　观音桥店 · 十八梯店　 •　 ';
gallery.querySelectorAll('.ticker span').forEach(s=>s.textContent=newsText.repeat(2));
let azimuth=.3, incline=.10, orbitDrag, preventOpen=0, animation=0, last=0;
function drawGlobe(time){
  animation=0;
  if(gallery.hidden){last=0;return;}
  const w=gallery.clientWidth,h=gallery.clientHeight;
  const dpi=Math.min(window.devicePixelRatio||1,2);
  if(globe.width!==Math.round(w*dpi)||globe.height!==Math.round(h*dpi)){globe.width=Math.round(w*dpi);globe.height=Math.round(h*dpi);}
  if(!orbitDrag&&!dialog.open&&!reduced.matches)azimuth+=Math.min(time-(last||time),50)*.00008;
  last=time;
  const r=Math.min(w*.26,h*.335);
  context.setTransform(dpi,0,0,dpi,0,0);context.clearRect(0,0,w,h);
  function point(lat,lon){
    const x=Math.cos(lat)*Math.sin(lon+azimuth),z=Math.cos(lat)*Math.cos(lon+azimuth),y=Math.sin(lat);
    return [x,y*Math.cos(incline)-z*Math.sin(incline),z*Math.cos(incline)+y*Math.sin(incline)];
  }
  function wire(sample,segments){
    context.beginPath();
    for(let i=0;i<=segments;i++){
      const [x,y]=sample(i/segments);const X=w/2+x*r,Y=h/2+y*r;
      if(i===0)context.moveTo(X,Y);else context.lineTo(X,Y);
    }context.stroke();
  }
  context.strokeStyle='rgba(218,218,210,.52)';context.lineWidth=.68;
  for(let n=0;n<22;n++)wire(t=>point((t-.5)*Math.PI,n*Math.PI/11),64);
  for(let n=-4;n<=4;n++)wire(t=>point(n*Math.PI/10,t*2*Math.PI),90);
  ringLetters.forEach((letter,i)=>{
    const phase=azimuth+i*2*Math.PI/ringLetters.length;
    const front=Math.cos(phase);
    letter.style.transform='translate(-50%,-50%) translate('+Math.sin(phase)*r*1.08+'px,'+(-front*r*.09)+'px) scaleX('+Math.cos(phase)+')';
    letter.style.opacity=String(.6+.38*front);
    letter.style.zIndex=String(Math.round(20+front*10));
  });
  orbitCards.forEach((card,i)=>{
    const lat=Math.asin(1-2*(i+.5)/orbitCards.length);
    const [x,y,z]=point(lat,i*2.4);
    const scale=.79+z*.19;
    card.style.width=Math.min(w*.20,165)*scale+'px';
    card.style.transform='translate(-50%,-50%) translate('+x*r*1.72+'px,'+y*r*1.37+'px) perspective(600px) rotateY('+(-x*44)+'deg) rotateX('+(y*19)+'deg)';
    card.style.opacity=String(.66+.30*z);card.style.zIndex=String(Math.round(10+8*z));
  });
  if(!reduced.matches)animation=requestAnimationFrame(drawGlobe);
}
function refreshGallery(){
  document.body.classList.toggle('at-gallery',!gallery.hidden);
  if(!gallery.hidden&&!animation)animation=requestAnimationFrame(drawGlobe);
}
window.addEventListener('lx-page',refreshGallery);new ResizeObserver(refreshGallery).observe(gallery);refreshGallery();
orbit.onpointerdown=e=>{orbitDrag={id:e.pointerId,x:e.clientX,y:e.clientY,a:azimuth,b:incline};};
orbit.onpointermove=e=>{
  if(!orbitDrag||e.pointerId!==orbitDrag.id)return;
  const dx=e.clientX-orbitDrag.x,dy=e.clientY-orbitDrag.y;
  if(Math.abs(dx)+Math.abs(dy)>5){preventOpen=performance.now()+350;orbit.classList.add('moving');orbit.setPointerCapture(e.pointerId);}
  azimuth=orbitDrag.a+dx*.006;incline=Math.max(-1.15,Math.min(1.15,orbitDrag.b+dy*.004));refreshGallery();
};
window.addEventListener('pointerup',()=>{orbitDrag=null;orbit.classList.remove('moving');});
window.addEventListener('pointercancel',()=>{orbitDrag=null;orbit.classList.remove('moving');});

for(const image of document.querySelectorAll('[data-page="music"] figure img,[data-page="live"] .editorial figure img,[data-page="live"] .photo-pair img')){
  const trigger=document.createElement('button');
  trigger.type='button';trigger.className='zoom-photo';trigger.setAttribute('aria-label','放大：'+image.alt);
  image.replaceWith(trigger);trigger.append(image);
  trigger.onclick=()=>{
    opener=trigger;document.querySelector('#dialog-title').textContent=image.alt;
    document.querySelector('#dialog-category').textContent='';document.querySelector('#dialog-description').textContent='';
    dialogMedia.replaceChildren(image.cloneNode());dialog.showModal();
  };
}
