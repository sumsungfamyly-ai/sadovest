import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {LESSONS} from '../lib/lessons.js';
const source=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
let active;
const env={V:{},LS:null,me:{id:5},head:()=>'',bm:()=>'',esc:String,ABV:'АБВГ',diplomaEntry:()=>'',cur:'lesson',api:async()=>active,readSlides:()=>[],forgetSlide(){},saveSlide(){}};
runInNewContext(source('data2.js')+'\n'+source('data3.js')+'\n'+source('course.js'),env);
let count=0,sections=0;
const ids=new Set(),cases=new Set();
for(const item of LESSONS){
 const {id}=item;
 assert(!ids.has(id));ids.add(id);
 assert(item.sections.length>=3);
 assert.equal(new Set(item.sections.map(x=>x[0])).size,item.sections.length,String(id));
 assert.equal(item.exercise.length,2);
 assert(item.exercise[0].includes('?')||item.exercise[0].endsWith('.'),String(id));
 assert(item.exercise[1].length>40,String(id));cases.add(item.exercise[0]);
 assert.equal(item.quiz.length,3);
 for(const [q,...o] of item.quiz){
  assert(q&&o.every(t=>t.trim()));assert.equal(o.length,3);
  assert.equal(new Set(o.map(t=>t.trim().toLowerCase())).size,3);
 }
 env.curArg=id;env.LS=null;
 active={...item,done:false,quiz:item.quiz.map(([q,...o])=>({q,o:o.reverse()}))};
 for(let i=0;i<5;i++){
  if(i)env.LS.i=i;
  const html=await env.V.lesson(id);
  assert(!/undefined|NaN|growScene|gardenStage|courseStamp|gardenCan|<img|<svg|Из какого это раздела/.test(html),String(id));
  assert(html.includes('id="advance"'));
  if(!i){
   assert(html.includes('Теория')&&html.includes('К практике')&&!html.includes('textarea'));
   assert.equal(html.includes('lessonMovie'),id>=237&&id<=246);
   for(const [h,t] of item.sections){
    assert(h.trim()&&t.length>=30);
    assert(html.includes('<h2>'+h+'</h2>')&&html.replaceAll('</p><p>',' ').includes(t),id+' '+h);sections++;
   }
  }else if(i===1){
   assert(html.includes('К тесту')&&html.includes('id="idea"'));
   for(const t of item.exercise)assert(html.replaceAll('</p><p>',' ').includes(t),String(id))
  }else{
   const question=item.quiz[i-2];assert(question.every(t=>html.includes(t)));
   assert.equal((html.match(/data-question/g)||[]).length,3);
   assert(html.includes('id="advance" disabled'));
   env.LS.a[i-2]=question[1];
   assert((await env.V.lesson(id)).includes('aria-pressed="true"'));
  }
  count++
 }
 for(const passed of [false,true]){
  env.LS.res={score:passed?3:0,total:3,passed,review:item.quiz.map(([q,right,mine])=>({q,right,mine,ok:passed}))};
  const result=await env.V.lesson(id);
  assert(item.quiz.every(([q,a])=>result.includes(q)&&result.includes(a)));
  assert(!result.includes('growScene'));count++
 }
}
assert.equal(ids.size,247);assert.equal(cases.size,247);
for(const [i,expect] of [[1,0],[6,1],[10,2],[11,3],[12,4]])assert.equal(env.restoredPage({v:41,n:10,i},['a','b',null]),expect);
assert.equal(env.restoredPage({v:41,n:10,i:12},[null,'b','c']),2);
console.log(LESSONS.length,'уроков,',sections,'разделов,',cases.size,'задач,',3*LESSONS.length,'вопрос,',count,'состояний');
