import {createHash,randomUUID} from 'node:crypto';
import {honours,photoUrl} from './honours.js';
const adjectives=['Янтарный','Тихий','Рассветный','Лунный','Золотой','Медовый','Северный','Алый','Солнечный','Изумрудный','Лесной','Снежный','Майский','Дикий','Горный','Весенний'];
const trees=['Клён','Кедр','Дуб','Ясень','Вяз','Каштан','Кипарис','Можжевельник'];
const DAY=86400000;
export const moscowDay=(time=Date.now())=>Math.floor((time+10800000)/DAY);
export function visit(user,now=Date.now()){
 const today=moscowDay(now),previous=user.runDay;
 if(previous>=today)return false;
 user.runDays=previous===today-1?(user.runDays||0)+1:1;
 user.recordDays=Math.max(user.recordDays||0,user.runDays);
 user.runDay=today;
 return true;
}
export function participant(user){
 const key=createHash('sha256').update('garden:'+user.id).digest('hex');
 const today=moscowDay(),since=user.joined?moscowDay(user.joined):null;
 const streak=user.runDay>=today-1?user.runDays||0:0;
 return {id:String(user.id),nick:user.gardenNick||adjectives[parseInt(key[1],16)]+' '+trees[parseInt(key[0],16)%trees.length].toLowerCase(),
  cover:user.cover??-1,photo:user.showPhoto===false?'':photoUrl(user.gardenPhoto),
  badges:honours(user).filter(x=>x.earned).map(x=>x.index),
  bio:user.gardenBio||'',score:new Set(user.progress||[]).size,visibility:user.rankMode||'auto',since,
  days:since===null?null:Math.max(1,today-since+1),streak,best:Math.max(streak,user.recordDays||0)};
}
export function editProfile(user,b,admin){
 const nick=String(b.nick??'').trim().replace(/\s+/gu,' '),bio=String(b.bio??'').trim().replace(/\s+/gu,' ');
 if(!/^[\p{L}\p{N}_. ·-]{2,24}$/u.test(nick)||!/[\p{L}\p{N}]/u.test(nick))throw Error('Ник от 2 до 24 знаков. Используйте буквы, цифры, пробел, точку или дефис.');
 if(bio.length>100)throw Error('Максимум 100 знаков в описании');
 if(admin){
  if(!['auto','show','hide'].includes(b.visibility))throw Error('Выберите видимость');
  user.rankMode=b.visibility;
 }
 user.gardenNick=nick;user.gardenBio=bio;
}
export function guestEdit(list,b,total){
 const index=list.findIndex(v=>v.id===b.guestId);
 if(b.guestId&&index<0)throw Error('Участник не найден');
 if(b.remove){
  if(index<0)throw Error('Участник не найден');
  return list.filter((_,i)=>i!==index);
 }
 if(index<0&&list.length>=100)throw Error('Уже создано 100 гостевых профилей');
 const g={id:index<0?'guest-'+randomUUID():list[index].id};
 editProfile(g,b,false);
 for(const [value,min,max] of [[b.score,0,total],[b.days,1,36500],[b.streak,0,b.days]]){
  if(!Number.isInteger(value)||value<min||value>max)throw Error('Проверьте уроки, стаж и серию. Серия не может быть длиннее стажа.');
 }
 const row={id:g.id,nick:g.gardenNick,bio:g.gardenBio,guest:true,visibility:'show',since:moscowDay()-b.days+1,score:b.score,streak:b.streak,best:b.streak};
 return [...list.filter((_,i)=>i!==index),row];
}
export const guestNow=g=>({...g,days:moscowDay()-g.since+1});
export function leaderboard(rows,viewer,admin=false){
 const self=participant(viewer);
 const all=[...rows.filter(x=>x.id!==self.id),self].filter(x=>x.visibility!=='hide'&&(x.score>0||x.visibility==='show'));
 all.sort((a,b)=>b.score-a.score||a.nick.localeCompare(b.nick,'ru'));
 function expose(x,rank){
  const {id,visibility,...info}=x;
  return {...info,rank,me:id===self.id,...(admin?{id,visibility}:{})};
 }
 let rank=0,previous=-1,you=expose(self,null);
 const items=[];
 all.forEach((x,i)=>{
  if(x.score!==previous){rank=i+1;previous=x.score}
  if(i<30||x.visibility==='show'||x.id===self.id){
   const row=expose(x,rank);
   if(row.me)you=row;
   items.push(row);
  }
 });
 return {items,you,total:all.length};
}
