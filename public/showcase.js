// Each icon occupies one transparent cell of a shared atlas.
function cutout(cell,sheet='tools'){
 return `<span aria-hidden="true" class="art menuArt cutout ${sheet}" style="background-position:${cell%4*100/3}% ${Math.floor(cell/4)*100/3}%"></span>`
}
function badgeArt(i){
 return `<span class="jewel" aria-hidden="true" style="background-position:${i%3*50}% ${Math.floor(i/3)*100/3}%"></span>`
}
function gardenAvatar(g){
 if(!g.photo)return '';
 return `<img class="gardenPortrait" src="${esc(g.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`
}
function gardenBanner(g,own=false){
 const season=Number.isInteger(g.cover)&&g.cover>=0&&g.cover<4?g.cover:seasonIndex;
 return `<div class="identity66">
 <div class="vista66" style="background-image:linear-gradient(0deg,#08182b7a,transparent 65%),url(/art/season${season}.webp)">
 <small>${g.guest?'Гостевой профиль':own&&me.vip?'VIP · до '+fd(me.vip_until):g.rank?'Место '+g.rank:'Садовод'}</small>
 ${gardenAvatar(g)}</div>
 <h2>${esc(g.nick)}</h2>
 ${g.bio?'<p>'+esc(g.bio)+'</p>':''}
 ${g.since!=null?'<small>В СадоВест с '+gardenDate(g)+'</small>':''}
 </div>`
}
let savingLook=false;
async function saveGardenLook(changes){
 if(savingLook)return;
 savingLook=true;
 const group=document.querySelector('.pickLook');
 group?.setAttribute('disabled','');
 try{
  const result=await api('profile_look',changes);
  Object.assign(me,result,{coverSet:true});
  try{localStorage.removeItem('sv_cover_'+me.id)}catch{}
  if(cur==='profile')await draw('soft');
  if(!changes.migrate)toast('Профиль обновлён');
 }catch(e){toast(e.message||'Не удалось сохранить профиль',true)}
 finally{savingLook=false;group?.removeAttribute('disabled')}
}
function migrateCover(){
 if(me?.coverSet===false&&!savingLook){
  try{
   const n=localStorage.getItem('sv_cover_'+me.id);
   if(n!==null&&/^[0-3]$/.test(n))saveGardenLook({cover:Number(n),migrate:true})
  }catch{}
 }
}
function gardenEditor(){
 const g=me.garden;
 return gardenBanner(g,true)+`<fieldset class="pickLook"><legend>Обложка в профиле и рейтинге</legend>
 <div>${['Авто','Зима','Весна','Лето','Осень'].map((t,i)=>`<button onclick="saveGardenLook({cover:${i-1}})" aria-pressed="${g.cover===i-1}"><span style="background-image:url(/art/season${i?i-1:seasonIndex}.webp)"></span>${t}</button>`).join('')}</div>
 <button aria-pressed="${me.showPhoto!==false}" onclick="saveGardenLook({showPhoto:${me.showPhoto===false}})">Фото Telegram в рейтинге · ${me.showPhoto===false?'скрыто':'видно, если доступно'}</button>
 <button onclick="editGarden(me.garden,false)">Изменить ник и описание</button></fieldset>`;
}
function gardenStats(g){
 const n=g.streak||0,lit=n%7||Math.min(n,7);
 return `<div class="run66">
 <div class="ember66">${gardenFire()}<div><small>Серия входов</small><strong>${dayWord(n)}</strong></div></div>
 <div class="dots66" aria-hidden="true">${Array.from({length:7},(_,i)=>`<i class="${i<lit?'earned':''}" style="--delay:${i*85}ms"></i>`).join('')}</div>
 <div class="pair66"><span>Рекорд <b>${dayWord(g.best)}</b></span><span>В сервисе <b>${g.days==null?'—':dayWord(g.days)}</b></span></div></div>`
}
function earnedRow(g){
 return g.badges?.length?`<div class="earnedRow">${g.badges.map(i=>`<button aria-label="${esc(me.honours?.[i]?.title||'Медаль')}" onclick="openHonour(${i},true)">${badgeArt(i)}</button>`).join('')}</div>`:''
}
function openHonour(i,visitor=false){
 const x=me.honours?.[i];if(!x)return;
 const modal=gardenDialog(`<div class="medalReveal">${badgeArt(i)}</div>
 <h2>${esc(x.title)}</h2><p>Курс «${esc(x.course)}»</p>
 <small>${visitor?'Медаль участника':x.earned?'Курс пройден · Медаль получена':'Пройдите все уроки курса'}</small>
 ${visitor?'':`<div class="lessonSteps">${x.ids.map(id=>`<button data-lesson="${id}">${x.completed.includes(id)?'✓ ':''}Урок ${id}</button>`).join('')}</div>`}
 <button class="btn ghost" onclick="this.closest('dialog').close()">Закрыть</button>`,'reward66');
 for(const b of modal.querySelectorAll('[data-lesson]'))b.onclick=async()=>{
  try{
   const {items}=await api('lessons');
   if(!modal.open)return;
   const l=items.find(l=>l.id===+b.dataset.lesson);
   modal.close();
   if(l?.locked)go('vip');else go('lesson',+b.dataset.lesson)
  }catch(e){toast(e.message,true)}
 }
}
function awardShelf(){
 const all=me.honours||[],count=all.filter(x=>x.earned).length;
 return `<h2>Медали за курсы · ${count} / ${all.length}</h2><div class="shelf66">${all.map(x=>`<button class="${x.earned?'won':''}" onclick="openHonour(${x.index})">${badgeArt(x.index)}<b>${esc(x.title)}</b><small>${esc(x.course)}</small><progress max="${x.ids.length}" value="${x.completed.length}"></progress><small>${x.earned?'Получена':x.completed.length+' из '+x.ids.length}</small></button>`).join('')}</div>`
}
function gardenProfile(){
 return head('Профиль')+gardenEditor()+gardenStats(me.garden)+`<div class="card">Пройдено уроков · ${me.done} из ${me.total}<div class="bar"><div style="width:${Math.round(me.done/me.total*100)}%"></div></div></div>
 ${diplomaEntry()}${awardShelf()}<h2>Достижения</h2><div class="grid trophies">${Object.entries(ACH).map(([k,[,t]])=>`<button class="card center" onclick="showMedal('${k}')" style="margin:0;opacity:${me.ach.includes(k)?1:.65}">${achievementIcon(k)}${t}</button>`).join('')}</div>
 <button class="btn" onclick="go('promo')">Ввести промокод</button>${me.admin?'<button class="btn ghost" onclick="go(\'admin\')">Панель администратора</button>':''}`
}
function achievementIcon(k){
 return k==='vip'?cutout(12):cutout(({first:0,five:9,garden:11,promo:14})[k]??15,'plants66')
}
// Embossed numbers with wheat, a flower and oak leaves.
function gardenPlace(n){
 if(![1,2,3].includes(n))return `<b>${n}</b>`;
 const [light,deep,ink]=[['#ffe999','#c88818','#6c3900'],['#e9faff','#89a9ce','#193c66'],['#ffc59c','#b25b38','#632510']][n-1];
 const shape=['M41 43L53 33V72M42 72H64','M35 44C38 27 68 28 64 46Q63 52 52 58L36 71H65','M36 39C45 28 65 29 62 43Q61 51 49 51Q66 51 64 63C63 76 41 78 35 67'][n-1];
 const leaf=['M0 0Q-10 -4 -6 -14Q2 -9 0 0','M0 0C-16 -2 -5 -18 0 -9C7 -18 13 -2 0 0','M0 0Q-14 -2 -8 -7Q-12 -17 -2 -11Q4 -6 0 0'][n-1];
 return `<svg class="place66" viewBox="0 0 100 104" role="img" aria-label="Место ${n}"><circle cx="50" cy="51" r="37" fill="${light}" stroke="${deep}" stroke-width="4"/><circle cx="50" cy="51" r="31" fill="none" stroke="${deep}"/><path d="${shape}" stroke="${ink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
 ${[1,-1].map(side=>`<g transform="translate(50 51) scale(${side} 1)" fill="${deep}"><path d="M1 43Q-49 39 -42 -10" fill="none" stroke="${deep}" stroke-width="2"/>${Array.from({length:6},(_,i)=>`<path d="${leaf}" transform="rotate(${i*17-6}) translate(-8 44) rotate(-52) scale(.8)"/>`).join('')}</g>`).join('')}<path fill="${light}" stroke="${deep}" d="M50 1L58 12L50 22L42 12Z"/></svg>`
}
