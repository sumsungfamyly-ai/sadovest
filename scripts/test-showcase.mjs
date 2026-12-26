import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {participant,leaderboard,visit} from '../lib/ranking.js';
import {photoUrl,honours,saveLook} from '../lib/honours.js';
import {LESSONS} from '../lib/lessons.js';
const src=f=>read('public/'+f,'utf8');
const person={id:'111',progress:[],joined:Date.now(),gardenPhoto:'https://t.me/i/userpic/320/sample.jpg'};
visit(person);
const friend={id:'222',progress:[2],gardenNick:'Малина'};
assert.equal(honours(person).length,10);
for(const medal of honours(person)){
 assert(medal.ids.every(id=>LESSONS.some(x=>x.id===id)));
 person.progress=medal.ids.slice(1);
 assert(!honours(person)[medal.index].earned);
 person.progress.push(medal.ids[0]);
 assert(honours(person)[medal.index].earned);
}
person.progress=LESSONS.map(x=>x.id);
assert.equal(participant(person).badges.length,10);
assert(!participant(person).nick.includes('·'));
assert.equal(photoUrl('https://cdn4.cdn-telegram.org/file/pic'),'https://cdn4.cdn-telegram.org/file/pic');
for(const url of ['javascript:x','https://invalid.net','https://t.me.invalid/i/userpic/123'])assert(!photoUrl(url));
for(let n=-1;n<4;n++){
 saveLook(person,{cover:n});
 const saved=JSON.parse(JSON.stringify(person));
 const g=leaderboard([participant(saved)],friend).items[0];
 assert.equal(g.cover,n);assert.equal(g.photo,person.gardenPhoto);
 assert(!('id'in g)&&!('progress'in g));
}
saveLook(person,{migrate:true,cover:1});
assert.equal(person.cover,3);
assert.throws(()=>saveLook(person,{cover:4}));
saveLook(person,{showPhoto:false});
assert.equal(participant(person).photo,'');
saveLook(person,{showPhoto:true});
const html=src('index.html');
const routes=html.slice(html.indexOf('const V={'),html.indexOf('\n};',html.indexOf('const V={'))+3);
const code=[src('studio.js'),src('seasons.js').split('function seasonMark')[0],html.match(/^const ACH=.*$/m)[0],
 html.match(/^const head=.*$/m)[0],html.match(/^const root=\[.*$/m)[0],routes,
 src('community.js'),src('showcase.js'),src('living.js').split('function plantGrowth')[0],'this.views=V;'].join('\n');
for(const admin of [false,true]){
 const me={admin,garden:participant(person),total:247,ach:['promo'],honours:honours(person),done:247};
 const board=leaderboard([participant(friend),participant({...friend,id:333,progress:[1,2],gardenNick:'Сад'})],person,admin);
 const ctx={me,SET:{motion:admin},reduceMotion:{matches:false},cur:'more',seasonIndex:0,esc:String,api:async()=>board,setInterval(){},document:{addEventListener(){}}};
 runInNewContext(code,ctx);
 for(let i=0;i<3;i++){
  const menu=ctx.views.more();
  assert.equal((menu.match(/class="menuItem"/g)||[]).length,admin?19:18);
  assert.equal((menu.match(/cutout/g)||[]).length,admin?19:18);
  assert.equal(menu.includes('Панель администратора'),admin);
  assert(!menu.includes('Новости'));
 }
 ctx.cur='profile';
 const page=ctx.views.profile();
 assert.equal(page.includes("<animate attributeName="),admin);
 assert(!/undefined|NaN/.test(page));
 assert(page.includes('season3.webp')&&page.includes('10 / 10')&&page.includes('sample.jpg'));
 assert(!ctx.gardenAvatar(participant(friend)));
 assert.notEqual(ctx.achievementIcon('promo'),ctx.art(5));
 assert.equal(ctx.achievementIcon('first'),ctx.cutout(0,'plants66'));
 ctx.cur='board';
 const rendered=await ctx.views.board();
 for(const rank of [1,2,3])assert(rendered.includes('Место '+rank));
 assert(!rendered.includes('undefined'));
}
console.log('OK: 10 course medals, public profiles, 5 covers, avatars, podium, More x3');
// Confirm a second client sees the saved fields through the actual RPC handlers.
process.env.UPSTASH_REDIS_REST_URL='memory';
process.env.BOT_TOKEN='test-only';
const db=new Map(['111','222'].map(id=>['user:'+id,JSON.stringify({id,profile:{level:'Новичок'},progress:[1,2,4]})]));
globalThis.fetch=async (url,{body})=>{
 assert.equal(url,'memory');
 const [op,k,...v]=JSON.parse(body);
 let result;
 if(op==='SET'){db.set(k,v[0]);result='OK'}
 if(op==='GET')result=db.get(k);
 if(op==='DEL')db.delete(k);
 if(op==='SMEMBERS')result=['111','222'];
 if(op==='MGET')result=[k,...v].map(x=>db.get(x));
 return {json:async()=>({result})};
};
const {default:rpc}=await import('../api/rpc.js');
const {createHmac}=await import('node:crypto');
async function call(id,action,values={}){
 const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,photo_url:id===111?person.gardenPhoto:undefined})});
 const key=createHmac('sha256','WebAppData').update(process.env.BOT_TOKEN).digest();
 params.set('hash',createHmac('sha256',key).update([...params].map(([k,v])=>k+'='+v).join('\n')).digest('hex'));
 let result;
 await rpc({method:'POST',headers:{'x-init':params.toString()},body:{action,...values}},{status(){return this},json(r){result=r}});
 assert(!result.error,result.error);
 return result
}
await call(111,'me');
for(const cover of [0,1,2,3,-1]){
 await call(111,'profile_look',{cover});
 assert.equal((await call(111,'me')).garden.cover,cover);
 const other=(await call(222,'lb')).items.find(v=>!v.me);
 assert.equal(other.cover,cover);assert.equal(other.photo,person.gardenPhoto);assert.deepEqual(other.badges,[0]);
}
await call(111,'profile_look',{showPhoto:false});
assert.equal((await call(222,'lb')).items.find(v=>!v.me).photo,'');
console.log('OK: RPC with two test accounts');
