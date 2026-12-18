// Последние четыре шага перед тестом — три раунда и карточка для самостоятельной работы.
function coursePages(l){
 const terms=(l.words||[]).map(w=>DICT.find(d=>d[0]===w)).filter(Boolean);
 const pages=l.sections.map(([title,text])=>({title,text,type:'Разбор'}));
 pages.push({type:'Наблюдение',title:'А вы знали?',text:l.fact},{type:'Практика',title:'Совет садовода',text:l.tip});
 if(terms.length)pages.push({type:'Словарь',title:'Вспомните значение',terms});
 for(let r=0;r<3;r++)pages.push({type:'Игра · '+(r+1)+' из 3',title:'Из какого это раздела?',round:r});
 pages.push({type:'Моя практика',title:'Что попробуете сами?',note:true});
 return pages;
}
function gardenStage(l,i,count,complete=false){
 const pct=Math.min(1,(i+1)/count);
 const leaves=Array.from({length:Math.min(6,1+Math.floor(pct*6))},(_,j)=>
  `<g transform="translate(61 ${94-j*8}) scale(${j%2?1:-1} 1)"><g class="leafPop" style="--delay:${j*45}ms">
  <path d="M0 0Q3 -20 31 -21Q27 3 0 0" fill="${j%2?'#7eca68':'#bde779'}"/><path d="M0 0L23 -16" stroke="#3a9052" stroke-width="1.8"/></g></g>`).join('');
 const petals=Array.from({length:8},(_,j)=>`<ellipse cx="61" cy="21" rx="8" ry="14" transform="rotate(${j*45} 61 34)"/>`).join('');
 return `<div class="growScene" aria-hidden="true">
 <div class="growSky"></div>
 <div class="courseStamp">${art(illustration(l.title,9))}</div>
 <svg viewBox="0 0 124 144" class="growPot">
 <ellipse cx="62" cy="136" rx="42" ry="5" fill="#19281b" opacity=".23"/>
 <path d="M61 107V${Math.max(34,94-pct*66)}" stroke="#428c4d" stroke-width="5" stroke-linecap="round"/>
 ${leaves}
 ${pct>.87?`<g class="blossom" fill="${complete?'#ffd66d':['#ffacbb','#fff5ec','#ffb56a'][l.id%3]}">${petals}<circle cx="61" cy="34" r="11" fill="#ff9940"/><circle cx="58" cy="30" r="4" fill="#ffda67"/></g>`:''}
 <path d="M33 105H89L82 134Q61 141 40 134Z" fill="#cd6742"/><path d="M33 105H68L64 136H41Z" fill="#f18f5e"/>
 <rect x="29" y="98" width="64" height="12" rx="5" fill="#ffb57d"/><path d="M43 120Q60 130 79 120" stroke="#ffdaa0" stroke-width="3" fill="none"/>
 </svg>
 ${gardenWeather(l,i,complete)}
 ${complete?Array.from({length:12},(_,k)=>`<i style="left:${4+k*8}%;--delay:${k%4*120}ms">✦</i>`).join(''):''}</div>`;
}
function recallOptions(l,r){
 const n=l.sections.length, target=(l.id+r)%n;
 const ids=[target,(target+1)%n,(target+2)%n];
 const position=(l.id*7+[0,2,1][r])%3;
 ids.splice(position,0,ids.shift());
 return {ids,target};
}
function recallMarkup(){
 const {l,i,pages,game}=LS,r=pages[i].round;
 const {ids,target}=recallOptions(l,r),answer=game[r];
 const phrase=l.sections[target][1];
 return `<p class="excerpt">${esc(phrase)}</p>
 ${ids.map(k=>`<button class="courseChoice ${answer!=null&&k===target?'correct':answer===k?'miss':''}" ${answer!=null?'disabled':''} onclick="solveRecall(${k})">${esc(l.sections[k][0])}${answer!=null&&k===target?' ✓':''}</button>`).join('')}
 ${answer==null?'<small>Выберите заголовок. Баллы за игру не влияют на тест.</small>':`<div role="status" class="courseResponse">${answer===target?'Верно!':'Это раздел «'+esc(l.sections[target][0])+'».'} Собрано ${game.filter((a,j)=>a===recallOptions(l,j).target).length} из 3</div>`}`;
}
function solveRecall(k){
 const r=LS.pages[LS.i].round;
 if(LS.game[r]!=null)return;
 LS.game[r]=k;
 if(!LS.l.done)saveSlide(LS,LS.n);
 document.getElementById('recall').innerHTML=recallMarkup();
 document.getElementById('advance').disabled=false;
 SND[k===recallOptions(LS.l,r).target?'ok':'bad']();
}
function noteKey(id=LS.l.id){return 'sv_journal_'+me.id+'_'+id}
function recordIdea(input,id){
 const status=input.nextElementSibling;
 try{
  if(input.value.trim())localStorage.setItem(noteKey(id),input.value);
  else localStorage.removeItem(noteKey(id));
  status.textContent=input.value.trim()?'Сохранено на этом устройстве':'Заметка пуста';
 }catch{status.textContent='Устройство не сохранило заметку'}
}
function practiceCard(l){
 let value='';
 try{value=localStorage.getItem(noteKey())||''}catch{}
 const part=l.sections[l.id%l.sections.length];
 return `<p>Вспомните раздел «${esc(part[0])}». Какой шаг вы бы сделали первым и как проверили бы результат?</p>
 <details><summary>Свериться с уроком</summary><p>${esc(part[1])}</p></details>
 <label for="idea">Мой план</label>
 <textarea id="idea" maxlength="700" rows="3" placeholder="Я попробую… Результат проверю по…" oninput="recordIdea(this)">${esc(value)}</textarea>
 <small id="ideaStatus">Заметка необязательна и хранится только на этом устройстве.</small>`;
}
function courseBody(p,l){
 if(p.terms)return '<p>Объясните термин своими словами и откройте карточку.</p>'+p.terms.map(([w,d])=>`<details><summary>${esc(w)}</summary><p>${esc(d)}</p></details>`).join('');
 if(p.round!=null)return '<div id="recall">'+recallMarkup()+'</div>';
 if(p.note)return practiceCard(l);
 return '<p>'+esc(p.text)+'</p>';
}
function chooseCourse(q,k){
 if(LS.submitting)return;
 pickA(q,k);
 document.getElementById('advance').disabled=false;
}
function courseMove(delta){
 if(LS.submitting)return;
 LS.i=Math.max(0,Math.min(LS.n+2,LS.i+delta));
 draw();
}
function courseReview(){
 const {res:r,l,n}=LS;
 return head('Итоги урока')+`<div class="courseFlow">${gardenStage(l,n,n,r.passed)}
 <div class="coursePaper"><small>${r.score} ИЗ ${r.total} · УРОК ${l.id}</small>
 <h2>${r.passed?r.repeat?'Материал повторён!':'Урок пройден!':'Попробуйте ещё раз'}</h2>
 <p>${esc(l.title)}</p>
 ${r.passed?'':'<p>Для зачёта нужны хотя бы два правильных ответа. Посмотрите разбор перед новой попыткой.</p>'}
 ${r.passed?diplomaEntry():''}
 <button class="btn" onclick="LS=null;${r.passed?"tab('lessons')":"draw()"}">${r.passed?'К урокам':'Повторить урок'}</button>
 </div><h2>Разбор ответов</h2>${r.review.map((x,j)=>`<section class="courseCheck"><small>${x.ok?'Верно':'Стоит повторить'}</small><b>${j+1}. ${esc(x.q)}</b>${x.ok?'':'<p>Ваш ответ — '+esc(x.mine||'—')+'</p>'}<p class="courseRight">${esc(x.right)}</p></section>`).join('')}</div>`;
}
V.lesson=async id=>{
 if(!LS||LS.l.id!==id){
  const l=await api('lesson',{id});
  if(cur!=='lesson'||curArg!==id)return '';
  const saved=!l.done&&readSlides().find(x=>x.id===id);
  const pages=coursePages(l),n=pages.length;
  const a=l.quiz.map((q,k)=>q.o.includes(saved?.answers?.[k])?saved.answers[k]:null);
  const game=[0,1,2].map(j=>recallOptions(l,j).ids.includes(saved?.game?.[j])?saved.game[j]:null);
  let i=saved?.i||0;
  if(saved&&saved.v!==41&&i>=saved.n)i=n;
  if(i>=n)i=Math.min(i,n+Math.min(2,a.indexOf(null)<0?2:a.indexOf(null)));
  LS={l,i,a,n,pages,game,res:null};
 }
 if(LS.res)return courseReview();
 const {l,i,n,pages,a,game}=LS,p=pages[i],q=i-n,question=l.quiz[q],last=q===2;
 if(!l.done){if(i)saveSlide(LS,n);else forgetSlide(id)}
 const needs=p?.round!=null?game[p.round]==null:question&&!a[q];
 const title=p?p.title:question.q;
 const body=p?courseBody(p,l):question.o.map((x,k)=>`<button class="courseChoice ${a[q]===x?'pick':''}" data-question="${q}" aria-pressed="${a[q]===x}" onclick="chooseCourse(${q},${k})"><b>${ABV[k]}</b> ${esc(x)}</button>`).join('')+'<small>Для зачёта нужны 2 верных ответа из 3.</small>';
 return head('Урок '+id,1,bm('l:'+id))+`<main class="courseFlow">
 <div class="courseTrack"><span>${l.done?'Повторение · ':''}Шаг ${i+1} из ${n+3}</span>${i?'<button onclick="restartSlides()">С начала</button>':''}</div>
 <div class="growth"><div style="--before:${100*i/(n+3)}%;width:${100*(i+1)/(n+3)}%"></div></div>
 <h1>${esc(l.title)}</h1>
 ${gardenStage(l,i,n+3)}
 <section class="coursePaper">
 <small>${p?p.type:'Вопрос '+(q+1)+' из 3'}</small>
 <h2>${esc(title)}</h2>
 ${!i&&l.intro?'<p class="courseIntro">'+esc(l.intro)+'</p>':''}${body}
 </section>
 <div class="courseNav">${i?'<button class="btn ghost" onclick="courseMove(-1)">Назад</button>':''}
 <button class="btn" id="advance" ${needs?'disabled':''} onclick="${last?'submitL()':'courseMove(1)'}">${last?'Завершить':i===n-1?'К тесту':i===n-5?'К игре':'Далее'} →</button></div></main>`;
};

