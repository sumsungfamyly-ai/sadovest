import assert from 'node:assert/strict';
import {participant,leaderboard} from '../lib/ranking.js';
Object.assign(process.env,{UPSTASH_REDIS_REST_URL:'mock',WEBHOOK_SECRET:'test',BOT_TOKEN:'test',ADMIN_IDS:''});
let types=['message'],fail='';const calls=[],db=new Map(),until=Date.now()+86400000;
db.set('user:7',JSON.stringify({coins:90,progress:[1,2],vip_until:until,bookmarks:['lesson1']}));
globalThis.fetch=async (url,{body})=>{
 const data=JSON.parse(body);
 if(url==='mock'){
  const [cmd,key,val]=data;
  if(cmd==='SET')db.set(key,val);
  if(cmd==='DEL')db.delete(key);
  return {json:async()=>({result:cmd==='GET'?db.get(key):'OK'})};
 }
 calls.push([url.split('/').pop(),data]);
 if (url.endsWith('/getWebhookInfo')) return {json:async()=>({ok:true,result:{url:'https://test.invalid/api/bot',allowed_updates:types}})};
 if (url.endsWith('/editMessageText') && fail) return {json:async()=>({ok:false,error_code:400,description:fail})};
 return {json:async()=>({ok:true})};
};
const {default:bot}=await import('../api/bot.js');
const {default:setup}=await import('../api/setup.js');
const {pages}=await import('../lib/menu.js');
const {LESSONS}=await import('../lib/core.js');
const headers={host:'test.invalid','x-telegram-bot-api-secret-token':'test'},res={json:x=>x};
await setup({headers,query:{key:'test'}},res);
assert(calls[0][1].allowed_updates.includes('callback_query'));
const from={id:7,first_name:'Аня'},chat={id:7,type:'private'};
await bot({headers,body:{message:{from,chat,text:'/start'}}},res);
const start=calls.at(-1)[1];
for(const page of ['begin','faq'])assert(start.reply_markup.inline_keyboard.flat().some(x=>x.callback_data==='sv:'+page));
for(const page of [...pages.slice(1),'start']){
 await bot({headers,body:{callback_query:{id:page,from,data:'sv:'+page,message:{chat,message_id:42}}}},res);
 const [method,data]=calls.at(-1);
 assert.equal(calls.at(-2)[0],'answerCallbackQuery');
 assert.equal(method,'editMessageText');
 assert.equal(data.message_id,42);
 if(page!=='start')assert(data.reply_markup.inline_keyboard.flat().some(x=>x.callback_data==='sv:start'));
 else assert.equal(data.text,start.text);
}
assert.equal(calls.filter(([m])=>m==='sendMessage').length,1);
const user=JSON.parse(db.get('user:7'));
assert(!('coins' in user));
assert.deepEqual(user.progress,[1,2]);
assert.deepEqual(user.bookmarks,['lesson1']);
assert.equal(user.vip_until,until);
const list=leaderboard([user,{id:5,progress:[1,2,2]},{id:6,progress:[1]}].map(participant),user);
assert.deepEqual(list.items.map(x=>x.rank),[1,1,3]);
assert.equal(list.items.filter(x=>x.me).length,1);
assert.equal(new Set(LESSONS.map(x=>x.id)).size,247);
assert.equal(LESSONS.filter(x=>x.free).length,25);
for(const lesson of LESSONS.slice(-12))assert.equal(lesson.quiz.length,3);
console.log('Меню, профиль, рейтинг и уроки проверены');

assert.equal(calls.filter(([method])=>method==='setWebhook').length,2);
assert.deepEqual(calls.filter(([method])=>method==='setWebhook').at(-1)[1].allowed_updates,['message','callback_query']);
for(types of [['message','callback_query'],[],undefined]){
 const {default:fresh}=await import('../api/bot.js?case='+String(types));
 await fresh({headers,body:{message:{from,chat,text:'/start'}}},res);
}
assert.equal(calls.filter(([method])=>method==='setWebhook').length,2);
for(fail of ["message can't be edited","message is not modified"]){
 await bot({headers,body:{callback_query:{id:'a',from,data:'sv:faq',message:{chat,message_id:77}}}},res);
 assert.equal(calls.at(-1)[0],fail.includes('modified')?'editMessageText':'sendMessage');
}
console.log("Webhook, callbacks, fallback OK");
