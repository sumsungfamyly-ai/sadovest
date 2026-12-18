let guideBooks=[],bookSection='',bookQuery='',bookAccess='all';
const sendingBooks=new Set();
function filterBooks(){
 const q=cleanTerm(bookQuery);
 const matches=guideBooks.filter(f=>(!bookSection||f.section===bookSection)&&
  (bookAccess==='all'||(bookAccess==='vip')===Boolean(f.vip))&&
  cleanTerm([f.title,f.summary,f.section,...(f.topics||[])].join(' ')).includes(q));
 document.getElementById('bookCount').textContent='Найдено '+matches.length+' из '+guideBooks.length;
 document.getElementById('bookList').innerHTML=matches.map(f=>{
  const locked=f.vip&&!me.vip;
  return `<article class="book">
   <button class="sendBook" data-book="${f.id}" ${sendingBooks.has(f.id)?'disabled':''} onclick="${locked?"go('vip')":`getPdf('${f.id}')`}"><img src="/covers/${f.id}.webp" width="70" height="70" loading="lazy" alt="">
    <span><small>${f.vip?'VIP':'Бесплатно'} · PDF · ${f.pages} стр.</small><strong>${esc(f.title)}</strong><small class="sendLabel">${locked?'Открыть VIP-клуб':sendingBooks.has(f.id)?'Отправляем…':'Отправить в чат ↗'}</small></span></button>
   <button class="readBook" onclick="${locked?"go('vip')":`go('reader','${f.id}')`}">${glyph('lessons')} ${locked?'VIP':'Читать'}</button></article>`
 }).join('')||'<button class="btn ghost" onclick="bookQuery=bookSection=\'\';bookAccess=\'all\';draw()">Ничего не найдено · Сбросить фильтры</button>';
}
V.files=async()=>{
 const {items}=await api('files');guideBooks=items.slice().sort((a,b)=>a.vip-b.vip);
 const options=(pairs,v)=>pairs.map(([key,title])=>`<option value="${esc(key)}" ${key===v?'selected':''}>${esc(title)}</option>`).join('');
 return head('Материалы PDF')+`<section class="booksHero"><small>SADOVEST  /  БИБЛИОТЕКА</small><strong>${items.length} пособий</strong><span>Инструкции, примеры и листы наблюдений. Нажмите на обложку или название для отправки в чат.</span></section>
 <input type="search" aria-label="Поиск по материалам" id="bookSearch" placeholder="Например, полив или рассада" value="${esc(bookQuery)}" oninput="bookQuery=this.value;filterBooks()">
 <div class="bookFields"><select aria-label="Тема" onchange="bookSection=this.value;filterBooks()">${options([['','Все темы'],...[...new Set(items.map(x=>x.section))].map(s=>[s,s])],bookSection)}</select>
 <select aria-label="Доступ" onchange="bookAccess=this.value;filterBooks()">${options([['all','Все'],['free','Бесплатно'],['vip','VIP']],bookAccess)}</select></div>
 <small id="bookCount" aria-live="polite"></small><div id="bookList"></div>`;
};
async function getPdf(id){
 if(sendingBooks.has(id))return;
 sendingBooks.add(id);
 const pick=()=>document.querySelector('[data-book="'+id+'"]');
 const btn=pick();if(btn){btn.disabled=true;btn.querySelector('.sendLabel').textContent='Отправляем…'}
 try{
  const result=await api('pdf',{id});
  if(result.demoPDF){
   const anchor=document.createElement('a');
   anchor.download=id+'.pdf';anchor.href='data:application/pdf;base64,'+result.demoPDF;anchor.click();
  }else toast('Готово! Пособие уже в чате с ботом.');
 }catch(e){toast(e.message,true)}
 finally{sendingBooks.delete(id);const b=pick();if(b){b.disabled=false;b.querySelector('.sendLabel').textContent='Отправить в чат ↗'}}
}
V.reader=async id=>{
 const f=guideBooks.find(x=>x.id===id);
 if(!f||f.vip&&!me.vip)return V.vip();
 const {pages}=await api('pdf_pages',{id});
 return head('Читалка')+`<h2>${esc(f.title)}</h2>
 <div class="openVolume" id="volume" data-page="0" ontouchstart="beginPage(event)" ontouchend="endPage(event)">
 ${pages.map((data,i)=>`<img alt="${esc(f.title)}, страница ${i+1}" ${i?'hidden':''} src="data:image/webp;base64,${data}">`).join('')}</div>
 <div class="pageTools"><button aria-label="Предыдущая страница" disabled onclick="turnPage(-1)">←</button><span aria-live="polite">1 / ${pages.length}</span><button aria-label="Следующая страница" onclick="turnPage(1)">→</button><button onclick="zoomPages(this)">Увеличить</button></div>
 <button class="btn" data-book="${f.id}" onclick="getPdf('${f.id}')"><span class="sendLabel">Отправить в чат ↗</span></button>`
};
let flipOrigin;
function beginPage(e){flipOrigin=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}
function endPage(e){
 if(!flipOrigin||e.currentTarget.classList.contains('large'))return;
 const dx=e.changedTouches[0].clientX-flipOrigin[0],dy=e.changedTouches[0].clientY-flipOrigin[1];
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)turnPage(dx<0?1:-1);
 flipOrigin=null
}
function zoomPages(btn){
 const large=document.getElementById('volume').classList.toggle('large');
 btn.textContent=large?'Уместить':'Увеличить'
}
function turnPage(dir){
 const book=document.getElementById('volume'),n=+book.dataset.page+dir;
 if(!book.children[n])return;
 book.children[+book.dataset.page].hidden=true;
 const page=book.children[n];page.hidden=false;book.dataset.page=n;
 book.scrollTo(0,0);
 const tools=book.nextElementSibling;
 tools.children[0].disabled=!n;tools.children[2].disabled=n===book.children.length-1;
 tools.children[1].textContent=(n+1)+' / '+book.children.length;
 if(liveMotion())page.animate?.([{transform:'perspective(900px) rotateY('+dir*56+'deg)',opacity:.3},{transform:'perspective(900px) rotateY(0)',opacity:1}],{duration:340,easing:'ease-out'});
}
