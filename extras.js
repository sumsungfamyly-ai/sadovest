// Дополнения к приложению: лунный календарь и снег. Подключается после основного кода в index.html
document.head.insertAdjacentHTML('beforeend',`<style>
/* лунный календарь */
.lc-sky{margin:10px -8px;padding:18px 8px 12px;border-radius:28px;color:#eef2ff;overflow:hidden;position:relative;isolation:isolate;background:linear-gradient(180deg,#0b1230,#152452 55%,#0f2f3a)}
.lc-sky::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(1.5px 1.5px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 90px 80px,#fff,transparent),radial-gradient(1px 1px at 140px 20px,#cfe0ff,transparent);background-size:163px 127px;animation:lcStar 4s ease-in-out infinite}
@keyframes lcStar{50%{opacity:.3}}
.lc-moon{display:block;width:100%;aspect-ratio:1;border-radius:50%}
.lc-sh{fill:#1c2650;fill-opacity:.9}
.lc-hero{width:min(58vw,230px);margin:6px auto 22px;animation:lcFloat 6s ease-in-out infinite}
.lc-hero .lc-moon{box-shadow:0 0 40px 6px rgba(255,236,170,.35),0 0 90px 24px rgba(150,180,255,.2);animation:lcGlow 5s ease-in-out infinite}
.lc-hero .lc-sh{filter:url(#lcSoft)}
@keyframes lcFloat{50%{transform:translateY(-9px)}}
@keyframes lcGlow{50%{box-shadow:0 0 56px 12px rgba(255,236,170,.5),0 0 110px 34px rgba(150,180,255,.28)}}
.lc-nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:18px}
.lc-nav button{width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:26px}
.lc-week,.lc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px 2px}
.lc-week b{text-align:center;font-size:12px;color:#9fb0dc;margin-bottom:6px}
.lc-day{display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 2px;border:0;border-radius:16px;background:none;color:#dbe3ff;font:700 13px Nunito,system-ui,sans-serif;touch-action:pan-y;transition:background .3s,transform .2s;animation:lcIn .45s ease backwards;animation-delay:calc(var(--i)*14ms)}
.lc-day .lc-moon{max-width:46px;transition:transform .35s cubic-bezier(.3,1.6,.5,1),box-shadow .3s}
.lc-day.g .lc-moon{box-shadow:0 0 0 2px #4ade80,0 0 12px rgba(74,222,128,.7)}
.lc-day.r .lc-moon{box-shadow:0 0 0 2px #fb8a6b,0 0 12px rgba(251,138,107,.7)}
.lc-day.sel{background:rgba(255,255,255,.17)}.lc-day.sel .lc-moon{transform:scale(1.14)}
.lc-day.t>span{background:#f6e3a1;color:#152452;border-radius:9px;padding:0 7px}
.lc-day:active{transform:scale(.9)}
.lc-grid{touch-action:pan-y}.lc-grid.next{animation:lcNext .4s ease}.lc-grid.prev{animation:lcPrev .4s ease}
@keyframes lcIn{from{opacity:0;transform:scale(.6)}}
@keyframes lcNext{from{opacity:0;transform:translateX(40px)}}
@keyframes lcPrev{from{opacity:0;transform:translateX(-40px)}}
.lc-fade{animation:lcUpIn .4s ease}.lc-fade h2{margin-bottom:2px}
@keyframes lcUpIn{from{opacity:0;transform:translateY(10px)}}
.lc-key{display:flex;justify-content:center;gap:18px;margin-top:12px;font-size:12px;color:#b8c5ea}
.lc-key span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;background:#4ade80}.lc-key .r::before{background:#fb8a6b}
@media(prefers-reduced-motion:reduce){.lc-day{animation-delay:0s!important}}
#lcSnow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:25}
</style>`);
// ===== Лунный календарь =====
// луна: рисунок поверхности + тень по фазе (возраст в сутках)
const mShade=a=>{const f=a/SYN,k=Math.cos(2*Math.PI*f),w=f<.5,t=w?(k<0?1:0):(k<0?0:1);return `M50 0A50 50 0 0 ${w?0:1} 50 100A${(Math.abs(k)*50).toFixed(2)} 50 0 0 ${t} 50 0Z`};
const mArt=a=>`<svg class="lc-moon" viewBox="0 0 100 100" aria-hidden="true"><use href="#lcSurf"/><g clip-path="url(#lcClip)"><path class="lc-sh" d="${mShade(a)}"/></g></svg>`;
document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="lcLit" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#fffdf0"/><stop offset=".6" stop-color="#f5e3a6"/><stop offset="1" stop-color="#cfae62"/></radialGradient><clipPath id="lcClip"><circle cx="50" cy="50" r="50"/></clipPath><filter id="lcSoft"><feGaussianBlur stdDeviation="1.3"/></filter><g id="lcSurf"><circle cx="50" cy="50" r="50" fill="url(#lcLit)"/><g fill="#a98d52" opacity=".3"><ellipse cx="34" cy="32" rx="15" ry="12"/><ellipse cx="58" cy="26" rx="10" ry="8"/><ellipse cx="66" cy="46" rx="13" ry="11"/><ellipse cx="30" cy="58" rx="9" ry="14"/><circle cx="54" cy="72" r="7"/></g><g fill="#b3965a" opacity=".5" stroke="#fff6cf" stroke-width="1"><circle cx="46" cy="86" r="4"/><circle cx="77" cy="66" r="5"/><circle cx="20" cy="40" r="3"/><circle cx="74" cy="22" r="2.5"/><circle cx="47" cy="48" r="3"/></g></g></defs></svg>`);
let lcAge=null,lcRaf=0;
const lcToday=d=>{const n=new Date();return d===n.getDate()&&MM===n.getMonth()&&MY===n.getFullYear()};
const lcCells=()=>{const first=(new Date(MY,MM,1).getDay()+6)%7,days=new Date(MY,MM+1,0).getDate();
  return '<span></span>'.repeat(first)+[...Array(days)].map((_,k)=>{const d=k+1,m=mInfo(new Date(MY,MM,d));return `<button class="lc-day ${m.cls} ${d===MD?'sel':''} ${lcToday(d)?'t':''}" data-d="${d}" style="--i:${first+k}" aria-label="${d} ${MNG[MM]}, ${m.ph}" aria-pressed="${d===MD}" onclick="moonPick(${d})">${mArt(m.a)}<span>${d}</span></button>`}).join('')};
