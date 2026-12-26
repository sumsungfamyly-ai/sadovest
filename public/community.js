// Карточки рейтинга содержат только публичные поля.
const dayWord=n=>n+' '+(n%100>=11&&n%100<=14?'дней':n%10===1?'день':[2,3,4].includes(n%10)?'дня':'дней');
const gardenDate=g=>g.since==null?'':new Date(g.since*86400000).toLocaleDateString('ru-RU',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
let fireSerial=0;
function gardenFire(){
 const id='ember'+(++fireSerial);
 const animate=typeof liveMotion==='function'&&liveMotion();
 const a='M76 6C85 43 29 44 47 89Q31 82 29 58C-4 110 30 157 76 157C130 157 149 98 118 54Q118 77 103 83C115 43 95 25 76 6Z';
 const b='M63 6C84 43 24 53 47 87Q32 86 23 67C-4 110 30 157 76 157C130 157 149 98 126 43Q118 77 105 85C115 43 94 18 63 6Z';
 const c='M84 9C83 37 41 36 49 90Q34 78 36 47C-4 110 30 157 76 157C130 157 149 98 115 63Q116 76 100 85C115 43 106 23 84 9Z';
 return `<svg class="gardenFire" viewBox="0 0 152 170" aria-hidden="true">
 <defs><linearGradient id="${id}" x2=".28" y2="1"><stop stop-color="#fff397"/><stop offset=".35" stop-color="#ffb126"/><stop offset=".72" stop-color="#ff641a"/><stop offset="1" stop-color="#da2939"/></linearGradient>
 <linearGradient id="${id}bud" x2=".3" y2="1"><stop stop-color="#ffffdc"/><stop offset="1" stop-color="#ffbd23"/></linearGradient></defs>
 <path fill="url(#${id})" d="${a}" stroke="#ffda87" stroke-width="2">${animate?`<animate attributeName="d" dur="2.4s" repeatCount="indefinite" values="${a};${b};${a};${c};${a}"/>`:''}</path>
 <path fill="#ffdd5b" d="M75 48C82 75 29 88 47 129Q32 126 28 103C25 165 118 170 120 109L105 122Q113 78 75 48"/>
 <path fill="#ff7f18" d="M77 81Q20 137 77 151Q129 135 77 81"/>
 <g transform="translate(76 142)"><g class="seed66" fill="url(#${id}bud)">
 <path d="M-3 0Q-39 -2 -39 -37Q-4 -34 -3 0M3 -3Q2 -44 43 -49Q41 -10 3 -3M0 -37Q-13 -53 0 -72Q13 -52 0 -37"/>
 <path fill="none" stroke="#fd8e21" stroke-width="2.6" d="M-24 -22L0 3L29 -34"/></g></g>
 <path fill="#fff5ab" d="M27 44Q18 32 36 21Q37 35 27 44M113 28Q119 14 106 6Q104 19 113 28M49 10L52 17L59 20L52 22L49 30L46 22L39 20L46 17Z"/></svg>`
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
 const dialog=gardenDialog(`<div class="fireHalo"><span class="orbit66"></span>${gardenFire()}${Array.from({length:15},(_,i)=>`<i style="--angle:${i*24}deg;--lag:${i%4*.09}s"></i>`).join('')}</div>
 <small>САДОВЕСТ · ${n===1?'ПЕРВЫЙ РОСТОК':n%7===0?'НОВАЯ НЕДЕЛЯ':'СЕРИЯ ВХОДОВ'}</small><h2>${dayWord(n)} подряд</h2>
 <div class="weekGlow">${Array.from({length:7},(_,i)=>{const d=Math.floor((n-1)/7)*7+i+1;return `<span class="${d<=n?'lit':''}" style="--lag:${i*.07}s">${d}</span>`}).join('')}</div>
 <p>${n===1?'Начало серии!':'Серия выросла ещё на день.'} Загляните завтра, чтобы продолжить серию.</p>
 <button class="btn" onclick="this.closest('dialog').close()">В сад</button>`,'fireCard');
 if(SET.sound)SND.reward();
 const timer=setTimeout(()=>dialog.close(),5700);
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
 const modal=gardenDialog(`${gardenBanner(g)}${gardenStats(g)}
 <p>Пройдено уроков · ${g.score}</p>${earnedRow(g)}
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
 ${items.length?`<div class="pod66 count${Math.min(items.length,3)}">${items.slice(0,3).map((g,i)=>`<button onclick="lookGarden(${i})" style="--lift:${g.rank===1?0:g.rank===2?16:26}px;--delay:${i*85}ms">${gardenPlace(g.rank)}${gardenAvatar(g)}<b>${esc(g.nick)}</b><small>${g.guest?'Гость · ':''}${g.score} ур.</small></button>`).join('')}</div>
 <h2>Все участники</h2>${items.map((g,i)=>`<button class="row66 ${g.me?'self66':''}" onclick="lookGarden(${i})">${gardenPlace(g.rank)}${gardenAvatar(g)}<span>${esc(g.nick)}${g.me?' · вы':''}${g.guest?' · гость':''}<small>${dayWord(g.streak)} подряд</small></span><strong>${g.score}</strong></button>`).join('')}`:'<p>Здесь пока нет участников.</p>'}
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
