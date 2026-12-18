// Иконки панели навигации и служебных действий.
const paths={
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 garden:'M12 21v-7C12 7 16 4 22 4c0 7-3 10-10 10M12 17C4 17 2 13 2 8c6 0 10 3 10 9M7 21h10',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M7 14h1m3 0h1m3 0h1M7 17h1m3 0h1',
 lessons:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
 more:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6',
 back:'m14 5-7 7 7 7',next:'m9 5 7 7-7 7',
 star:'m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1Z',
 profile:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
 settings:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
};
function glyph(name){
 return '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
const icons={garden:7,calendar:10,lessons:9,more:11,plants:4,news:5,files:9,profile:14,board:15,tests:7,testrun:9,weather:12,wday:12,moon:13,settings:4,admin:8,support:14,faq:7,tour:6,search:11,hacks:8,dict:9,marks:2,vip:15,promo:15,lesson:9,pestinfo:6,plantinfo:7};
function art(i,cls=''){
 const size=i<16?4:6,cell=i<16?i:(i-16)%36;
 const sheet=i>=88?'crop orchard ':i>=52?'crop herbs ':i>=16?'crop ':'';
 return '<span aria-hidden="true" class="art '+sheet+cls+'" style="background-position:'+(cell%size*100/(size-1))+'% '+(Math.floor(cell/size)*100/(size-1))+'%"></span>';
}
const subjects=[
 [12,/карт[аы] солнца/],[0,/томат|помидор/],[1,/огур|корниш/],[2,/клубник|земляник/],[3,/морков/],[49,/подсолн|цветы|цветник|клумб/],[5,/ябло/],
 [6,/насеком|вредител|болезн|парш|защит|тля|мучнист|клещ/],[8,/полив|вод[аыу]|дожд/],[10,/календар|срок|планир/],
 [12,/погод|жар[ау]|засух/],[13,/лунн|ночн/],[16,/карто/],[17,/капуст/],[18,/лук/],[19,/чеснок/],[20,/перец|перца/],[21,/баклажан/],
 [22,/св[её]кл/],[23,/кабач/],[24,/редис/],[25,/тыкв/],[26,/груш/],[27,/вишн|черешн/],[28,/виноград/],[29,/малин/],[30,/голубик|черник/],
 [31,/смородин/],[32,/крыжов/],[33,/ежевик/],[34,/слив[аыу]/],[35,/абрикос/],[36,/персик/],[37,/дын[яию]/],[38,/брокколи/],
 [39,/кукуруз/],[40,/горох|горош/],[41,/салат/],[42,/петруш/],[43,/мят[аыу]/],[44,/укроп/],[45,/базилик/],
 [46,/шпинат/],[47,/зел[её]ный лук/],[48,/\brose\b|^роз[аыу]|обрезка роз/],[49,/бархатц/],[50,/тюльпан/],[51,/лаванд/],
 [7,/почв|рассад|семен|выращив|грунт|сажен|гряд/],[11,/овощ|урожай|хранен/],[14,/участ|дач|садов/]
];
// Порядок ячеек на листах herbs.webp и orchard.webp, слева направо.
const botanicalNames=[
 'арбуз','фасоль','сельдерей','редька','облепиха','хрен',
 'кольраби','патиссон','репа','брюква','пастернак','топинамбур',
 'спаржа','артишок','ревень','шалот','дайкон','стручковая фасоль',
 'физалис','батат','мангольд','цикорий','корневой сельдерей','кинза',
 'руккола','щавель','тимьян','розмарин','шалфей','мелисса',
 'душица','эстрагон','майоран','кервель','фенхель','любисток',
 'чабер','жимолость','брусника','клюква','ирга','арония',
 'калина','шиповник','актинидия','алыча','айва','грецкий орех',
 'фундук','миндаль','инжир','хурма','гранат','рябина',
 'кизил','лимон комнатный','мушмула','фейхоа','календула','настурция',
 'петуния','георгин','пион','хризантема','цветная капуста','брюссельская капуста',
 'пекинская капуста','лук-порей','перец чили','корневая петрушка','красная смородина','белая смородина'
];
const botanicalIds=new Map(botanicalNames.map((n,i)=>[n,52+i]));
botanicalIds.set('лук-батун',47);
function illustration(title,fallback=7){
 const name=String(title).toLowerCase().replace(/^[^а-яёa-z0-9]+/,'');
 const exact=botanicalIds.get(name);
 if(exact!==undefined)return exact;
 const prefix=name.split(/[:.,]/)[0].trim();
 return botanicalIds.get(prefix)??subjects.find(([,pattern])=>pattern.test(name))?.[0]??fallback;
}
function sectionHeader(title,back,x){
 const main=['garden','calendar','lessons','more'].includes(cur);
 const showBack=back&&!root.includes(cur);
 const tools='<div class="top">'+(showBack?'<button class="back" aria-label="Назад" onclick="back()">'+glyph('back')+'</button>':'')+
   '<b>'+title+'</b>'+x+(cur==='search'?'':'<button class="back" aria-label="Поиск" onclick="go(\'search\',\'\')">'+glyph('search')+'</button>')+'</div>';
 if(main)return '<header class="wideHead">'+tools+'</header>';
 const key=cur==='plantinfo'?illustration(title):icons[cur]??7;
 return '<header class="subHead">'+(cur==='plantinfo'?art(key):menuIcon(cur))+tools+'</header>';
}
// Рисуем только видимую порцию. Кнопка открывает следующие записи без запроса к серверу.
const batches=new Map();
function chunk(key,list,render,size=16){
 const previous=batches.get(key);
 const signature=key==='enc'?S2.pt:key==='tips'?S2.hc:key==='courses'?[courseStatus,courseQuery,S2.lv].join('/'):null;
 const resume=previous&&previous.signature===signature&&signature!==null;
 const initial=resume?Math.max(size,previous.position):size;
 batches.set(key,{list,render,size,position:0,signature});
 return takeRows(key,initial);
}
function takeRows(key,limit){
 const state=batches.get(key),{list,position,render,size}=state;
 state.position=Math.min(list.length,position+(limit||size));
 const rows=list.slice(position,state.position).map((x,i)=>render(x,i+position)).join('');
 const left=list.length-state.position;
 return rows+(left>0?'<button class="btn ghost moreRows" onclick="this.outerHTML=takeRows(\''+key+'\')">Показать ещё '+Math.min(left,size)+' · осталось '+left+'</button>':'');
}
function catalogPlants(){
 const grid=document.getElementById('plantGrid');
 if(!grid||grid.childElementCount)return;
 grid.innerHTML=PLANTS.map((p,i)=>'<button class="pl '+(encOk('p'+i)?'':'lk')+'" onclick="go(\'plantinfo\','+i+')">'+art(illustration(p.n))+'<span>'+esc(p.n)+(encOk('p'+i)?'':' · VIP')+'</span></button>').join('');
}
function gridSearch(input){
 const q=input.value.trim().toLowerCase();
 for(const button of document.getElementById('plantGrid').children)button.hidden=!button.textContent.toLowerCase().includes(q);
}
function renderExtras(){
 const groups=[
 ['Сад и погода',[['plants','Энциклопедия'],['weather','Погода'],['moon','Лунный календарь'],['hacks','Лайфхаки']]],
 ['Обучение',[['paths','С чего начать'],['films','Видеоуроки'],['quotes','Цитаты'],['tests','Тесты'],['dict','Словарь'],['marks','Избранное'],['files','Материалы PDF'],['board','Рейтинг'],['news','Новости']]],
 ['Аккаунт',[['profile','Профиль'],['settings','Настройки'],['vip','VIP-клуб'],['support','Поддержка'],['faq','Вопросы и ответы'],['tour','Экскурсия'],...(me.admin?[['admin','Панель администратора']]:[])]]
 ];
 return head('Ещё',0)+groups.map(([label,links])=>'<h2>'+label+'</h2><div class="menuGrid">'+links.map(([key,name])=>{
   const action=key==='tour'?"tab('home');setTimeout(startTour,300)":"go('"+key+"')";
   return '<button class="menuItem" onclick="'+action+'">'+menuIcon(key)+'<span>'+name+'</span>'+(key==='news'?'<small id="unread"></small>':'')+'</button>';
 }).join('')+'</div>').join('');
}
async function fillNews(slot){
 const nb=await api('news_badge');
 if(!slot.isConnected)return;
 if(slot.id==='unread'){slot.textContent=nb.unread||'';return}
 const item=nb.latest;
 if(item)slot.innerHTML='<button class="banner nw" onclick="go(\'news\')">'+menuIcon('news')+'<span><small>'+(nb.unread?'Новые публикации':'Новости')+' · '+fd(item.created)+'</small>'+esc(item.title)+'</span>'+glyph('next')+'</button>';
}
let searchFrame;
function queueCourseSearch(field){
 cancelAnimationFrame(searchFrame);
 searchFrame=requestAnimationFrame(()=>{if(field.isConnected)filterCourses()});
}
function drawnIcon(shape,cls=''){
 return '<svg class="smallArt '+cls+'" viewBox="0 0 64 64" aria-hidden="true">'+shape+'</svg>';
}
function weatherArt(code){
 if(code<=2)return art(12);
 const cloud='<path fill="#7699b0" d="M12 39a10 10 0 0 1 0-20 17 17 0 0 1 33-1c16-1 18 21 4 21Z"/><path fill="#d4e3e9" d="M12 34a8 8 0 0 1 0-16 17 17 0 0 1 33 0c15-1 16 16 4 16Z"/>';
 const drops=code>=71&&code<=77||code===85||code===86?'<text x="7" y="56" fill="#4382ae" font-size="19">❄ ❄</text>':code>=51?'<path stroke="#3293c4" stroke-linecap="round" stroke-width="5" d="m18 45-4 8m18-8-4 11m18-11-4 8"/>':'<path stroke="#799ab0" stroke-width="4" stroke-linecap="round" d="M14 46h35M21 54h20"/>';
 return drawnIcon(cloud+drops);
}
function pestArt(kind,cls=''){
 const disease=kind==='Болезнь';
 return drawnIcon(disease?
 '<path d="M10 51Q0 9 55 6Q60 57 10 51" fill="#628746"/><path d="M6 58 44 18M28 34V18M18 44h19" stroke="#365945" stroke-width="3" fill="none"/><g fill="#b26736" stroke="#edbe68" stroke-width="2"><circle cx="22" cy="23" r="5"/><circle cx="44" cy="32" r="7"/><circle cx="34" cy="43" r="3"/></g>':
 '<g stroke="#553324" stroke-width="3" stroke-linecap="round" fill="none"><path d="M27 14 20 6M37 14l7-8M19 29 10 20M45 29l9-9M19 36H7M45 36h12M19 43l-9 9M45 43l9 9"/><circle cx="32" cy="20" r="9" fill="#855139"/><ellipse cx="32" cy="38" rx="16" ry="19" fill="#ce7540"/><path d="M32 20v37M21 26l5 23M43 26l-5 23"/></g>',cls);
}
