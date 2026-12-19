const liveMotion=()=>!SET.lite&&SET.motion&&!reduceMotion.matches;
const unlocked=c=>c.completed===c.total;
function diplomaEntry(){
 const count=(me.certificates||[]).filter(unlocked).length;
 return `<button class="myAwards" onclick="go('diplomas')">${menuIcon('files')}<span><b>Мои сертификаты</b><small>${count?'Доступно для получения · '+count:'Пройдите курс и получите именной PDF'}</small></span>${glyph('next')}</button>`
}
V.diplomas=()=>head('Сертификаты')+`<div class="card"><b>Именной PDF в личном чате</b><p>Бот сверяет имя и номер по команде /verify. Для старого сертификата запросите обновлённый PDF.</p></div>
 <label for="certName"><b>Имя и фамилия для PDF</b></label><input id="certName" autocomplete="name" maxlength="64" value="${esc(me.certName||me.name)}">
 <small class="mute">Проверьте написание. После выдачи имя на этом сертификате закрепится.</small>
 ${(me.certificates||[]).map(c=>`<section class="card awardTrack"><small>${unlocked(c)?'Курс пройден':'В процессе'} · ${c.completed} из ${c.total}</small><h2>${esc(c.title)}</h2>
 ${c.holder?'<p>Выдан на имя '+esc(c.holder)+'</p>':''}<progress value="${c.completed}" max="${c.total}"></progress>
 ${unlocked(c)?`<button class="btn" onclick="collectAward('${c.id}',this)">${c.issued?'Отправить ещё раз':'Получить PDF в чате'}</button>`:`<button class="btn ghost" onclick="resumeTrack(${c.next})">Продолжить · урок ${c.next} →</button>`}</section>`).join('')}`;
