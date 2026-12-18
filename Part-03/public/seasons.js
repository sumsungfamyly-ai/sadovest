const menuKeys=['news','plants','weather','moon','hacks','tests','dict','marks','files','board','profile','settings','vip','support','faq','tour'];
function menuIcon(key){
 if(['paths','films','film','quotes'].includes(key))return '<img class="art menuArt" src="/film/'+({paths:5,films:2,film:2,quotes:4}[key])+'.webp" alt="">';
 const aliases={lesson:'plants',lessons:'plants',wday:'weather',admin:'settings',promo:'vip',testrun:'tests',search:'plants',pestinfo:'tour'};
 const i=menuKeys.indexOf(aliases[key]||key);
 if(i<0)return art(7);
 return '<span class="art menuArt" aria-hidden="true" style="background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*100/3)+'%"></span>';
}
function seasonMark(){
 return '<span class="seasonMark" aria-hidden="true">'+['❄','✿','☀','🍁'][seasonIndex]+'</span>'
}
function seasonRefresh(){
 const old=seasonIndex;
 updateSeason();
 if(old!==seasonIndex){
  if(cur==='home'||cur==='lessons')draw('soft');
  else snowSync();
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)seasonRefresh()});
function nextSeasonCheck(){
 const now=new Date(),midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
 setTimeout(()=>{seasonRefresh();nextSeasonCheck()},midnight-now+500);
}
nextSeasonCheck();
function rankingContent({you,items,total}){
 const podium=items.slice(0,3);
 return `<div class="leaderIntro"><small>ВАШ РЕЗУЛЬТАТ</small>
 <strong>${you.rank?'Место '+you.rank+' из '+total:'Пройдите первый урок'}</strong>
 <span>${you.score} из ${me.total} уроков · ${esc(you.nick)}</span>
 <progress value="${you.score}" max="${me.total}"></progress></div>
 <p class="mute">Каждый пройденный урок учитывается один раз. При равном результате место общее. Другие садоводы видят ваш псевдоним.</p>
 ${podium.length?`<div class="podium">${podium.map((row,i)=>`<div style="--d:${i*85}ms"><span class="medal">${row.rank}</span><b>${row.me?'Вы':esc(row.nick)}</b><strong>${row.score}</strong></div>`).join('')}</div>
 <h2>Пройденные уроки</h2>${items.map(row=>`<div class="rankRow ${row.me?'yourRow':''}"><span>${row.rank}</span><b>${esc(row.nick)}${row.me?' · вы':''}</b><strong>${row.score}</strong></div>`).join('')}`:'<div class="card">Пока здесь нет участников. Начните с первого урока.</div>'}
 <button class="btn" onclick="tab('lessons')">К урокам</button>`
}
V.board=async()=>head('Рейтинг')+rankingContent(await api('lb'));
V.vip=()=>head('VIP-клуб')+`<section class="vipScene"><div class="orbit"></div>${menuIcon('vip')}
 <small>САДОВЕСТ</small><strong>VIP-клуб</strong>
 <span>${me.vip?'Доступ до '+fd(me.vip_until):'Весь сад в одном приложении'}</span>
 ${[20,64,78,12,88,30].map((x,i)=>`<i style="left:${x}%;top:${14+i%3*17}%;animation-delay:-${i*.3}s">✦</i>`).join('')}</section>
 <div class="card vipDetails">${[['plants','Все '+me.total+' уроков','Практика, мини-тесты и новые темы'],['dict','Полная энциклопедия','Растения, болезни и вредители'],['files','Библиотека PDF','Шпаргалки в чате с ботом'],['support','Помощь эксперта','Вопросы с фотографиями']].map(([key,title,desc])=>`<div>${menuIcon(key)}<span><b>${title}</b><small>${desc}</small></span></div>`).join('')}
 ${me.discount?`<p>Скидка ${+me.discount.value}% по коду <b>${esc(me.discount.code)}</b>. Укажите его при оплате.</p>`:''}
 <button class="btn vipBuy" onclick="buy()">${me.vip?'Продлить VIP':'Купить VIP'} →</button></div>`+promoBox();
