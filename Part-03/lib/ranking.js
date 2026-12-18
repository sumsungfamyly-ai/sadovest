import {createHash} from 'node:crypto';
const trees=['Клён','Кедр','Дуб','Ясень','Вяз','Каштан','Кипарис','Можжевельник'];
export function participant(user){
  const key=createHash('sha256').update('garden:'+user.id).digest('hex');
  return {id:String(user.id),nick:trees[parseInt(key[0],16)%trees.length]+' · '+key.slice(1,5).toUpperCase(),score:new Set(user.progress||[]).size};
}
export function leaderboard(rows,viewer){
  const self=participant(viewer);
  const all=rows.filter(x=>x.id!==self.id&&x.score>0);
  if(self.score)all.push(self);
  all.sort((a,b)=>b.score-a.score||a.nick.localeCompare(b.nick,'ru'));
  let rank=0,previous=-1,you={nick:self.nick,score:self.score,rank:null,me:true};
  const items=[];
  all.forEach(({id,nick,score},i)=>{
    if(score!==previous){rank=i+1;previous=score}
    const row={nick,score,rank,me:id===self.id};
    if(row.me)you=row;
    if(i<30)items.push(row);
  });
  return {items,you,total:all.length};
}