const lcInfo=m=>`<div class="lc-fade"><h2>${MD} ${MNG[MM]}: ${m.ph}</h2><div class="mute">Возраст Луны ${m.a.toFixed(1)} сут. Луна в знаке: ${m.sg}</div><div class="card"><b>🌱 Рекомендация</b><p>${m.adv}</p><p>${m.sgn}</p></div></div>`;
// плавный переход фазы большой луны от прежней даты к новой
function lcTween(to){cancelAnimationFrame(lcRaf);const el=document.querySelector('.lc-hero .lc-sh');if(!el)return;
  const from=lcAge??0;let diff=((to-from)%SYN+SYN*1.5)%SYN-SYN/2;const t0=performance.now(),dur=!SET.motion||matchMedia('(prefers-reduced-motion:reduce)').matches?0:750;
  const step=now=>{const p=dur?Math.min(1,Math.max(0,(now-t0)/dur)):1,e=1-Math.pow(1-p,3);lcAge=((from+diff*e)%SYN+SYN)%SYN;el.setAttribute('d',mShade(lcAge));if(p<1)lcRaf=requestAnimationFrame(step)};
  lcRaf=requestAnimationFrame(step)}
function moonPick(d){MD=d;const m=mInfo(new Date(MY,MM,d));
  document.querySelectorAll('.lc-day').forEach(b=>{const on=+b.dataset.d===d;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)});
  document.getElementById('lcInfo').innerHTML=lcInfo(m);lcTween(m.a)}
function lcNav(step){const x=new Date(MY,MM+step,1);MY=x.getFullYear();MM=x.getMonth();
  const g=document.getElementById('lcGrid');g.innerHTML=(MD=1,lcCells());g.className='lc-grid';void g.offsetWidth;g.className='lc-grid '+(step>0?'next':'prev');
  document.getElementById('lcMonth').textContent=`${MN[MM]} ${MY}`;moonPick(1)}
