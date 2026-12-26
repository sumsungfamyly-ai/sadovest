// Fixed lesson ids keep awards stable when lesson titles change.
export const tracks66=[
 ['Алый рассвет','Овощная грядка',[1,2,4]],
 ['Солнечная поляна','Цветы и зелень',[3,9,232]],
 ['Первый росток','От семени до пересадки',[6,225,238,240]],
 ['Живая капля','Точный полив',[7,231,239,242,243,246]],
 ['Следопыт сада','Полевые наблюдения',[237,241,244,245,247]],
 ['Яблоневый венец','Плодовый сад',[11,48,132,155]],
 ['Янтарная лоза','Виноградник',[30,170,208]],
 ['Страж листвы','Защита растений',[8,81,121,122,139]],
 ['Золотая жатва','От сбора до хранения',[46,61,150,233,235,236]],
 ['Хрустальная ветвь','Подготовка к холодам',[10,39,69,217,218]]
];
export function honours(u){
 const done=new Set(u.progress||[]);
 return tracks66.map(([title,course,ids],index)=>({title,course,ids,index,completed:ids.filter(i=>done.has(i)),earned:ids.every(i=>done.has(i))}));
}
export function photoUrl(input){
 if(typeof input!=='string'||input.length>1024)return '';
 try{
  const url=new URL(input);
  return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&
   (url.hostname==='t.me'&&url.pathname.startsWith('/i/userpic/')||/^(?:cdn[0-9]*|[a-z0-9-]+\.cdn)\.telegram\.org$/.test(url.hostname)||/^cdn[0-9]+\.cdn-telegram\.org$/.test(url.hostname)||url.hostname==='telegram.org'&&url.pathname.startsWith('/file/'))?url.href:'';
 }catch{return ''}
}
export function saveLook(u,b){
 if(b.cover!==undefined&&(!Number.isInteger(b.cover)||b.cover< -1||b.cover>3))throw Error('Выберите сезон');
 if(b.showPhoto!==undefined&&typeof b.showPhoto!=='boolean')throw Error('Проверьте настройку фото');
 if(b.cover!==undefined&&(!b.migrate||u.cover===undefined))u.cover=b.cover;
 if(b.showPhoto!==undefined)u.showPhoto=b.showPhoto;
}
