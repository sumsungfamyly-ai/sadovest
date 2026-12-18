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
// Два бесшовных слоя снега. Движение полностью выполняет CSS.
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
if(SET.snow===undefined)SET.snow=true;
const snowfall=document.createElement('div');
snowfall.id='snowfall';
snowfall.setAttribute('aria-hidden','true');

function snowSync(){
  const hero=document.querySelector('.hero');
  if(seasonIndex!==0||!hero||!SET.snow||!SET.motion||reduceMotion.matches||document.hidden||SET.lite){snowfall.remove();return}
  if(snowfall.parentNode!==hero)hero.append(snowfall);
}
document.addEventListener('visibilitychange',snowSync);
reduceMotion.addEventListener?.('change',snowSync);
const baseApply=applySet;applySet=function(){baseApply();snowSync()};snowSync();
// переключатель в настройках
const baseSettings=V.settings;
V.settings=()=>baseSettings().replace('<div class="card"><div class="sw"><span>🔊',`<div class="card"><div class="sw"><span>Лёгкий режим</span>${tog('lite',!!SET.lite)}</div><div class="mute">Отключает снег, эффекты и крупные обложки. Подходит для слабых телефонов.</div></div>$&`).replace('motion:true});','motion:true,snow:true,lite:false});')
  .replace('<div class="card"><div class="sw"><span>✨ Анимации',`<div class="card"><div class="sw"><span>❄️ Снег</span>${tog('snow',SET.snow)}</div>${reduceMotion.matches?'<div class="mute">В системе включено уменьшение движения</div>':SET.lite?'<div class="mute">Снег отключён в лёгком режиме</div>':SET.motion?'<div class="mute">На обложке главной страницы</div>':'<div class="mute">Чтобы снег шёл, включите анимации</div>'}</div>$&`);

