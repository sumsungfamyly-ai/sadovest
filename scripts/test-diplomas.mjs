import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
process.env.UPSTASH_REDIS_REST_URL='mock';
const registry=new Map();
let sent=0,stored,ok=true;
globalThis.fetch=async(url,{body})=>{
 if(url==='mock'){
  const [op,key,val]=JSON.parse(body);
  if(key.startsWith('issued:')){
   if(op==='SET')registry.set(key,val);
   return {json:async()=>({result:registry.get(key)})}
  }
  stored=JSON.parse(JSON.parse(body)[2]);
  return {json:async()=>({result:'OK'})}
 }
 if(url.endsWith('/getMe'))return {json:async()=>({ok:true,result:{username:'test_sadovest_bot'}})};
 assert(url.endsWith('/sendDocument'));
 assert.equal(body.get('protect_content'),body.get('document').name.startsWith('Sadovest-SV-')?'true':null);
 assert.equal(body.get('chat_id'),'7');
 assert.equal(body.get('parse_mode'),'HTML');
 assert.match(body.get('caption'),/<b>.*<\/b>/);
 assert.equal(await body.get('document').slice(0,4).text(),'%PDF');
 sent++;
 return {json:async()=>({ok})}
};
const {verifyAward,sendGuide,readPages,issueCertificate}=await import('../lib/documents.js');
const {certificates,makeCertificate}=await import('../lib/certificates.js');
const {LESSONS}=await import('../lib/lessons.js');
const u={id:7,progress:[1,2,3,4,5]};
const b={id:'first',name:'Александра Волкова'};
await assert.rejects(issueCertificate(u,{...b,id:'full'}));
await assert.rejects(issueCertificate(u,{...b,name:'<x>'}));
const a=await issueCertificate(u,b);
assert.deepEqual(a,await issueCertificate(stored,b));
await assert.rejects(issueCertificate(stored,{...b,name:'Иван Петров'}));
assert.match(await verifyAward(a.serial+' '+b.name),/совпадают/);
assert.match(await verifyAward(a.serial+' Иван Петров'),/не найдено/);
const all={id:7,progress:LESSONS.map(l=>l.id)};
for(const c of certificates(all)){
 assert.equal(c.completed,c.total);
 assert(makeCertificate(all,c.id,'Александра-Екатерина Константиновна Волкова').pdf.length>10000);
}
const files=JSON.parse(readFileSync('lib/pdf/index.json'));
for(const f of files){
 const images=readPages(f.id,true).pages;
 assert.equal(images.length,2);
 for(const img of images)assert.equal(Buffer.from(img,'base64').toString('ascii',8,12),'WEBP');
 if(f.vip){
  assert.throws(()=>readPages(f.id,false),{code:403});
  await assert.rejects(sendGuide(u,f.id),{code:403});
 }
}
await sendGuide(u,'cal');
assert.equal(sent,3);
ok=false;
await assert.rejects(sendGuide(u,'cal'),{code:502});
console.log('OK: 5 certificates, PDF delivery, preview pages, VIP, failed delivery');
