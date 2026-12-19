const skillNames=['Новичок','Средний','Мастер'];
const userLevel=()=>Math.max(0,['Новичок','Любитель','Опытный'].indexOf(me.profile?.level));
const passages=[
 ['Любовь к садоводству — семя, которое, будучи однажды посеяно, уже не погибает.','Гертруда Джекилл','Wood and Garden, гл. I','https://www.gutenberg.org/cache/epub/36279/pg36279-images.html'],
 ['Хоть я и старик, садовник я ещё молодой.','Томас Джефферсон','Письмо Чарльзу Уиллсону Пилу, 1811','https://tjrs.monticello.org/letter/1355'],
 ['Сколько себя помню, цветы всегда были мне дорогими друзьями.','Селия Такстер','An Island Garden','https://www.gutenberg.org/files/78885/78885-h/78885-h.htm'],
 ['Мало хорошо выращивать растения. Нужно ещё умело находить им место.','Гертруда Джекилл','Wood and Garden, с. 279','https://www.gutenberg.org/files/36279/36279-h/36279-h.htm'],
 ['Нет для меня занятия приятнее возделывания земли.','Томас Джефферсон','Письмо Чарльзу Уиллсону Пилу, 1811','https://tjrs.monticello.org/letter/1354'],
 ['Каждая травинка, пробившаяся из земли, каждый скромный сорняк были мне дороги.','Селия Такстер','An Island Garden','https://www.gutenberg.org/files/78885/78885-h/78885-h.htm'],
 ['Неудачу в одном возмещает успех в другом.','Томас Джефферсон','Письмо Чарльзу Уиллсону Пилу, 1811','https://tjrs.monticello.org/letter/1354']
];
function dayIndex(d=new Date()){return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)}
function quoteToday(){
 const [q,a]=passages[dayIndex()%passages.length];
 return `<button class="dayInk" onclick="go('quotes')"><span>«${q}»</span><small>${a} ↗</small></button>`
}
V.quotes=()=>head('Цитаты')+'<p class="mute">Из книг и писем о саде. Фрагменты в переводе на русский язык.</p>'+passages.map((_,i)=>{
 const [q,a,title,url]=passages[(dayIndex()+i)%passages.length];
 return `<article class="card journalInk">${i?'':'<small>СЕГОДНЯ</small>'}<p>«${q}»</p><b>${a}</b><a href="${url}" rel="noopener" target="_blank">${title} ↗</a></article>`
}).join('');
function dailyHint(){
 const choices=HACKS.map((h,i)=>i).filter(i=>HACKS[i][4]===userLevel());
 const i=choices[dayIndex()%choices.length],h=HACKS[i];
 return `<button class="fieldHint" onclick="go('hacks',${i})"><small>СОВЕТ ДНЯ · ${skillNames[h[4]]}</small><b>${esc(h[1])} ↗</b>${esc(h[3])}</button>`
}
function freshDay(){
 const slot=document.getElementById('fieldDay');
 if(slot&&slot.dataset.date!==String(dayIndex())){slot.innerHTML=quoteToday();document.getElementById('fieldTip').innerHTML=dailyHint();slot.dataset.date=dayIndex()}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)freshDay()});