let lcX=0,lcY=0;
const lcDown=e=>{lcX=e.changedTouches[0].clientX;lcY=e.changedTouches[0].clientY};
const lcUp=e=>{const dx=e.changedTouches[0].clientX-lcX,dy=e.changedTouches[0].clientY-lcY;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)lcNav(dx<0?1:-1)};
V.moon=()=>{MD=Math.min(MD,new Date(MY,MM+1,0).getDate());const now=new Date(),sel=mInfo(new Date(MY,MM,MD));
  let nxt='';for(let k=1;k<45&&!nxt;k++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+k),a=mAge(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12));if(a<1||Math.abs(a-SYN/2)<.5)nxt=`${a<1?'🌑 Новолуние':'🌕 Полнолуние'}: ${d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}`}
  lcAge=null;setTimeout(()=>lcTween(sel.a),60);
  return head('Лунный календарь')+`<div class="lc-sky"><div class="lc-hero">${mArt(0)}</div><div class="lc-nav"><button aria-label="Предыдущий месяц" onclick="lcNav(-1)">‹</button><b id="lcMonth">${MN[MM]} ${MY}</b><button aria-label="Следующий месяц" onclick="lcNav(1)">›</button></div><div class="lc-week">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>`<b>${x}</b>`).join('')}</div><div class="lc-grid" id="lcGrid" ontouchstart="lcDown(event)" ontouchend="lcUp(event)">${lcCells()}</div><div class="lc-key"><span class="g">благоприятный</span><span class="r">неблагоприятный</span></div></div><div id="lcInfo" aria-live="polite">${lcInfo(sel)}</div>${nxt?`<div class="card tipc">Ближайшее: ${nxt}</div>`:''}<div class="mute center">Расчёт приблизительный: календарь — ориентир, а не закон.</div>`};

// ===== Плавный снег =====
const snowCv=document.createElement('canvas');snowCv.id='lcSnow';snowCv.setAttribute('aria-hidden','true');document.body.append(snowCv);
const snowCx=snowCv.getContext('2d');
if(SET.snow===undefined)SET.snow=!matchMedia('(prefers-reduced-motion:reduce)').matches;
let flakes=[],snowRaf=0,snowPrev=0,snowW=0,snowH=0;
const newFlake=y=>{const z=Math.random();return {x:Math.random()*snowW,y,r:1+z*2.2,v:18+z*34,p:Math.random()*6.28,o:.35+z*.4}};
function snowSize(){const k=Math.min(devicePixelRatio||1,2);snowW=innerWidth;snowH=innerHeight;snowCv.width=snowW*k;snowCv.height=snowH*k;snowCx.setTransform(k,0,0,k,0,0);
  flakes=Array.from({length:Math.min(90,Math.round(snowW*snowH/6000))},()=>newFlake(Math.random()*snowH))}
function snowStep(now){const dt=Math.min(.05,(now-snowPrev)/1000||0);snowPrev=now;snowCx.clearRect(0,0,snowW,snowH);
  const dark=document.documentElement.dataset.theme==='dark';snowCx.fillStyle='#fff';snowCx.strokeStyle='rgba(80,130,180,.55)';
  flakes.forEach((f,i)=>{f.y+=f.v*dt;f.p+=dt;f.x+=Math.sin(f.p)*12*dt;if(f.y>snowH+5)flakes[i]=newFlake(-5);
    snowCx.globalAlpha=f.o;snowCx.beginPath();snowCx.arc(f.x,f.y,f.r,0,6.29);snowCx.fill();if(!dark)snowCx.stroke()});
  snowRaf=requestAnimationFrame(snowStep)}
function snowSync(){cancelAnimationFrame(snowRaf);const on=SET.snow&&SET.motion;snowCv.style.display=on?'':'none';if(on){snowPrev=performance.now();snowRaf=requestAnimationFrame(snowStep)}}
addEventListener('resize',snowSize);snowSize();
const baseApply=applySet;applySet=function(){baseApply();snowSync()};snowSync();
// переключатель в настройках
const baseSettings=V.settings;
V.settings=()=>baseSettings().replace('motion:true});','motion:true,snow:true});')
  .replace('<div class="card"><div class="sw"><span>✨ Анимации',`<div class="card"><div class="sw"><span>❄️ Снег</span>${tog('snow',SET.snow)}</div>${SET.motion?'':'<div class="mute">Чтобы снег шёл, включите анимации</div>'}</div>$&`);

