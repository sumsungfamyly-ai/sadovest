import {readFileSync} from 'node:fs';
import {brandPdf} from './pdf-brand.js';
import {makeCertificate} from './certificates.js';
import {sendFile,save,tg,esc,isVip} from './core.js';

const root='lib/pdf/';
export function handbook(id,vip){
 const file=JSON.parse(readFileSync(root+'index.json','utf8')).find(f=>f.id===id);
 if(!file||file.vip&&!vip)throw Object.assign(Error(file?'Материал только для VIP':'Файл не найден'),{code:file?403:404});
 return file
}
export function readPages(id,vip){
 const f=handbook(id,vip);
 return {pages:Array.from({length:f.pages},(_,i)=>readFileSync(root+'pages/'+f.id+'-'+i+'.webp').toString('base64'))}
}
async function deliver(u,buf,filename,caption){
 const reply=await sendFile('sendDocument',u.id,'document',buf,filename+'.pdf','application/pdf',caption,'HTML');
 if(!reply?.ok)throw Object.assign(Error('Не удалось отправить PDF. Откройте чат с ботом, нажмите «Старт» и повторите.'),{code:502})
}
export async function sendGuide(u,id){
 const f=handbook(id,isVip(u));
 const buf=await brandPdf(readFileSync(root+f.id+'.pdf'),tg);
 await deliver(u,buf,f.title.replace(/[:/]/g,' —'),`🌿 <b>Ваше пособие уже в чате!</b>\n\n<b>${esc(f.title)}</b>\n${esc(f.summary)}.\n\n📖 На первой странице — пять шагов. На второй — практикум и лист наблюдений.\n\n<i>Sadovest · Библиотека садовода</i>`);
 return {ok:1}
}
export async function issueCertificate(u,b){
 const cert=makeCertificate(u,b.id,b.name);
 const {name,course,date,serial,pdf}=cert;
 if(!u.diplomas?.[b.id]){
  u.diplomas??={};u.diplomas[b.id]={date};await save(u)
 }
 await deliver(u,pdf,'Sadovest-'+serial,`🏅 <b>${esc(name)}, поздравляем!</b>\n\nВаш сертификат за курс <b>«${esc(course.title)}»</b> уже в чате. Вы прошли все уроки и сдали итоговые тесты.\n\n<i>Пусть эти знания принесут первый урожай!</i>\n\nSadovest · <code>${serial}</code>`);
 return {ok:1,date,serial}
}
