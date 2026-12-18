import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {brandPdf,stampGuide} from '../lib/pdf-brand.js';
const items=JSON.parse(read('lib/pdf/index.json'));
assert.equal(new Set(items.map(f=>f.id)).size,40);
assert.equal(items.filter(x=>!x.vip).length,6);
let hits=0;
const username='a'.repeat(29)+'bot';
const mock=async method=>{assert.equal(method,'getMe');hits++;return {ok:true,result:{username}}};
for(const item of items){
 const input=read('lib/pdf/'+item.id+'.pdf');
 const stamped=await brandPdf(input,mock);
 assert.equal(input.length,stamped.length);
 assert.equal(stamped.toString('latin1').split('@'+username).length,5);
 assert.equal(input.includes('@'+username),false);
 assert.equal(item.topics.length,5);
 assert(read('public/covers/'+item.id+'.webp').length>0);
 assert.throws(()=>stampGuide(input,'bad(name)'));
}
assert.equal(hits,1);
console.log('Проверено 40 пособий, 40 обложек и 80 страниц с подстановкой имени.');