async function resumeTrack(id){
 const list=await api('lessons').catch(e=>{toast(e.message,true)});
 if(cur!=='diplomas'||!list)return;
 go(list.items.find(x=>x.id===id)?.locked?'vip':'lesson',id)
}
async function collectAward(id,btn){
 if(btn.disabled)return;
 const course=me.certificates.find(c=>c.id===id);
 const name=course.holder||document.getElementById('certName').value.trim().normalize('NFC').replace(/\s+/gu,' '),text=btn.textContent;
 if(!course.holder&&!confirm('Оформить сертификат на имя «'+name+'»? Позже изменить его будет нельзя.'))return;
 btn.disabled=true;btn.textContent='Готовим сертификат…';
 try{
  const result=await api('certificate',{id,name});
  if(result.demoPDF){
   const a=document.createElement('a');a.download=result.serial+'.pdf';a.href='data:application/pdf;base64,'+result.demoPDF;a.click()
  }
  course.holder=name;course.issued=result.date;me.certName=name;
  btn.textContent='Отправить ещё раз';
  showPrize(course.title,result.demoPDF?'Именной сертификат скачан.':'Сертификат отправлен в ваш чат с ботом.',15);
 }catch(e){btn.textContent=text;toast(e.message,true)}finally{btn.disabled=false}
}
const medals={first:[7,'Пройдите первый урок.'],five:[9,'Завершите пять разных уроков.'],garden:[11,'Добавьте три растения в грядки.'],promo:[5,'Активируйте промокод.'],vip:[15,'Оформите VIP-доступ.']};
function showPrize(title,message,icon,link=false){
 document.querySelector('.awardDialog')?.close();
 const dialog=document.createElement('dialog');dialog.className='awardDialog';
 dialog.innerHTML=`<div class="laurel">${art(icon)}${Array.from({length:10},(_,i)=>`<i style="--spin:${i*36}deg">✦</i>`).join('')}</div>
 <h2>${esc(title)}</h2><p>${esc(message)}</p>${link?'<button class="btn" onclick="this.closest(\'dialog\').close();go(\'diplomas\')">К сертификатам</button>':''}
 <button class="btn ghost" onclick="this.closest('dialog').close()">Закрыть</button>`;
 dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 if(icon===15||link)SND.reward()
}
function showMedal(k){
 const earned=me.ach.includes(k);
 showPrize(ACH[k][1],earned?'Награда сохранена в вашем профиле.':medals[k][1],medals[k][0])
}
function announceAwards(old,now){
 const award=now.certificates?.find(c=>unlocked(c)&&!old.certificates?.some(b=>b.id===c.id&&unlocked(b)));
 const badge=now.ach.find(k=>!old.ach.includes(k)&&medals[k]);
 if(award)showPrize('Курс завершён!',award.title+' · Ваш именной сертификат готов.',15,true);
 else if(badge&&badge!=='promo'&&badge!=='vip')showPrize('Новое достижение!',ACH[badge][1],medals[badge][0]);
}
function coverChoice(){
 try{return Number(localStorage.getItem('sv_cover_'+me.id)||-1)}catch{return -1}
}
function setProfileCover(n){
 try{localStorage.setItem('sv_cover_'+me.id,n)}catch{return toast('Не удалось сохранить обложку',true)}
 draw('soft')
}
function profileArt(){
 const n=coverChoice();
 return `<div class="profileScape" style="--picture:${n>=0&&n<=3?'url(/art/season'+n+'.webp)':'var(--panorama)'}">
 <div class="profilePicks">${['Авто','Зима','Весна','Лето','Осень'].map((t,j)=>`<button aria-pressed="${n===j-1}" onclick="setProfileCover(${j-1})">${t}</button>`).join('')}</div></div>`
}
function plantGrowth(p){
 const since=p.added||(p.id>1e12?p.id:Date.now());
 const days=Math.max(0,Math.floor((Date.now()-since)/864e5));
 const leaves=2+2*[3,8,15,24].filter(t=>t<=days).length;
 return `<div class="plotSprout"><svg viewBox="0 0 170 100" aria-hidden="true">
 <ellipse cx="85" cy="94" rx="45" ry="5" fill="#79542f" opacity=".17"/>
 <path d="M85 76V${72-leaves*6}" stroke="#559257" stroke-width="4" stroke-linecap="round"/>
 ${Array.from({length:leaves},(_,i)=>`<g transform="translate(85 ${68-i*6}) scale(${i%2?1:-1} 1)"><g class="plotLeaf" style="--lag:${i*65}ms">
 <path d="M0 0Q5 -21 38 -15Q23 6 0 0" fill="${i%2?'#528b43':'#85b552'}"/>
 <path d="M0 0Q10 -7 28 -12" stroke="#dcf1ad" stroke-width="1.5" fill="none"/></g></g>`).join('')}
 <path d="M56 73H114L110 93H60Z" fill="#bd663d"/><rect x="51" y="69" width="68" height="9" rx="3" fill="#ed955a"/>
 </svg><div><small>В моих грядках</small><b>${days?'С '+fd(since):'С сегодняшнего дня'}</b></div></div>`
}
function daylight(){
 const hour=new Date().getHours();
 document.documentElement.dataset.light=hour<5||hour>=22?'night':hour<10?'dawn':hour<17?'day':'dusk';
}
daylight();
setInterval(daylight,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)daylight()});
function landscape(box){
 if(!box||SET.lite||box.querySelector('.worldLayer'))return;
 const sprig=seasonIndex===0?'#99c9d5':seasonIndex===1?'#ffc9df':seasonIndex===2?'#8fca76':'#ef993d';
 if(box.matches('.hero')){
  box.insertAdjacentHTML('afterbegin','<div class="worldLayer" aria-hidden="true"><div class="worldFar"></div><div class="sunVeil"></div></div>');
  return;
 }
 const bits=seasonIndex===0?'':Array.from({length:6},(_,i)=>`<i style="left:${42+i*10}%;top:${14+(i*31)%64}%;--lag:-${i*1.6}s;--tone:${sprig}"></i>`).join('');
 box.insertAdjacentHTML('afterbegin',`<div class="worldLayer" aria-hidden="true"><div class="worldFar"></div><div class="sunVeil"></div>${bits}
 <svg viewBox="0 0 180 104" class="worldNear"><path d="M190 109Q130 59 32 77M163 94Q149 36 96 16" stroke="#423a24" stroke-width="3" fill="none"/>
 ${Array.from({length:11},(_,i)=>{
 const x=i<6?38+i*22:103+(i-6)*14,y=i<6?75+Math.max(0,i-3)*6:20+(i-6)*15;
 return `<path d="M0 0Q-7 -26 -44 -14Q-32 6 0 0" transform="translate(${x} ${y}) rotate(${(i%2?-28:32)+(i<6?0:42)})" fill="${i%3?sprig:'#385b37'}"/>`
 }).join('')}</svg></div>`);
}
function livingScreen(changed){
 const scape=app.querySelector('.hero,.wideHead,.profileScape');
 landscape(scape);
 if(changed&&liveMotion()&&!document.getElementById('tour')){
  const pane=app.firstElementChild;
  pane?.animate?.([{opacity:.55,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:225,easing:'cubic-bezier(.15,.65,.3,1)'});
 }
}
