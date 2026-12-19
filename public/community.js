// Карточки рейтинга содержат только публичные поля.
const dayWord=n=>n+' '+(n%100>=11&&n%100<=14?'дней':n%10===1?'день':[2,3,4].includes(n%10)?'дня':'дней');
const gardenDate=g=>g.since==null?'':new Date(g.since*86400000).toLocaleDateString('ru-RU',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
let fireSerial=0;
function gardenFire(){
 const id='ember'+(++fireSerial);
 return `<svg class="gardenFire" viewBox="0 0 128 148" aria-hidden="true"><defs>
 <linearGradient id="${id}" x2=".2" y2="1"><stop stop-color="#ffce53"/><stop offset=".44" stop-color="#ff8924"/><stop offset="1" stop-color="#ec391a"/></linearGradient></defs>
 <path fill="url(#${id})" d="M60 4C58 40 21 45 31 80Q20 76 18 58C-15 110 29 143 64 142C115 141 136 85 100 42Q101 68 89 70C95 39 80 21 60 4Z"/>
 <path fill="#ffda58" d="M67 49C64 77 36 79 41 106Q31 103 31 91C15 128 63 154 91 125C107 107 94 85 84 78Q85 92 79 94Q82 70 67 49"/>
 <path fill="#fff8c7" d="M61 92Q59 104 49 115C35 144 91 145 78 114Q72 101 61 92"/>
 <path fill="#fff5ab" d="M32 32Q24 21 41 13Q41 28 32 32M95 24Q100 12 89 6Q88 18 95 24"/></svg>`
}
function gardenStats(g){
 return `<div class="runStrip"><div>${gardenFire()}<b>${dayWord(g.streak)}</b><small>Серия</small></div><div><b>${g.days==null?'—':dayWord(g.days)}</b><small>В сервисе</small></div><div><b>${dayWord(g.best)}</b><small>Рекорд</small></div></div>`
}
function myGardenCard(){
 const g=me.garden;if(!g)return '';
 return `<div class="card gardenID"><small>МОЙ НИК В РЕЙТИНГЕ</small><h2>${esc(g.nick)}</h2>${g.bio?'<p>'+esc(g.bio)+'</p>':''}
 ${gardenStats(g)}<p class="mute">${g.since!=null?'В СадоВест с '+gardenDate(g)+'. ':''}Заходите в приложение каждый день. Новый день начинается в 00:00 по Москве.</p>
 <button class="btn ghost" onclick="editGarden(me.garden,false)">Изменить профиль</button></div>`
}
function gardenDialog(content,css=''){
 const modal=document.createElement('dialog');
 modal.className='awardDialog socialDialog '+css;
 modal.innerHTML=content;
 document.body.appendChild(modal);
 modal.onclose=()=>modal.remove();
 modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)modal.close()}});
 modal.showModal();
 if(liveMotion())modal.animate?.([{opacity:.1,transform:'translateY(45px) scale(.92)'},{opacity:1,transform:'translateY(-4px) scale(1.01)'},{transform:'none'}],{duration:380,easing:'ease-out'});
 return modal
}
let pendingRun=false;
function celebrateVisit(){
 if(!pendingRun||!me?.profile||!me.garden||document.hidden||cur!=='home'||document.querySelector('#tour,#splash,dialog[open]'))return;
 pendingRun=false;
 const n=me.garden.streak;
 const dialog=gardenDialog(`<div class="fireHalo">${gardenFire()}${Array.from({length:15},(_,i)=>`<i style="--angle:${i*24}deg;--lag:${i%4*.09}s"></i>`).join('')}</div>
 <small>САДОВЕСТ · СЕРИЯ ВХОДОВ</small><h2>${dayWord(n)} подряд</h2>
 <div class="weekGlow">${Array.from({length:7},(_,i)=>{const d=Math.floor((n-1)/7)*7+i+1;return `<span class="${d<=n?'lit':''}" style="--lag:${i*.07}s">${d}</span>`}).join('')}</div>
 <p>${n===1?'Первый огонёк зажжён!':'Сегодняшний вход засчитан.'} Загляните завтра, чтобы продолжить серию.</p>
 <button class="btn" onclick="this.closest('dialog').close()">В сад</button>`,'fireCard');
 if(SET.sound)SND.reward();
 const timer=setTimeout(()=>dialog.close(),4700);
 dialog.addEventListener('close',()=>clearTimeout(timer))
}
let lastGardenDay=Math.floor((Date.now()+10800000)/86400000);
async function checkGardenDay(){
 if(!me||document.hidden)return;
 const today=Math.floor((Date.now()+10800000)/86400000);
 if(today!==lastGardenDay){
  try{await refresh();lastGardenDay=today;if(['home','profile','board'].includes(cur))await draw('soft')}catch{}
 }
 celebrateVisit()
}
document.addEventListener('visibilitychange',checkGardenDay);
setInterval(checkGardenDay,60000);
let boardInfo,adminPeople=[],gardenGuests=[];
function lookGarden(i){
 const g=i<0?boardInfo.you:boardInfo.items[i];
 const modal=gardenDialog(`<div class="visitorTop"><span>${esc([...g.nick][0])}</span><small>${g.guest?'Гостевой профиль':g.me?'Ваш профиль':'Садовод'}${g.rank?' · № '+g.rank:''}</small></div><h2>${esc(g.nick)}</h2>
 ${g.bio?'<p>'+esc(g.bio)+'</p>':''}
 ${gardenStats(g)}<p>${g.since!=null?'С нами с '+gardenDate(g)+'<br>':''}Пройдено уроков · ${g.score}</p>
 ${g.guest?'<small>Данные внесены администратором вручную.</small>':''}
 ${me.admin||g.me?'<button class="btn editOpen">Изменить профиль</button>':''}
 <button class="btn ghost" onclick="this.closest('dialog').close()">Закрыть</button>`);
 const edit=modal.querySelector('.editOpen');
 if(edit)edit.onclick=()=>{modal.close();editGarden(g,me.admin)}
}
V.board=async()=>{
 const data=boardInfo=await api('lb');
 const {you,items,total}=data;
 return head('Рейтинг')+`<button class="leaderIntro myRank" onclick="lookGarden(-1)"><small>МОЙ ПРОФИЛЬ →</small><strong>${you.rank?'Место '+you.rank+' из '+total:me.garden.visibility==='hide'?'Профиль скрыт':'Пройдите первый урок'}</strong>
 <span>${esc(you.nick)} · ${you.score} из ${me.total}</span><progress value="${you.score}" max="${me.total}"></progress></button>
 <p class="mute">Нажмите на участника, чтобы посмотреть серию и стаж. При равном числе уроков место общее.</p>
 ${items.length?`<div class="podium">${items.slice(0,3).map((g,i)=>`<div style="--d:${i*80}ms"><button onclick="lookGarden(${i})"><span class="medal">${g.rank}</span><b>${esc(g.nick)}${g.guest?' · гость':''}</b><strong>${g.score}</strong></button></div>`).join('')}</div>
 <h2>Пройденные уроки</h2>${items.map((g,i)=>`<button class="rankRow ${g.me?'yourRow':''}" onclick="lookGarden(${i})"><span>${g.rank}</span><b>${esc(g.nick)}${g.me?' · вы':''}${g.guest?' · гость':''}<small>${dayWord(g.streak)} подряд</small></b><strong>${g.score}</strong> ›</button>`).join('')}`:'<p>Здесь пока нет участников.</p>'}
 <button class="btn" onclick="tab('lessons')">К урокам</button>`
};
function editGarden(g={guest:true,nick:'',score:0,streak:0,days:1},admin=true){
 const guest=g.guest;
 const field=(label,name,value,max)=>`<label>${label}<input name="${name}" type="number" required min="${name==='days'?1:0}" max="${max}" value="${value}"></label>`;
 const modal=gardenDialog(`<form class="editGarden"><h2>${guest?'Гостевой профиль':'Профиль садовода'}</h2>
 <label>Публичный ник<input name="nick" required minlength="2" maxlength="24" value="${esc(g.nick)}"></label>
 <label>О себе<input name="bio" maxlength="100" value="${esc(g.bio||'')}" placeholder="Что вы выращиваете?"></label>
 ${guest?field('Пройдено уроков','score',g.score,me.total)+field('Дней в сервисе','days',g.days,36500)+field('Серия дней','streak',g.streak,36500):
 admin?`<label>В рейтинге<select name="visibility">${[['auto','После первого урока'],['show','Показывать всегда'],['hide','Скрыть']].map(([v,t])=>`<option value="${v}" ${g.visibility===v?'selected':''}>${t}</option>`).join('')}</select></label>`:''}
 <small>${guest?'Карточка будет отмечена как гостевая. Серия и уроки обновляются вручную.':'Ник и описание видны другим участникам. Не указывайте телефон или адрес.'}</small>
 <output role="alert"></output>
 <button class="btn">Сохранить</button>
 ${guest&&g.id?'<button class="btn ghost" name="removeGuest" value="1">Удалить гостя</button>':''}
 <button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Отмена</button></form>`);
 const form=modal.querySelector('form');
 form.onsubmit=async e=>{
  e.preventDefault();const b=Object.fromEntries(new FormData(form));
  if(guest){
   b.guestId=g.id;b.remove=e.submitter?.name==='removeGuest';
   if(b.remove&&!confirm('Удалить гостевую карточку?'))return;
   for(const k of ['score','days','streak'])b[k]=Number(b[k])
  }else if(admin)b.uid=g.id;
  if(form.dataset.saving)return;
  form.dataset.saving='1';
  try{await api(guest?'admin_guest':'garden_profile',b)}
  catch(err){delete form.dataset.saving;form.querySelector('output').textContent=err.message;return}
  modal.close();toast('Сохранено');await act(async()=>{await refresh();await draw('soft')})
 }
}
async function guestList(){
 gardenGuests=(await api('admin_guests')).items;
 return `<details class="card"><summary>Гостевые профили · ${gardenGuests.length}</summary><p class="mute">Для тех, кто ещё не входил в приложение. Эти карточки не дают доступ к аккаунту.</p><button class="btn" onclick="editGarden()">Добавить гостя</button>${gardenGuests.map((g,i)=>`<button class="btn ghost" onclick="editGarden(gardenGuests[${i}])">${esc(g.nick)} · ${g.score} →</button>`).join('')}</details>`
}