(function checkDate(){let d=new Date();d.setHours(24,0,1,0);setTimeout(()=>{freshDay();checkDate()},Math.max(1000,d-Date.now()))})();
let hackLevel=null,hackGroup='Все';
function levelBar(active,call){
 return '<div class="skillTabs">'+skillNames.map((x,j)=>`<button aria-pressed="${j===active}" onclick="${call}(${j})">${x}</button>`).join('')+'</div>'
}
function chooseHack(n){hackLevel=n;hackGroup='Все';curArg=undefined;draw()}
function hackFilter(val){hackGroup=val;curArg=undefined;draw()}
V.hacks=id=>{
 if(Number.isInteger(id)&&HACKS[id]){hackLevel=HACKS[id][4];hackGroup='Все'}
 const level=hackLevel??userLevel();
 const ids=HACKS.map((h,i)=>i).filter(i=>HACKS[i][4]===level);
 if(ids.includes(id))ids.unshift(...ids.splice(ids.indexOf(id),1));
 const cats=[...new Set(ids.map(i=>HACKS[i][0]))];
 const list=ids.filter(i=>hackGroup==='Все'||hackGroup==='Расчёты'&&fieldTools[i]||HACKS[i][0]===hackGroup);
 if(ids.some(i=>fieldTools[i]))cats.unshift('Расчёты');
 return head('Лайфхаки')+levelBar(level,'chooseHack')+`<select aria-label="Тема" onchange="hackFilter(this.value)">${['Все',...cats].map(c=>`<option value="${esc(c)}" ${c===hackGroup?'selected':''}>${c==='Все'?'Все темы':esc(c)}</option>`).join('')}</select>
 <p class="mute">${['Первые опыты с тем, что есть под рукой.','Разбираем причины и исправляем ошибки.','Ставим опыты и проверяем гипотезы.'][level]} Приёмов — ${list.length}</p>`+
 chunk('fieldHacks',list,i=>{
  const [cat,title,why,how]=HACKS[i];
  return `<details class="card trick" ${i===id?'open':''}><summary><small>${esc(cat)}</small><b>${esc(title)}</b>${esc(why)}</summary><p>${esc(how)}</p>${fieldTool(i)}${bm('h:'+i)}</details>`
 })
};
const pathways=[
 ['Первые шаги','Выберите одну цель и попробуйте простой способ ухода.',[
 [9,'Определите цель','Что вы хотите получить к концу сезона? Выберите одну культуру и запишите, как поймёте, что получилось.'],
 [237,'Оцените условия','Запишите, сколько света, воды и места уже есть. Если место готово, сразу переходите к следующему шагу.'],
 [2,'Познакомьтесь с почвой','Сравните, как быстро вода впитывается в двух точках. Отметьте, где дольше сохраняется влага.'],
 [6,'Уточните стадию роста','Найдите описание текущего этапа развития растения. Определите, какое изменение ожидаете увидеть следующим.'],
 [239,'Проверьте полив','Проверьте влажность у корней после полива. Запишите, сколько воды было достаточно.'],
 [244,'Зафиксируйте результат','Раз в неделю отмечайте появление новых листьев, цветков или плодов. Сравните с предыдущей записью.']]],
 ['Устойчивый уход','Разберите одну проблему за неделю.',[
 [8,'Найдите слабое место','Что повторяется чаще всего? Сфотографируйте симптом и запишите дату, погоду и недавний уход.'],
 [245,'Найдите здоровый пример','Сравните два растения одного сорта. Чем отличаются места, в которых они растут?'],
 [239,'Проверьте влажность','Сравните грунт у корней в одно и то же время и на одинаковой глубине.'],
 [7,'Измените одно условие','Выберите одно посильное изменение ухода. Остальное на время наблюдений оставьте прежним.'],
 [2,'Проследите за почвой','Отметьте, образуется ли корка и где задерживается вода. Сравните с исходным состоянием.'],
 [244,'Оцените результат','Посмотрите снимки за неделю. Запишите, какие изменения повторились и что требует ещё одной проверки.']]],
 ['Свой эксперимент','Проверьте один приём в условиях своего сада.',[
 [247,'Поставьте вопрос','Сформулируйте проверяемое предположение, например о влиянии мульчи на влажность.'],
 [245,'Найдите сравнимые пары','Подберите растения одного сорта и возраста с близкими условиями освещения.'],
 [247,'Распределите варианты','В каждой паре выберите жребием растение для нового приёма. Второму оставьте привычный уход.'],
 [239,'Уточните метод','Выберите один показатель и одинаковый способ измерения, например глубину увлажнения через час после полива.'],
 [245,'Сравните результаты','Запишите разницу отдельно для каждой пары. Проверьте, везде ли эффект направлен в одну сторону.'],
 [244,'Обозначьте границы вывода','Запишите условия опыта, исключения и фактор, который проверите в следующий раз.']]]];