const newsDate=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
function articleBody(n){
 return esc(n.text).split(/\n\s*\n/).map(x=>'<p>'+x.replace(/\n/g,'<br>')+'</p>').join('')
}
V.news=async()=>{
 const {items}=await api('news');
 return head('Новости')+(items.length?items.map((n,i)=>{
  const photo=n.img?`<img class="articlePhoto" src="/api/newsimg?id=${+n.id}&v=${+n.imgv||0}" loading="lazy" alt="" onerror="this.remove()">`:'';
  const long=n.text.length>350||n.text.split('\n').length>5;
  return `<article class="story ${n.layout==='bg'&&photo?'backPhoto':''}" data-tone="${esc(n.style||'plain')}">
    <div class="storyHeader">${photo||(!i?'<div class="seasonPhoto"></div>':'')}
    <div class="storyTitle"><div class="byline">${n.pin?'Закреплено · ':''}${newsDate(n.created)}${n.fresh?' · Новое':''}</div>
    <h2>${esc(n.title)}</h2></div></div>
    <div class="storyBody ${long?'shortStory':''}" id="story-${i}">${articleBody(n)}</div>
    <footer><span>${Math.max(1,Math.ceil(n.text.trim().split(/\s+/).length/180))} мин чтения${n.edited?' · Обновлено '+fd(n.edited):''}</span>
    ${long?`<button class="lnk" aria-expanded="false" aria-controls="story-${i}" onclick="toggleStory(this)">Читать полностью</button>`:''}</footer></article>`
 }).join(''):'<div class="card center">Пока нет публикаций</div>')
};
function toggleStory(button){
 const body=document.getElementById(button.getAttribute('aria-controls'));
 const short=body.classList.toggle('shortStory');
 button.textContent=short?'Читать полностью':'Свернуть';
 button.setAttribute('aria-expanded',String(!short));
 if(short)button.closest('article').scrollIntoView({block:'start'});
}
const cleanTerm=t=>t.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
let letterFilter='';
const glossary=Array.from(new Map(dictionary.map(d=>[cleanTerm(d[0]),d])).values());
function termSearch(letter){
 if(letter!==undefined)letterFilter=letter;
 const field=document.getElementById('termQuery'),q=cleanTerm(field.value);
 const entries=glossary.filter(([term,meaning])=>(!letterFilter||term.toUpperCase().startsWith(letterFilter))&&cleanTerm(term+' '+meaning).includes(q));
 if(q)entries.sort((a,b)=>Number(cleanTerm(b[0]).startsWith(q))-Number(cleanTerm(a[0]).startsWith(q)));
 document.querySelectorAll('.alpha button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.letter||'')===letterFilter)));
 document.getElementById('termCount').textContent='Найдено '+entries.length+' из '+glossary.length;
 document.getElementById('dl').innerHTML=chunk('terms',entries,([term,meaning])=>`<details class="card definition"><summary>${art(illustration(term,9))}<b>${esc(term)}</b><span>+</span></summary><p>${esc(meaning)}</p></details>`)||'<button class="btn ghost" onclick="document.getElementById(\'termQuery\').value=\'\';termSearch(\'\')">Сбросить поиск</button>';
}
V.dict=id=>{
 letterFilter='';
 const letters=[...new Set(glossary.map(([name])=>name[0].toUpperCase()))];
 return head('Словарь')+`<input id="termQuery" value="${esc(DICT[id]?.[0]||'')}" type="search" aria-label="Поиск по словарю" placeholder="Термин или часть определения" oninput="termSearch('')">
 <div class="alpha">${['',...letters].map(l=>`<button data-letter="${esc(l)}" onclick="termSearch(this.dataset.letter)">${esc(l)||'Все'}</button>`).join('')}</div><small class="mute" id="termCount"></small><div id="dl"></div>`
};
function weatherType(code){
 if(code>=95)return 'storm';
 if(code===45||code===48)return 'mist';
 if(code>=71&&code<=77||code===85||code===86)return 'snow';
 if(code>=51)return 'rain';
 return code>=2?'cloudy':'sunny'
}
function weatherHero(code,city,text,temp){
 const kind=weatherType(code);
 return `<section class="weatherHero ${kind}" style="--sky:url(/art/weather/${kind}.webp)"><div class="weatherFx"></div><small>${esc(city)}</small><strong>${temp}</strong><b>${esc(text)}</b></section>`
}
V.weather=async()=>{
 const [w,current]=await Promise.all([loadWX().catch(()=>null),loadCur().catch(()=>null)]);
 if(!w)return head('Погода')+'<div class="card">Не удалось получить прогноз. Проверьте город и подключение.<button class="btn" onclick="draw()">Повторить</button></div>'+cityBox();
 const {d,name}=w,c=current?.weather_code??d.weather_code[0];
 const temp=current?R(current.temperature_2m)+'°':R(d.temperature_2m_min[0])+'…'+R(d.temperature_2m_max[0])+'°';
 return head('Погода')+weatherHero(c,name,wc(c)[1],temp)+`<div class="climate">
 ${[['Сегодня',R(d.temperature_2m_min[0])+'…'+R(d.temperature_2m_max[0])+'°'],['Осадки',(d.precipitation_probability_max[0]??'—')+'%'],['Ветер',R(current?.wind_speed_10m??d.wind_speed_10m_max[0])+' м/с'],['Восход',d.sunrise[0].slice(11)],['Закат',d.sunset[0].slice(11)],['Влажность',current?R(current.relative_humidity_2m)+'%':'—']].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
 <div class="card tipc"><b>Сегодня в саду</b><p>${esc(dayTips(d.temperature_2m_min[0],d.temperature_2m_max[0],d.precipitation_sum[0],d.precipitation_probability_max[0],d.wind_speed_10m_max[0],d.uv_index_max[0])[0]||'Проверьте влажность почвы перед поливом.')}</p></div>
 <h2>Прогноз на неделю</h2>
 ${d.time.map((t,i)=>`<button class="forecastDay" onclick="go('wday',${i})"><img src="/art/weather/${weatherType(d.weather_code[i])}.webp" loading="lazy" alt=""><span><b>${i===0?'Сегодня':dt(t,{weekday:'short',day:'numeric',month:'short'})}</b><small>${wc(d.weather_code[i])[1]} · ${d.precipitation_sum[i]} мм</small></span><b>${R(d.temperature_2m_min[i])}…${R(d.temperature_2m_max[i])}°</b>${glyph('next')}</button>`).join('')}`+cityBox()
};

// Подсказка и подсветка находятся вне прокручиваемого приложения.
let tourState=null;
const walkThrough=[
 [null,'Добро пожаловать!','Я Мила, ваша божья коровка. Покажу, как устроить огород и следить за ним.'],
 ['.hbtn','Мои грядки','Добавьте растение из каталога или впишите своё. Укажите, как часто проверять полив.'],
 ['.tk .chk','Отмечайте полив','Нажмите кружок после полива. Если ошиблись, верните старую дату в истории поливов.'],
 ['#forecast .wcard','Прогноз для сада','Откройте прогноз, чтобы увидеть осадки, ветер и температуру по часам.'],
 ['#nav button:nth-child(3)','Календарь','Выберите месяц и посмотрите, что пора посеять, пересадить или собрать.'],
 ['#nav button:nth-child(4)','Уроки','Начните с доступных уроков. В конце ответьте верно на два вопроса из трёх.'],
 ['.qt button:nth-child(3)','Защита растений','В энциклопедии можно сравнить признаки болезней и найти советы по уходу.'],
 ['.ib[aria-label="Поиск"]','Поиск','Здесь можно найти урок, растение или термин. Звёздочка на странице добавит материал в избранное.'],
 ['.ib[aria-label="Настройки"]','Настройки','Укажите город, выберите светлую или тёмную тему. На слабом телефоне включите лёгкий режим.'],
 ['.ib[aria-label="Профиль"]','Ваш прогресс','В профиле хранятся достижения, пройденные уроки и сведения о VIP.'],
 ['#nav button:last-child','Ещё','Здесь находятся избранное, новости, словарь, рейтинг и все остальные разделы.'],
 [null,'Теперь вы готовы','Начните с «Моих грядок». Чтобы снова встретиться со мной, откройте «Ещё» и выберите экскурсию.']
];
function blockMove(e){if(tourState)e.preventDefault()}
function guideKey(e){
 if(!tourState)return;
 if(e.key==='Escape'){tourEnd();return}
 if(['ArrowRight','ArrowDown','ArrowUp','ArrowLeft','PageUp','PageDown','Home','End',' '].includes(e.key))e.preventDefault();
 if(e.key==='ArrowRight')tourNext()
}
function startTour(n=0){
 if(cur!=='home'||tourState)return;
 if(!app.querySelector('.hbtn')){if(n<30)setTimeout(()=>startTour(n+1),100);return}
 tourState={index:0,steps:walkThrough.filter(([selector])=>!selector||document.querySelector(selector)),y:scrollY,focus:document.activeElement};
 const guide=document.createElement('div');
 guide.id='tour';guide.setAttribute('role','dialog');guide.setAttribute('aria-modal','true');guide.setAttribute('aria-label','Экскурсия по СадоВесту');
 document.documentElement.classList.add('walking');
 app.inert=true;document.getElementById('nav').inert=true;
 document.body.append(guide);
 for(const type of ['touchmove','wheel'])window.addEventListener(type,blockMove,{passive:false});
 window.addEventListener('keydown',guideKey);
 window.addEventListener('resize',positionGuide);
 window.visualViewport?.addEventListener('resize',positionGuide);
 if(window.ResizeObserver){tourState.observer=new ResizeObserver(positionGuide);tourState.observer.observe(app)}
 tourShow()
}
function positionGuide(){
 const guide=document.getElementById('tour');
 if(!tourState||!guide)return;
 const [selector]=tourState.steps[tourState.index];
 const focus=selector?document.querySelector(selector):null;
 const panel=guide.querySelector('.guidePanel'),spot=guide.querySelector('.spot');
 const H=window.visualViewport?.height||innerHeight;
 if(!panel)return;
 const bounds=()=>focus.getBoundingClientRect();
 const fixed=focus?.closest('nav');
 if(focus&&!fixed){
   const b=bounds();
   if(b.top<15||b.bottom>H*.46)window.scrollTo(0,Math.max(0,scrollY+b.top-H*.16))
 }else window.scrollTo(0,0);
 const r=focus?bounds():null;
 spot.hidden=!r;
 if(r)Object.assign(spot.style,{top:r.top-5+'px',left:r.left-5+'px',width:r.width+10+'px',height:r.height+10+'px'});
 const bottom=r?r.top>H/2?Math.max(12,H-r.top+16):14:Math.max(18,Math.round(H*.12));
 panel.style.bottom=bottom+'px';
 const available=(r&&r.top<=H/2?H-r.bottom-18:H-12)-bottom;
 panel.classList.toggle('compact',available<330);
 panel.classList.toggle('short',available<215);
}
function tourShow(){
 if(!tourState)return;
 const {index,steps}=tourState,[selector,title,text]=steps[index];
 const node=document.getElementById('tour');
 node.innerHTML=`<div class="spot"></div>${selector?'':'<div class="dim"></div>'}<section class="guidePanel">
 <img src="/art/guide.webp" alt="Мила" width="160" height="192">
 <div class="guideCard"><div class="guideMeta"><span>МИЛА · ${index+1} / ${steps.length}</span><button onclick="tourEnd()">Закрыть ×</button></div>
 <div aria-live="polite"><strong>${title}</strong><p>${text}</p></div>
 <div class="guideActions">${index?'<button onclick="tourNext(-1)">Назад</button>':''}<button id="guideNext" onclick="tourNext()">${index===steps.length-1?'Готово':'Дальше →'}</button></div></div></section>`;
 positionGuide();
 document.getElementById('guideNext').focus({preventScroll:true})
}
function tourNext(by=1){
 if(!tourState)return;
 tourState.index=Math.max(0,tourState.index+by);
 if(tourState.index>=tourState.steps.length)tourEnd();else tourShow()
}
function tourEnd(){
 if(!tourState)return;
 const {y,focus,observer}=tourState;tourState=null;
 observer?.disconnect();
 document.getElementById('tour')?.remove();
 document.documentElement.classList.remove('walking');
 app.inert=false;document.getElementById('nav').inert=false;
 for(const type of ['touchmove','wheel'])window.removeEventListener(type,blockMove);
 window.removeEventListener('keydown',guideKey);
 window.removeEventListener('resize',positionGuide);
 window.visualViewport?.removeEventListener('resize',positionGuide);
 SET.toured=true;saveSet();window.scrollTo(0,y);
 if(focus?.isConnected)focus.focus({preventScroll:true})
}
function maybeTour(){if(!SET.toured&&me?.profile&&cur==='home')startTour()}
