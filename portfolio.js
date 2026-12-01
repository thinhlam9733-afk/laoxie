const dialog = document.querySelector('.work-dialog');
const dialogMedia = document.querySelector('#dialog-media');
let opener;

dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  dialogMedia.querySelector('video')?.pause();
  dialogMedia.replaceChildren();
  opener?.focus();
});

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tapes = [
  { to:'music', sleeve:'cartoon-refresh-case.webp', title:'听老谢唱歌', desc:'我喜欢把生活写进歌里。\n一首歌，一个故事。', kind:'原创音乐 · 五张专辑' },
  { to:'live', sleeve:'media-live-cover.png', photo:true, title:'老谢和乐队', desc:'从专场唱到音乐节。', kind:'现场 · 演出' },
  { to:'records', art:'south', ink:'#a6893d', label:'回到南方', title:'发行专辑', desc:'从《回到南方》到《嘟嘟》。', kind:'2011 — 2023' },
  { to:'about', art:'portrait', ink:'#af7375', label:'大冰的小屋', title:'大冰的小屋老谢', desc:'有空来我们酒吧坐坐，\n围炉取暖，对酒当歌。', kind:'昭通 · 重庆' },
  { to:'songs', art:'dudu', ink:'#6558ad', label:'嘟嘟', title:'代表歌曲', desc:'《嘟嘟》《阿香的火锅店》\n《风吹花落》《感谢你来过》', kind:'老谢 · 原创歌曲' },
  { to:'gigs', art:'stage', ink:'#9a8443', label:'老谢现场', title:'音乐节现场', desc:'成都、蚌埠、西安、昭通。', kind:'乐队 · 音乐节' }
];
const aliases = {records:['music','#records'],songs:['music','.songs'],gigs:['live','.photo-pair']};
const deck = document.querySelector('.carousel');
const caption = document.querySelector('.caption');
const hint = document.querySelector('.play-hint');
const main = document.querySelector('main');
const panel = document.querySelector('.set');
let page, route, active=0, position=0, target=0, velocity=0, frame, lastTime, wheelTimer, captionTimer, gesture;
let spacing=1, radius=4, centerY=0, width=1, openedAt=performance.now();
let ignoreClick=0;
const mod = (n,m) => ((n%m)+m)%m;
const boxes=tapes.map((tape,index)=>{
  const card=document.createElement('a');
  card.className='case';card.href='#'+tape.to;
  card.setAttribute('aria-label','打开录像带，'+tape.title);
  if(tape.sleeve){
    const img=new Image();img.className='case-front';img.src=tape.sleeve;
    img.alt=tape.photo?'老谢戴黑帽，伸手朝向镜头':tape.title;
    img.draggable=false;card.append(img);
    if(tape.photo){
      card.classList.add('live-cover');
      const label=document.createElement('span');
      label.className='live-cover-title';label.textContent=tape.title;card.append(label);
    }
  } else {
    const print=document.createElement('div');print.className='case-art';print.style.setProperty('--tone',tape.ink);
    print.innerHTML='<span class="video-line">Home Video</span><span class="cover-photo"><img draggable="false" alt=""></span><strong></strong><span class="format"><b>VHS</b><b>老谢</b></span>';
    print.querySelector('strong').textContent=tape.label;print.querySelector('img').src='cartoon-'+tape.art+'.webp';card.append(print);
  }
  card.addEventListener('click', e=>{
    if(performance.now()<ignoreClick){e.preventDefault();return;}
    if(index!==active){e.preventDefault();target+=mod(index-mod(Math.round(target),tapes.length)+3,tapes.length)-3;kick();}
  });
  deck.append(card);return card;
});
function putLine(el,text){
  const span=document.createElement('span');span.className='line';span.textContent=text;span.style.whiteSpace='pre-line';el.replaceChildren(span);
}
function captionFor(index, animate){
  const t=tapes[index];const title=document.querySelector('#current-title');
  title.href='#'+t.to;
  clearTimeout(captionTimer);
  const fill=()=>{
    putLine(title,t.title);putLine(document.querySelector('#current-sub'),t.desc);putLine(document.querySelector('#current-kind'),t.kind);
    caption.className='caption'+(animate?' in':'');
  };
  if(animate&&!reduced.matches){caption.className='caption out';captionTimer=setTimeout(fill,420);}
  else fill();
}
function measure(){
  const rect=panel.getBoundingClientRect();
  const u=Math.min(rect.width/1728,rect.height/1117);
  const mobile=rect.width<700;
  const logo=document.querySelector('.wordmark').getBoundingClientRect();
  const cap=caption.getBoundingClientRect();
  const upper=logo.bottom-rect.top+(mobile?28:39*u);
  const lower=cap.top-rect.top-(mobile?36:73*u);
  width=Math.min(rect.width*(mobile?.72:.30),Math.max(80,lower-upper)*130/218);
  spacing=width*(mobile?1.24:1.30);radius=spacing*4;
  centerY=(upper+lower)/2+(width*22/130)/2-(mobile?0:radius*(1-Math.cos(.25))/2);
  boxes.forEach(box=>box.style.width=width+'px');draw();
}
function draw(){
  const count=tapes.length;
  boxes.forEach((box,index)=>{
    const distance=mod(index-position+count/2,count)-count/2;
    const theta=distance/4;
    const x=radius*Math.sin(theta);
    const side=Math.min(1,Math.abs(distance));
    const y=centerY+radius*(1-Math.cos(theta))-width*(.025+.065*side);
    box.style.setProperty('--peek',String(1-side));
    box.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) rotate('+theta+'rad)';
    box.style.zIndex=String(8-Math.round(Math.abs(distance)*2));
    box.style.filter='brightness('+Math.max(.28,1-.42*Math.abs(distance))+')';
    box.tabIndex=index===active?0:-1;
  });
}
function stepFrame(now){
  const dt=Math.min((now-(lastTime||now-16))/1000,.034);
  lastTime=now;
  if(!gesture){
    const delta=position-target;
    const rate=13;
    const damp=Math.exp(-rate*dt);
    const momentum=velocity+rate*delta;
    position=target+(delta+momentum*dt)*damp;
    velocity=(velocity-rate*momentum*dt)*damp;
    if(reduced.matches||Math.abs(target-position)+Math.abs(velocity)<.0009){position=target;velocity=0;}
  }
  const next=mod(Math.round(position),tapes.length);
  if(next!==active){active=next;captionFor(active,true);}
  draw();frame=0;
  if(!gesture&&(Math.abs(position-target)>.00001||Math.abs(velocity)>.00001))kick();else lastTime=0;
}
function kick(){if(!frame)frame=requestAnimationFrame(stepFrame);}
function hideHint(){hint.style.display='none';}
deck.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  gesture={id:e.pointerId,x:e.clientX,origin:position,last:e.clientX,time:e.timeStamp,speed:0,drag:false};
  velocity=0;clearTimeout(wheelTimer);
});
deck.addEventListener('dragstart',e=>e.preventDefault());
window.addEventListener('pointermove',e=>{
  if(gesture&&gesture.id===e.pointerId){
    const dx=e.clientX-gesture.x;
    if(!gesture.drag&&Math.abs(dx)<5)return;
    gesture.drag=true;deck.classList.add('dragging');hideHint();
    gesture.speed=(gesture.last-e.clientX)/Math.max(10,e.timeStamp-gesture.time);
    gesture.last=e.clientX;gesture.time=e.timeStamp;
    position=target=gesture.origin-dx/spacing;kick();return;
  }
  const center=boxes[active];
  if(page==='home'&&e.pointerType==='mouse'&&center.contains(e.target)){
    const bounds=panel.getBoundingClientRect();hint.style.cssText='display:block;left:'+(e.clientX-bounds.left+10)+'px;top:'+(e.clientY-bounds.top+9)+'px';
  }else hideHint();
});
function release(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  if(gesture.drag){
    let fling=e.timeStamp-gesture.time<120?gesture.speed*110/spacing:0;
    target=Math.round(position+Math.max(-2,Math.min(2,fling)));
    if(target===Math.round(gesture.origin)&&Math.abs(position-gesture.origin)>.15)target+=Math.sign(position-gesture.origin);
    ignoreClick=performance.now()+300;
  }else target=Math.round(position);
  gesture=null;deck.classList.remove('dragging');kick();
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
deck.addEventListener('wheel',e=>{
  if(e.ctrlKey)return;
  e.preventDefault();hideHint();
  let delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  target+=delta*(e.deltaMode===1?16:1)*1.2/spacing;
  clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{target=Math.round(target);kick();},140);kick();
},{passive:false});
document.addEventListener('keydown',e=>{
  if(page!=='home'||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();target=Math.round(target)+(e.key==='ArrowRight'?1:-1);hideHint();kick();
  }else if(e.key==='Enter'&&(!e.target.closest('a,button')||e.target.closest('.case'))){
    e.preventDefault();location.hash=tapes[active].to;
  }
});
const titles={home:'老谢的录像带',about:'大冰的小屋老谢',live:'老谢和乐队',music:'听老谢唱歌',gallery:'现场影像'};
let change;
function showPage(){
  const requested=location.hash.slice(1)||'home';
  const name=aliases[requested]?.[0]||((requested in titles)?requested:'home');
  if(route===requested)return;
  const first=!page;
  const render=()=>{
    route=requested;page=name;hideHint();
    if(dialog.open)dialog.close();
    document.querySelectorAll('[data-page]').forEach(el=>{el.hidden=el.dataset.page!==page;el.classList.toggle('enter',!first&&!el.hidden);});
    document.body.classList.toggle('at-home',page==='home');
    document.querySelectorAll('.mast a').forEach(link=>{
      if(link.hash==='#'+page)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    });
    const title=tapes.find(t=>t.to===requested)?.title||titles[page];
    document.title=title==='大冰的小屋老谢'?title:title+' · 大冰的小屋老谢';
    const index=tapes.findIndex(t=>t.to===requested);
    if(index!==-1){position=target=active=index;velocity=0;captionFor(index,false);}
    if(!first)main.focus({preventScroll:true});
    main.scrollTop=0;
    const dest=aliases[requested]?.[1];
    if(dest)document.querySelector(dest)?.scrollIntoView({block:'start'});
    if(page==='home')measure();
    window.dispatchEvent(new Event('lx-page'));
  };
  if(first||reduced.matches){render();return;}
  if(document.startViewTransition){change?.skipTransition();change=document.startViewTransition(render);}
  else{render();document.body.classList.remove('tune');void panel.offsetHeight;document.body.classList.add('tune');}
}
window.addEventListener('hashchange',showPage);
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();};
const bw=document.querySelector('#bw');
function setBW(on){document.body.classList.toggle('bw',on);bw.setAttribute('aria-pressed',String(on));bw.textContent='B&W ['+(on?'ON':'OFF')+']';}
try{setBW(localStorage.getItem('lx-bw')==='1');}catch{}
bw.onclick=()=>{const enabled=!document.body.classList.contains('bw');setBW(enabled);try{localStorage.setItem('lx-bw',enabled?'1':'0');}catch{}};
const chinaTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit'});
function tick(){
  const sec=Math.floor((performance.now()-openedAt)/1000);
  document.querySelector('.clock').textContent=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':');
  document.querySelector('.city-clock').textContent=chinaTime.format(new Date())+' CST';
}
tick();setInterval(tick,1000);
captionFor(0,false);showPage();new ResizeObserver(()=>{if(page==='home')measure();}).observe(panel);
document.fonts.ready.then(()=>{if(page==='home')measure();});
const loader=document.querySelector('#startup');
if(!reduced.matches&&page==='home'){
  loader.hidden=false;
  const required=[...boxes.map(b=>b.querySelector('img').decode().catch(()=>{})),document.fonts.ready];
  let done=0;for(const task of required)Promise.resolve(task).finally(()=>{
    const percent=Math.round(++done/required.length*100);loader.style.setProperty('--loaded',percent+'%');loader.querySelector('b').textContent=percent;
  });
  const finish=()=>{loader.style.opacity='0';setTimeout(()=>{loader.hidden=true;},460);};
  Promise.race([Promise.allSettled(required),new Promise(ok=>setTimeout(ok,2200))]).then(finish);
}

const profileTape=document.querySelector('.profile-tape');
profileTape.onclick=()=>{
  const next=profileTape.getAttribute('aria-pressed')!=='true';
  profileTape.setAttribute('aria-pressed',String(next));
  profileTape.setAttribute('aria-label',next?'收回人物录像带':'抽出人物录像带');
};
