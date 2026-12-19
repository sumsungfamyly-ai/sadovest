const menuKeys=['news','plants','weather','moon','hacks','tests','dict','marks','files','board','profile','settings','vip','support','faq','tour'];
function menuIcon(key){
 const pos={paths:'0 0',films:'100% 0',film:'100% 0',quotes:'0 100%'};
 if(key==='vip'&&cur==='vip')return '<img class="art clubBug" src="/art/guide.webp" alt="">';
 if(Object.hasOwn(pos,key))return '<span class="art menuArt newArt" aria-hidden="true" style="background-position:'+pos[key]+'"></span>';
 const aliases={lesson:'plants',lessons:'plants',wday:'weather',admin:'settings',promo:'vip',testrun:'tests',search:'plants',pestinfo:'tour'};
 const i=menuKeys.indexOf(aliases[key]||key);
 if(i<0)return art(7);
 return '<span class="art menuArt" aria-hidden="true" style="background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*100/3)+'%"></span>';
}
function seasonMark(){
 return `<svg class="svMark" viewBox="0 0 64 64" aria-hidden="true">
 <defs><linearGradient id="svPine" x2=".85" y2="1"><stop stop-color="#22867c"/><stop offset="1" stop-color="#063635"/></linearGradient></defs>
 <rect x="1" y="1" width="62" height="62" rx="21" fill="url(#svPine)"/>
 <rect x="4" y="4" width="56" height="56" rx="18" stroke="#efd89a" stroke-opacity=".65" fill="none"/>
 <path fill="#ffdf92" d="M44 18C38 9 17 14 18 25c1 11 24 8 21 18-2 7-15 6-20-2l-3 7c9 8 27 6 30-5 4-15-22-14-21-21 1-6 11-5 14 0Z"/>
 <path fill="#b5edaf" d="M35 30Q37 19 53 17 51 32 35 30Z"/><path d="M33 32 48 22" stroke="#126151" stroke-width="1.6"/>
 ${seasonIndex===0?'<g transform="translate(13,33)" stroke="#efffff" stroke-width="1.7" stroke-linecap="round"><path d="M0-6V6M-5-3 5 3M-5 3 5-3"/></g>':''}</svg>`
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
function milaTopics(){
 return [
 ['plants','Курсы','Я Мила! С VIP тебе доступны все '+me.total+' уроков. Выбери тему, пройди практику и проверь себя в тесте.'],
 ['dict','Справочник','Покажу полные карточки растений, болезней и вредителей. Сравни признаки с тем, что видишь на грядке.'],
 ['files','Пособия','Загляни в раздел «Материалы PDF». Читай все 40 пособий здесь или нажми на обложку, чтобы получить файл в чате.'],
 ['support','Поддержка','Если нужен совет, открой «Поддержку». Опиши, что изменилось на грядке, и прикрепи фотографию для эксперта.']
 ]
}
let milaTimeout;
function milaSlide(i=0,auto=false){
 clearTimeout(milaTimeout);
 const scene=document.getElementById('milaClub');
 if(!scene)return;
 const topics=milaTopics(),[k,title,copy]=topics[i];
 scene.dataset.topic=i;
 const talk=scene.querySelector('.milaTalk');
 talk.innerHTML='<small>МИЛА · '+(i+1)+' / 4</small><b>'+title+'</b><span>'+copy+'</span>';
 scene.querySelectorAll('[data-mila]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 const play=scene.querySelector('.milaPlay');
 play.textContent=auto?'Ⅱ Пауза':'▶ Рассказ';
 play.onclick=()=>milaSlide(i===3&&!auto?0:i,!auto);
 scene.querySelector('.milaNext').onclick=()=>milaSlide((i+1)%4,false);
 scene.querySelector('.milaNext').textContent=i===3?'К началу ↺':'Далее →';
 if(liveMotion()){
  talk.animate?.([{opacity:.5,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:330});
  scene.querySelector('img').animate?.([{rotate:'0deg'},{rotate:'-7deg'},{rotate:'0deg'}],{duration:600});
 }
 if(auto)milaTimeout=setTimeout(()=>{
   if(!scene.isConnected)return;
   if(document.hidden||i===3)milaSlide(i,false);else milaSlide(i+1,true)
 },10500)
}
V.vip=()=>head('VIP-клуб')+`<section id="milaClub">
 <div class="clubTitle"><b>В гостях у Милы</b><span>${me.vip?'VIP до '+fd(me.vip_until):'Что входит в VIP'}</span></div>
 <div class="milaStage"><img src="/art/guide.webp" alt="Мила"><div class="milaTalk" aria-live="polite"></div></div>
 <div class="milaControls"><button class="milaPlay"></button><button class="milaNext"></button></div>
 <div class="milaTabs">${milaTopics().map(([k,title],j)=>`<button data-mila onclick="milaSlide(${j})">${menuIcon(k)}${title}</button>`).join('')}</div>
 </section>
 <div class="card vipDetails">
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
 SET.toured=true;saveSet();setTimeout(celebrateVisit,150);window.scrollTo(0,y);
 if(focus?.isConnected)focus.focus({preventScroll:true})
}
function maybeTour(){if(!SET.toured&&me?.profile&&cur==='home')startTour();else celebrateVisit()}