// ===== Новости =====
document.head.insertAdjacentHTML('beforeend',`<style>
.nz{position:relative;overflow:hidden;margin:14px 0;border-radius:24px;background:var(--cs);border:1px solid var(--line);box-shadow:var(--sh);animation:nzIn .6s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i)*90ms)}
@keyframes nzIn{from{opacity:0;transform:translateY(28px) scale(.96)}}
.nz-top{display:flex;align-items:center;gap:12px;padding:14px 16px 0}
.nz-ico{flex:none;display:grid;place-items:center;width:54px;height:54px;border-radius:18px;font-size:30px;background:var(--soft);animation:nzBob 3.6s ease-in-out infinite;animation-delay:calc(var(--i)*-.7s)}
@keyframes nzBob{50%{transform:translateY(-4px) rotate(-7deg)}}
.nz h2{margin:0;font-size:18px;line-height:1.3;overflow-wrap:anywhere}
.nz-img{display:block;width:100%;max-height:260px;object-fit:cover;margin-top:12px;animation:nzZoom 1s ease backwards}
@keyframes nzZoom{from{opacity:0;transform:scale(1.12)}}
.nz-body{padding:10px 16px 16px;font-size:16px;line-height:1.5;overflow-wrap:anywhere}
.nz-text.cut{max-height:6em;overflow:hidden;-webkit-mask-image:linear-gradient(#000 55%,transparent);mask-image:linear-gradient(#000 55%,transparent)}
.nz-text{transition:max-height .45s ease}
.nz-more{border:0;border-radius:12px;background:var(--soft);color:var(--g2);font:800 14px Nunito,system-ui,sans-serif;padding:10px 16px;margin-top:10px}
.nz.first{border:0;color:#fff;background:linear-gradient(125deg,#064e3b,#0a7a62,#0b6e75,#064e3b);background-size:300% 100%;animation:nzIn .6s backwards,nzFlow 12s ease-in-out infinite}
@keyframes nzFlow{50%{background-position:100% 0}}
.nz.first .nz-top{padding-top:20px}.nz.first h2{font-size:22px;color:#fff;background:none;-webkit-text-fill-color:#fff}.nz.first .mute{color:#c8f5e4}
.nz.first .nz-ico{width:66px;height:66px;font-size:38px;background:rgba(255,255,255,.16)}
.nz.first .nz-more{background:rgba(255,255,255,.18);color:#fff}
.nz-new{display:inline-block;background:#f6c744;color:#3a2b00;border-radius:8px;padding:0 8px;margin-left:6px;font-size:12px;font-weight:800;animation:nzPulse 1.6s ease-in-out infinite}
@keyframes nzPulse{50%{transform:scale(1.12);box-shadow:0 0 12px #f6c744}}
.banner.nw i{display:inline-block;animation:nzBob 2.4s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){.nz,.nz *{animation-delay:0s!important}}
</style>`);
function nzMore(b){const t=b.previousElementSibling,open=t.classList.contains('cut');
  if(open){t.classList.remove('cut');t.style.maxHeight='6em';void t.offsetHeight;t.style.maxHeight=t.scrollHeight+'px'}
  else{t.style.maxHeight='';t.classList.add('cut')}
  b.textContent=open?'Свернуть':'Читать дальше';b.setAttribute('aria-expanded',open)}
