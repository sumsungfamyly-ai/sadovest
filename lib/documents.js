import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {getJ,setJ} from './db.js';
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
async function deliver(u,buf,filename,caption,protectedFile=false){
 const reply=await sendFile('sendDocument',u.id,'document',buf,filename+'.pdf','application/pdf',caption,'HTML',protectedFile);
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
 if(!course.holder){
  u.diplomas??={};u.diplomas[b.id]={date,name,serial};await save(u)
 }
 await setJ('issued:'+serial,{proof:holderProof(serial,name),title:course.title,date});
 await deliver(u,pdf,'Sadovest-'+serial,`🏅 <b>${esc(name)}, поздравляем!</b>\n\nВаш сертификат за курс <b>«${esc(course.title)}»</b> уже в чате. Вы прошли все уроки и сдали итоговые тесты.\n\n<i>Пусть эти знания принесут первый урожай!</i>\n\nСадоВест · <code>${serial}</code>\nДля проверки отправьте боту команду\n<code>/verify ${serial} ${esc(name)}</code>`,true);
 return {ok:1,date,serial}
}

function holderProof(serial,name){
 return createHash('sha256').update(serial+' '+name.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase()).digest('hex')
}
export async function verifyAward(arg){
 const [code,...parts]=arg.trim().split(/\s+/),serial=code.toUpperCase();
 if(!/^SV-[0-9A-F]{16}$/.test(serial)||!parts.length)return 'Для проверки нового сертификата введите /verify, затем через пробел номер и имя точно как в PDF.';
 const record=await getJ('issued:'+serial);
 if(!record||record.proof!==holderProof(serial,parts.join(' ')))return 'Совпадение не найдено. Проверьте номер и полное имя.';
 return '✓ Имя и номер совпадают с записью о выдаче. Курс «'+esc(record.title)+'». Дата выдачи '+new Date(record.date).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'})+'.'
}
