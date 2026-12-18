import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {LESSONS} from '../lib/lessons.js';
const source=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const env={V:{},LS:null,me:{id:5},art:()=>'',illustration:()=>0,head:()=>'',bm:()=>'',esc:String,ABV:'АБВГ'};
runInNewContext(source('data2.js')+'\n'+source('data3.js')+'\n'+source('course.js'),env);
let count=0;
for(const item of LESSONS){
 const l={...item,done:true,quiz:item.quiz.map(([q,...o])=>({q,o}))};
 assert.equal(l.quiz.length,3);
 for(const {o} of l.quiz)assert.equal(new Set(o).size,3);
 const pages=env.coursePages(l),n=pages.length;
 assert.equal(new Set(l.sections.map(x=>x[0])).size,l.sections.length);
 assert.equal(pages.filter(p=>p.round!=null).length,3);
 assert.equal(new Set([0,1,2].map(j=>env.recallOptions(l,j).target)).size,3);
 for(let i=0;i<n+3;i++){
  env.LS={l,pages,n,i,a:[],game:[]};
  const html=await env.V.lesson(l.id);
  assert(html.includes('growPot')&&html.includes('advance'));
  assert(!html.includes('undefined'),String(l.id));
  if(pages[i]?.round!=null){
   const {ids,target}=env.recallOptions(l,pages[i].round);
   assert.equal(new Set(ids).size,3);
   assert(ids.includes(target));
   env.LS.game[pages[i].round]=target;
   assert(env.recallMarkup().includes('Верно!'));
  }
  count++;
 }
}
console.log('Проверено уроков —',LESSONS.length,'шагов —',count);