V.news=async()=>{const {items}=await api('news');
  return head('Новости')+(items.length?items.map((n,i)=>{const long=n.text.length>220||n.text.split('\n').length>4;
    return `<article class="nz ${i?'':'first'}" style="--i:${Math.min(i,6)}"><div class="nz-top"><span class="nz-ico">${esc(n.emoji||'📰')}</span><div><h2>${esc(n.title)}</h2><div class="mute">${n.pin?'📌 ':''}${fd(n.created)}${n.edited?', обновлено '+fd(n.edited):''}${n.fresh?'<span class="nz-new">Новое</span>':''}</div></div></div>${n.img?`<img class="nz-img" src="/api/newsimg?id=${+n.id}&v=${+n.imgv||0}" alt="" loading="lazy" onerror="this.remove()">`:''}<div class="nz-body"><div class="nz-text ${long?'cut':''}">${nTxt(n.text)}</div>${long?'<button class="nz-more" aria-expanded="false" onclick="nzMore(this)">Читать дальше</button>':''}</div></article>`}).join(''):'<div class="nz first" style="--i:0"><div class="nz-top" style="padding-bottom:20px"><span class="nz-ico">📰</span><h2>Новостей пока нет. Загляните позже!</h2></div></div>')};
// подсветка новостей
document.head.insertAdjacentHTML('beforeend',`<style>
@keyframes nzLight{0%,100%{box-shadow:0 0 10px -2px rgba(20,184,166,.45),var(--sh)}50%{box-shadow:0 0 24px 2px rgba(52,211,153,.7),var(--sh)}}
.nz{border:1.5px solid rgba(52,211,153,.55);box-shadow:0 0 14px -2px rgba(20,184,166,.55),var(--sh);animation:nzIn .6s cubic-bezier(.2,.8,.2,1) calc(var(--i)*90ms) backwards,nzLight 3.6s ease-in-out infinite}
.nz.first{animation:nzIn .6s backwards,nzFlow 12s ease-in-out infinite,nzLight 3.6s ease-in-out infinite}
</style>`);
// нежное зелёное свечение: главная, меню, уроки, погода, баннеры
document.head.insertAdjacentHTML('beforeend',`<style>
@keyframes svGlow{0%,100%{box-shadow:0 0 8px 0 rgba(74,222,128,.28),0 8px 18px -10px rgba(6,110,76,.3)}50%{box-shadow:0 0 20px 3px rgba(74,222,128,.55),0 8px 18px -10px rgba(6,110,76,.3)}}
.view :is(.qt button,.wcard,.banner,.tile,.les,.tk,.card:not(.glow,.sec)){box-shadow:0 0 12px 1px rgba(74,222,128,.38),var(--sh)}
.view :is(.qt button,.wcard,.banner,.tile,.tk,.les:nth-of-type(-n+16)){animation:svGlow 4.5s ease-in-out infinite}
.view .qt button:nth-child(2){animation-delay:-1.1s}.view .qt button:nth-child(3){animation-delay:-2.2s}.view .qt button:nth-child(4){animation-delay:-3.3s}
.view .les:nth-of-type(even){animation-delay:-2.2s}
nav{box-shadow:0 0 18px 1px rgba(74,222,128,.4),0 14px 30px -12px rgba(6,90,62,.5)}
</style>`);

// ===== Переходы между экранами =====
document.head.insertAdjacentHTML('beforeend',`<style>
html{overflow-x:clip}
html[data-nav] .view:not(.soft){animation:.38s cubic-bezier(.22,.8,.24,1) backwards}
html[data-nav=fwd] .view:not(.soft){animation-name:svFwd}
html[data-nav=back] .view:not(.soft){animation-name:svBack}
@keyframes svFwd{from{opacity:0;transform:translateX(42px)}}
@keyframes svBack{from{opacity:0;transform:translateX(-42px)}}
html[data-nav] nav button.on i{display:inline-block;animation:svPop .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes svPop{from{transform:scale(.7)}}
</style>`);
let svTimer;
const svDir=d=>{clearTimeout(svTimer);document.documentElement.dataset.nav=d};
// направление сбрасываем после перехода, чтобы обычное обновление экрана не «ездило»
document.getElementById('app').addEventListener('animationend',e=>{if(e.target.classList.contains('view'))svTimer=setTimeout(()=>delete document.documentElement.dataset.nav,100)});
const svGo=go,svBackFn=back,svTab=tab;
go=(v,a)=>{svDir('fwd');svGo(v,a)};
back=()=>{if(!stack.length)return;svDir('back');svBackFn()};
tab=v=>{const ids=tabs.map(t=>t[0]);svDir(ids.indexOf(v)<ids.indexOf(cur)?'back':'fwd');svTab(v)};
// кнопка «Назад» в Telegram тоже должна использовать анимацию
tg?.BackButton.offClick?.(svBackFn);tg?.BackButton.onClick(back);

