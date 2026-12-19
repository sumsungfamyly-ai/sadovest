// Один текст, одна задача и три вопроса. Номер шага сохраняется независимо от длины текста.
function coursePages(l){
 return [{type:'Теория'},{type:'Практика'}]
}
function restoredPage(saved,answers){
 if(!saved)return 0;
 const open=answers.indexOf(null),max=2+(open<0?2:open);
 if(saved.v===63)return Math.max(0,Math.min(max,saved.i));
 if(saved.i>=saved.n)return Math.min(max,2+saved.i-saved.n);
 return saved.v===41&&saved.i>=saved.n-4?1:0
}
function lessonText(text){
 const rows=String(text).replace(/([.!?])\s+(?=[А-ЯЁA-Z«])/g,'$1\n').split('\n');
 const paragraphs=[];
 for(const sentence of rows){
  if(!paragraphs.length||paragraphs.at(-1).length+sentence.length>210)paragraphs.push(sentence);
  else paragraphs[paragraphs.length-1]+=' '+sentence
 }
 return paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')
}
function readTheory(l){
 const words=(l.words||[]).map(w=>DICT.find(d=>d[0]===w)).filter(Boolean);
 const glossary=words.length?`<details class="wordBook"><summary>Слова урока · ${words.length}</summary><dl>${words.map(([w,t])=>`<dt>${esc(w)}</dt><dd>${esc(t)}</dd>`).join('')}</dl></details>`:'';
 const minutes=Math.max(1,Math.ceil([l.intro,...l.sections.map(s=>s[1]),l.tip].join(' ').split(/\s+/).length/175));
 const outline=`<details class="lessonMap"><summary>План урока · чтение около ${minutes} мин</summary>${l.sections.map(([h],i)=>`<button onclick="readSection(${i})">${i+1}. ${esc(h)}</button>`).join('')}</details>`;
 return `<p class="courseIntro">${esc(l.intro)}</p>${outline}${glossary}
 ${l.sections.map(([h,t],i)=>`<section id="topic${i}" tabindex="-1"><h2>${esc(h)}</h2>${lessonText(t)}</section>`).join('')}
 <aside class="readAside"><b>Полезно помнить</b>${lessonText(l.tip)}</aside>
 ${l.fact?'<details><summary>Подробнее по теме</summary>'+lessonText(l.fact)+'</details>':''}
 ${l.id>=237&&l.id<=246?`<button class="lessonMovie" onclick="go('film',${l.id-237})">Посмотреть видео · 1 мин 24 с</button>`:''}`
}
function readSection(i){
 const el=document.getElementById('topic'+i);
 if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'start'})}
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
 try{value=localStorage.getItem(noteKey(l.id))||''}catch{}
 const [problem,solution]=l.exercise;
 return `<h2>Разберите ситуацию</h2>${lessonText(problem)}
 <label for="idea">Ваше решение</label><p class="mute">Что вы заметили? Что сделаете первым и как проверите результат?</p>
 <textarea id="idea" maxlength="700" rows="3" placeholder="Что вы сделаете и почему?" oninput="recordIdea(this,${l.id})">${esc(value)}</textarea>
 <small>Заметка необязательна и остаётся на этом устройстве.</small>
 <details class="solution"><summary>Сверить решение</summary>${lessonText(solution)}<p><b>Самопроверка</b> · Совпал ли ваш первый шаг? Какие условия могли бы изменить решение?</p></details><details class="wordBook"><summary>Подсмотреть в теории</summary>${l.sections.map(([h,t])=>`<details><summary>${esc(h)}</summary>${lessonText(t)}</details>`).join('')}</details>`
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
 const {res:r,l}=LS;
 return head('Итоги урока')+`<main class="courseFlow">
 <section class="coursePaper"><small>Урок ${l.id} · Верно ${r.score} из ${r.total}</small>
 <h1>${r.passed?r.repeat?'Материал повторён':'Урок пройден':'Стоит повторить'}</h1>
 <p>${esc(l.title)}</p>
 ${r.passed?'':'<p>Для зачёта нужны два правильных ответа. Сверьте ответы с разбором ниже.</p>'}
 <button class="btn" onclick="LS=null;${r.passed?"tab('lessons')":"draw()"}">${r.passed?'К урокам':'Повторить урок'}</button>
 </section><h2>Разбор ответов</h2>${r.review.map((x,j)=>`<section class="courseCheck"><small>${x.ok?'Верно':'Стоит повторить'}</small><b>${j+1}. ${esc(x.q)}</b>${x.ok?'':'<p>Ваш ответ — '+esc(x.mine||'—')+'</p>'}<p class="courseRight">${esc(x.right)}</p></section>`).join('')}
 <details class="coursePaper"><summary>Вернуться к теории</summary>${readTheory(l)}</details>
 ${r.passed?diplomaEntry():''}</main>`;
}
V.lesson=async id=>{
 if(!LS||LS.l.id!==id){
  const l=await api('lesson',{id});
  if(cur!=='lesson'||curArg!==id)return '';
  const saved=!l.done&&readSlides().find(x=>x.id===id);
  const pages=coursePages(l),n=pages.length;
  const a=l.quiz.map((q,k)=>q.o.includes(saved?.answers?.[k])?saved.answers[k]:null);
  LS={l,i:restoredPage(saved,a),a,n,pages,res:null};
 }
 if(LS.res)return courseReview();
 const {l,i,n,a}=LS,q=i-n,question=l.quiz[q],last=q===2;
 if(!l.done){if(i)saveSlide(LS,n);else forgetSlide(id)}
 const label=i===0?'Теория':i===1?'Практика':'Тест · '+(q+1)+' из 3';
 const body=i===0?readTheory(l):i===1?practiceCard(l):`<h2>${esc(question.q)}</h2>`+
 question.o.map((x,k)=>`<button class="courseChoice ${a[q]===x?'pick':''}" data-question="${q}" aria-pressed="${a[q]===x}" onclick="chooseCourse(${q},${k})"><b>${ABV[k]}</b> ${esc(x)}</button>`).join('')+'<small>Для зачёта нужны 2 верных ответа из 3.</small>';
 return head('Урок '+id,1,bm('l:'+id))+`<main class="courseFlow">
 <div class="courseTrack"><span>${l.done?'Повторение · ':''}${label}</span>${i?'<button onclick="restartSlides()">С начала</button>':''}</div>
 <div class="readLine" aria-hidden="true"><div style="width:${20*(i+1)}%"></div></div>
 <article class="coursePaper"><h1 class="${i?'subTitle':''}">${esc(l.title)}</h1>${body}</article>
 <div class="courseNav">${i?'<button class="btn ghost" onclick="courseMove(-1)">Назад</button>':''}
 <button class="btn" id="advance" ${question&&!a[q]?'disabled':''} onclick="${last?'submitL()':'courseMove(1)'}">${last?'Завершить':i===0?'К практике':i===1?'К тесту':'Далее'}</button></div></main>`
};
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