function gardenWeather(l,i,complete){
 const kind=complete?0:((l.id+i)%4);
 if(!kind)return `<svg class="gardenBee" viewBox="0 0 62 52"><g fill="#eaffff" stroke="#87cbd2"><ellipse cx="32" cy="15" rx="8" ry="13" transform="rotate(-32 32 15)"/><ellipse cx="43" cy="17" rx="8" ry="14" transform="rotate(32 43 17)"/></g><ellipse cx="29" cy="32" rx="24" ry="15" fill="#ffcb4c"/><path d="M29 18Q22 32 29 46M41 20Q35 32 41 44" fill="none" stroke="#573620" stroke-width="6"/><circle cx="14" cy="30" r="3" fill="#34251d"/></svg>`;
 if(kind===1)return `<svg class="gardenSun" viewBox="-35 -35 70 70"><circle r="19" fill="#ffd867"/><circle cx="-6" cy="-6" r="6" fill="#fff1a5"/>${Array.from({length:12},(_,k)=>`<path d="M0 -25V-32" transform="rotate(${k*30})" stroke="#ffe59a" stroke-width="4" stroke-linecap="round"/>`).join('')}</svg>`;
 if(kind===2)return `<svg class="gardenCan" viewBox="0 0 100 100"><g class="canTip"><path d="M73 19Q112 12 82 48M43 40L11 19" fill="none" stroke="#53cabe" stroke-width="9"/><path d="M4 23L17 11L17 24Z" fill="#ffe89c"/><rect x="36" y="12" width="46" height="43" rx="7" fill="#41b2ac"/><path d="M38 14H80" stroke="#abf4dd" stroke-width="6"/><circle cx="59" cy="34" r="10" fill="#ffe89c"/></g>
 ${[0,1,2].map(k=>`<path class="canDrop" style="--delay:${.35+k*.24}s" d="M${9+k*7} 40q-9 13 0 13q9 0 0 -13" fill="#a3e6ff" stroke="#4aa5d2"/>`).join('')}</svg>`;
 return `<svg class="gardenBee" viewBox="-30 -25 60 50">${[-1,1].map(s=>`<g transform="scale(${s} 1)"><g class="wingBeat"><path d="M1 0C37 -48 32 3 17 2C37 21 5 30 1 4Z" fill="#e98145" stroke="#593231" stroke-width="3"/><circle cx="16" cy="-6" r="4" fill="#ffe2a8"/></g></g>`).join('')}<path d="M0 11V-9M-6 -16L0 -8L6 -16" stroke="#422c34" stroke-width="3" fill="none"/></svg>`;
}
function journalEntries(items){
 const entries=[];
 try{
  const prefix='sv_journal_'+me.id+'_';
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(prefix))continue;
   const l=items.find(l=>l.id===Number(key.slice(prefix.length)));
   if(l)entries.push(l);
  }
 }catch{}
 return entries.length?`<details class="courseJournal card"><summary>Мои заметки · ${entries.length}</summary>${entries.sort((a,b)=>a.id-b.id).map(l=>`<details><summary>${l.id} · ${esc(l.title)}</summary><textarea maxlength="700" aria-label="Заметка к уроку ${l.id}" rows="4" oninput="recordIdea(this,${l.id})">${esc(localStorage.getItem(noteKey(l.id))||'')}</textarea><small>Хранится на этом устройстве</small></details>`).join('')}</details>`:'';
}