// нежный фон новостей
document.head.insertAdjacentHTML('beforeend',`<style>
html:has(.nz){background:linear-gradient(165deg,#e4f7ec,#fdf8ee 48%,#eaf4fb) fixed}html:has(.nz) body::before,html:has(.nz) body::after{display:none}
.view .nz,.view .nz.first{color:var(--ink);background:linear-gradient(135deg,#ffffff,#eefbf3 55%,#fdf7ea);background-size:220% 100%}
.view .nz.first{background:linear-gradient(125deg,#dcf7e8,#fefaf0 40%,#e6f4fc 70%,#dcf7e8);background-size:300% 100%}
.view .nz.first h2{color:var(--ink);-webkit-text-fill-color:var(--ink)}.view .nz.first .mute{color:var(--mute)}
.view .nz.first .nz-ico{background:rgba(52,211,153,.2)}.view .nz.first .nz-more{background:var(--soft);color:var(--g2)}
html[data-theme=dark]:has(.nz){background:linear-gradient(165deg,#0a2a1e,#10231c 50%,#0c2430) fixed}
html[data-theme=dark] .view .nz{background:linear-gradient(135deg,#123528,#16302a 55%,#13303a)}
</style>`);

// ===== Зимнее оформление (декабрь — февраль; проверить: ?season=winter) =====
(()=>{const q=/[?&]season=(\w+)/.exec(location.search);if(q?q[1]!=='winter':![11,0,1].includes(new Date().getMonth()))return;
  const root=document.documentElement;root.classList.add('winter');
  const svg=(w,h,d)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path fill='white' stroke='#bcd8ee' stroke-width='1' d='${d}'/></svg>`)}")`;
  const drip=svg(160,30,'M0-2H160V9C150 9 149 22 141 22S134 10 122 11 108 17 96 15 86 8 76 9 70 27 62 27 56 12 44 12 30 20 20 17 10 9 0 9Z');
  const cap=svg(120,14,'M0 14V9C8 2 18 1 28 6S48 1 62 3 82 10 94 5 112 3 120 9V14C108 9 98 13 86 11S66 14 52 11 28 14 16 11 4 12 0 14Z');
  document.head.insertAdjacentHTML('beforeend',`<style>
  html.winter{--page:linear-gradient(180deg,#bfdbf2 0%,#e0effa 40%,#f6fbff 100%);--bg:#e0effa;--line:rgba(70,135,190,.25)}
  html.winter[data-theme=dark]{--page:linear-gradient(180deg,#0d2340,#0a1a30 45%,#071220);--bg:#0a1a30}
  html.winter body::before{opacity:.22}
  #wTop{position:fixed;left:0;right:0;top:0;height:calc(env(safe-area-inset-top) + 30px);z-index:25;pointer-events:none;background:${drip} bottom left/160px 30px repeat-x,linear-gradient(#fff,#fff) top/100% env(safe-area-inset-top) no-repeat;filter:drop-shadow(0 3px 4px rgba(50,100,150,.28))}
  html.winter #app{padding-top:22px}
  html.winter nav::before{content:"";position:absolute;left:18px;right:18px;top:-9px;height:14px;background:${cap} left top/120px 14px repeat-x;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(50,100,150,.35))}
  html.winter .view :is(.card:not(.glow),.tk,.wcard,.les,.nz){position:relative}
  html.winter .view :is(.card:not(.glow),.tk,.wcard,.les,.nz)::after{content:"";position:absolute;left:16px;right:16px;top:-7px;height:12px;background:${cap} left top/120px 14px repeat-x;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(50,100,150,.3))}
  html.winter .view .nz::after{top:-1px}
  </style>`);
  document.body.insertAdjacentHTML('beforeend','<div id="wTop" aria-hidden="true"></div>');
  const prev=applySet;applySet=function(){prev();const c=root.dataset.theme==='dark'?'#0d2340':'#ffffff';try{tg?.setHeaderColor?.(c)}catch{}};applySet();
})();