const pathKey=i=>'sv_plan64_'+me.id+'_'+(i===3?JSON.stringify(['level','place','stage','crop','goal','pace','light','access'].map(k=>me.profile[k])):i);
const stepsDone=i=>{try{return JSON.parse(localStorage.getItem(pathKey(i))||'[]')}catch{return []}};
function toggleStep(i,j){
 const steps=stepsDone(i);
 try{localStorage.setItem(pathKey(i),JSON.stringify(steps.includes(j)?steps.filter(x=>x!==j):steps.concat(j)))}catch{return toast('Не удалось сохранить отметку',1)}
 draw('soft');
}
function selectAcademyPage(n){curArg=n;draw()}
V.paths=(i)=>{
 const personal=me.profile?.survey===1;
 if(i==null)i=personal?3:userLevel();
 const [title,sub,steps]=i===3?makeRoute(me.profile):pathways[i],done=stepsDone(i);
 return head('С чего начать')+(personal?'<button class="btn ghost" onclick="selectAcademyPage(3)">Мой план</button>':'')+levelBar(i,'selectAcademyPage')+
 `<section class="pathTop"><small>${i===3?'МОЙ ПЛАН':'ОБЩИЙ МАРШРУТ'} · ${done.length} / ${steps.length}</small><strong>${esc(title)}</strong>${esc(sub)}<progress value="${done.length}" max="${steps.length}"></progress></section>
 <button class="btn ghost" onclick="editSurvey()">${personal?'Изменить ответы':'Составить личный план'} →</button>
 <p class="mute">${done.length===steps.length?'Маршрут пройден!':'Начните с актуального шага. Если что-то уже сделано, отметьте «Готово». Отметки сохраняются на этом устройстве.'}</p>`+steps.map(([id,name,work],j)=>{
 const video=id>=237&&id<=246?`<button onclick="go('film',${id-237})">▶ Видео</button>`:'';
 const lesson=`<button onclick="go('lesson',${id})">Урок ${id} →</button>`;
 return `<div class="waypoint" style="--lag:${j*95}ms"><span>${done.includes(j)?'✓':j+1}</span><article><h2>${name}</h2><p>${work}</p>
 <div>${me.profile.format===0?video+lesson:lesson+video}<button aria-pressed="${done.includes(j)}" onclick="toggleStep(${i},${j})">${done.includes(j)?'Выполнено ✓':'Готово'}</button></div></article>${j<steps.length-1?'<i>↓</i>':''}</div>`}).join('')
};
function schoolLinks(){
 return `<div class="schoolLinks"><button onclick="go('paths')">С чего начать <span>${me.profile?.survey?'Мой план':'Подобрать план'} →</span></button><button onclick="go('films')">Видеоуроки <span>10 фильмов ▶</span></button></div>`
}
const movieNames=["Где разбить грядку", "Глубина посева", "Полив до корней", "Пересадка без рывка", "Мульча с зазором", "Сколько выпало дождя", "Полив по весу горшка", "Календарь урожая", "Край или середина", "Проверка капельниц"];
let movieSpeed=1;
let movieBook,movieChecks, movieContinuous=true;
function moviesDone(){
 try{return new Set(JSON.parse(localStorage.getItem('sv_film61_'+me.id)||'[]').filter(v=>Number.isInteger(v)&&v>=0&&v<movieNames.length))}catch{return new Set()}
}
V.films=()=>{
 const done=moviesDone();
 return head('Видеоуроки')+'<p class="mute">Просмотрено '+done.size+' из 10 · В каждом видео пять шагов и две задачи с разбором. Можно смотреть подряд или повторить отдельный шаг.</p>'+movieNames.map((name,i)=>`<button class="filmLink" onclick="go('film',${i})"><img src="/film/study${i}.webp" alt=""><span><small>${String(i+1).padStart(2,'0')} · 01:24 ${done.has(i)?' · ✓ Просмотрено':''}</small>${name}</span>▶</button>`).join('')
}
V.film=async i=>{
 i=Number(i);
 try{movieBook??=await fetch('/film/chapters.json?v=65').then(r=>r.json())}catch{}
 try{movieChecks??=await fetch('/film/checks.json?v=65').then(r=>r.json())}catch{}
 const lesson=237+i;
 return head('Видео '+(i+1)+' из 10')+`<h2>${movieNames[i]}</h2>
 <video id="filmPlayer" aria-label="${movieNames[i]}" controls playsinline preload="metadata" poster="/film/study${i}.webp" src="/film/${i}.mp4?v=65" ontimeupdate="movieTick(this)" onloadedmetadata="this.playbackRate=movieSpeed" onended="filmFinished(this,${i})" onerror="filmError()"></video>
 <progress class="sceneProgress" max="84" value="0" aria-label="Прогресс видео"></progress>
 <div class="watchControls">${[0.75,1,1.25].map(n=>`<button aria-pressed="${n===movieSpeed}" onclick="watchSpeed(${n})">${n}×</button>`).join('')}</div>
 <div class="stepRail">${Array.from({length:7},(_,j)=>`<button aria-label="${j===6?'Практикум':'Шаг '+(j+1)}" onclick="jumpPart(${j})" aria-current="${j===0}">${j===6?'Бонус':j+1}</button>`).join('')}</div>
 <p id="filmNote" class="mute">Нажмите ▶ или выберите шаг.</p>
 <div id="stepExplain"></div>
 <div id="bonusCheck" hidden>${movieChecks?`<div class="sceneOptions">${movieChecks[i].slice(2,4).map((ans,k)=>`<button aria-pressed="false" onclick="answerScene(${k},this)">${esc(ans)}</button>`).join('')}</div><div role="status" id="sceneAnswer"></div>`:''}</div>
 <button class="repeatScene" onclick="jumpPart(Math.min(6,Math.floor(document.getElementById('filmPlayer').currentTime/12)))">↻ Повторить этот фрагмент</button>
 <label class="filmAuto"><input type="checkbox" onchange="pauseForAnswer=this.checked" ${pauseForAnswer?'checked':''}> Пауза перед ответами</label>
 <details class="filmTip"><summary>Что попробовать самому</summary><p>${[
 'Наметьте контур верёвкой. Попробуйте дотянуться до середины с обеих сторон, затем сократите ширину, если пришлось наступить внутрь.',
 'Сделайте палочкой три лунки рядом. Измерьте каждую до посева и сравните с глубиной на пакете.',
 'После полива проверьте землю сбоку от корней. Если намок только верх, дайте воде впитаться и повторите проверку.',
 'Поставьте пустой стаканчик в лунку. Поперёк положите палочку и сравните уровень почвы с верхом будущего кома.',
 'Осмотрите основание растения с другой стороны. Уберите солому, которая касается стебля.',
 'Если за ночь выпало 3 мм осадков, то на 2 м² пришлось 6 л воды. Проверьте почву, прежде чем менять режим полива.',
 'Сравните массу до и после полива одного горшка. У второго горшка заведите отдельную запись.',
 'Сложите три недельных сбора. Перепроверьте, что дни без урожая не перепутаны с пропущенными записями.',
 'Вычтите массу урожая среднего куста из крайнего в каждом ряду. Минус показывает, где выиграла середина.',
 'Поменяйте местами стаканы у первой и второй капельницы. Если большой объём остался на том же месте, изучите эту точку линии.'
 ][i]}</p></details>
 <label class="filmAuto"><input type="checkbox" ${movieContinuous?'checked':''} onchange="movieContinuous=this.checked"> Смотреть подряд до десятого видео</label>
 <div id="filmEnd" hidden><button class="btn" onclick="filmPractice(${lesson})">Далее · практика →</button>
 ${i<movieNames.length-1?`<button class="btn ghost" onclick="nextMovie(${i+1})">Следующее видео →</button>`:'<button class="btn ghost" onclick="go(\'films\')">Все видеоуроки</button>'}</div>
 ${movieBook?`<details class="card transcript"><summary>Прочитать урок</summary><p>${esc(movieBook[i][1])}</p>${movieBook[i].slice(2).map(([h,t],j)=>`<b>${j+1}. ${esc(h)}</b><p>${esc(t)}</p>`).join('')}${movieChecks?`<b>Практикум</b><p>${esc(movieChecks[i][1])}</p><p>${esc(movieChecks[i][4])}</p>`:''}<button class="btn" onclick="filmPractice(${lesson})">К практике →</button></details>`:''}`
};
function watchSpeed(n){
 movieSpeed=n;document.getElementById('filmPlayer').playbackRate=n;
 document.querySelectorAll('.watchControls button').forEach((b,j)=>b.setAttribute('aria-pressed',String(n===[.75,1,1.25][j])))
}
let pauseForAnswer=false;
function answerScene(k,btn){
 const i=Number(curArg),entry=movieChecks[i];
 document.getElementById('filmPlayer').pause();
 document.querySelectorAll('.sceneOptions button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 document.getElementById('sceneAnswer').textContent=(k===i%2?'Верно. ':'Проверьте ещё раз. ')+entry[4];
}
function movieTick(v){
 if(!v.isConnected||v.ended||v.error||cur!=='film')return;
 const t=v.currentTime,j=Math.min(6,Math.floor(t/12)),reveal=t>=j*12+6;
 const moment=j*2+Number(reveal&&j>=5);
 document.querySelector('.sceneProgress').value=t;
 if(pauseForAnswer&&j>=5&&!reveal&&t>=j*12+5&&v.dataset.pausedAt!==String(j)){
  v.dataset.pausedAt=j;
  v.pause();
  document.getElementById('filmNote').textContent='Подумайте над ответом. Нажмите ▶ для разбора.';
  return;
 }
 if(v.dataset.part==moment)return;
 v.dataset.part=moment;
 const bonus=movieChecks?.[curArg],line=movieBook?.[curArg]?.[j+2];
 const tip=document.getElementById('stepExplain');
 tip.textContent=j===6&&bonus?(reveal?bonus[4]:bonus[1]):line?(j===5&&!reveal?line[1].split("?")[0]+"?":line[1]):'';
 document.getElementById('bonusCheck').hidden=j!==6||!bonus;
 document.querySelectorAll('.stepRail button').forEach((b,k)=>b.setAttribute('aria-current',String(k===j)));
 document.getElementById('filmNote').textContent=j===6?'Практикум · '+(bonus?.[0]||'Самопроверка'):'Шаг '+(j+1)+' из 6 · '+(line?.[0]||'');
}
function jumpPart(j){
 const v=document.getElementById('filmPlayer');
 delete v.dataset.pausedAt;
 delete v.dataset.part;
 document.getElementById('filmEnd').hidden=true;
 const status=document.getElementById('sceneAnswer');
 if(status)status.textContent='';
 document.querySelectorAll('.sceneOptions button').forEach(b=>b.setAttribute('aria-pressed','false'));
 v.currentTime=j*12;
 v.scrollIntoView({block:'nearest'});
 v.play().catch(()=>filmError())
}
async function nextMovie(i){
 curArg=i;
 await draw();
 const v=document.getElementById('filmPlayer');
 if(!v||cur!=='film'||curArg!==i)return;
 try{await v.play()}catch{if(v.isConnected&&!v.error)document.getElementById('filmNote').textContent='Нажмите ▶, чтобы продолжить просмотр.'}
}
function filmPractice(id){
 if(stack.at(-1)?.[0]==='lesson'&&stack.at(-1)[1]===id)back();
 else go('lesson',id)
}
function filmFinished(v,i){
 if(!v.isConnected||cur!=='film'||Number(curArg)!==i)return;
 document.querySelector('.sceneProgress').value=84;
 const done=moviesDone();done.add(i);
 try{localStorage.setItem('sv_film61_'+me.id,JSON.stringify([...done]))}catch{}
 if(i<movieNames.length-1&&movieContinuous)return nextMovie(i+1);
 const end=document.getElementById('filmEnd');
 end.hidden=false;
 document.getElementById('filmNote').textContent='Видео и практикум завершены. Просмотрено '+done.size+' из 10.';
 end.scrollIntoView({block:'nearest'});
}
function filmError(){
 const note=document.getElementById('filmNote');
 if(note)note.textContent='Не удалось открыть видео. Попробуйте снова или раскройте текст урока.';
}
// Номера соответствуют постоянным индексам карточек в избранном.
const fieldTools={
 6:['Всхожесть',['Посеяно, шт.','Взошло, шт.'],[20,16],([a,b])=>{
  if(!a||b>a||!Number.isInteger(a)||!Number.isInteger(b))return 'Укажите целые количества. Всходов не может быть больше, чем семян.';
  return 'В этой пробе взошло '+fieldNumber(100*b/a)+' % семян.'
 }],
 7:['Расход капельницы',['Собрано, мл','За сколько минут','Объём запаса, л'],[125,15,2],([a,b,c])=>a*b*c?'При неизменном потоке расход составит '+fieldNumber(60*a/b)+' мл/ч. Запаса хватит примерно на '+fieldNumber(1000*c*b/(60*a))+' ч.':'Все три значения должны быть больше нуля.'],
 51:['Сбор дождя',['Площадь проекции крыши, м²','Дождь, мм','Свободно в бочке, л'],[24,8,150],([a,b,c])=>a?'До потерь с крыши поступит до '+fieldNumber(a*b)+' л. Возможный перелив — до '+fieldNumber(Math.max(0,a*b-c))+' л.':'Площадь должна быть больше нуля.'],
 75:['Три точки полива',['Начало, мл','Середина, мл','Конец, мл'],[90,92,220],v=>{
  const [a,b,c]=[...v].sort((x,y)=>x-y);
  return 'Медиана — '+fieldNumber(b)+' мл. Размах — '+fieldNumber(c-a)+' мл. '+(c===a?'Расходы совпали.':'Повторите замер в тех же точках за то же время.')
 }],
 103:['Вес горшка',['После стекания, г','Сейчас, г'],[840,695],([a,b])=>a*b?(a>=b?'Масса снизилась на '+fieldNumber(a-b)+' г. Проверьте грунт перед поливом.':'Горшок стал тяжелее. Сверьте поддон и условия взвешивания.'):'Укажите массу горшка в граммах.']
};
const fieldNumber=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2});
function fieldTool(i){
 const tool=fieldTools[i];
 if(!tool)return '';
 const [label,fields,example,compute]=tool;
 return `<fieldset class="fieldTool" oninput="recalculate(this,${i})"><legend>${label}</legend>${fields.map((f,k)=>`<label>${f}<input id="field-${i}-${k}" type="text" inputmode="decimal" maxlength="10" value="${example[k]}"></label>`).join('')}<small>Замените пример своими данными</small><output aria-live="polite">${compute(example)}</output></fieldset>`;
}
function recalculate(box,i){
 const inputs=[...box.querySelectorAll('input')].map(e=>e.value.trim().replace(',','.'));
 box.querySelector('output').textContent=inputs.every(x=>/^\d+(\.\d+)?$/.test(x))?fieldTools[i][3](inputs.map(Number)):'Заполните все поля неотрицательными числами.';
}
