import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {LESSONS} from '../lib/lessons.js';
const source=name=>read(new URL('../public/'+name,import.meta.url),'utf8');
const env={V:{},document:{addEventListener(){}},setTimeout(){},me:{id:1,profile:{level:'Новичок'}},head:()=>'',esc:x=>x,bm:()=>'',chunk:(key,items,render)=>items.map(render).join('')};
runInNewContext(['data2','data3','hacks2','academy'].map(f=>source(f+'.js')).join('\n')+'\nthis.data={HACKS,DICT,passages,pathways,fieldTools}',env);
const {HACKS,DICT,passages,pathways,fieldTools}=env.data;
assert.equal(new Set(DICT.map(d=>d[0])).size,186);
assert.equal(HACKS.length,120);
assert.equal(new Set(HACKS.map(h=>h[1])).size,120);
assert.equal(passages.length,7);
assert.equal(env.dayIndex(new Date(2027,0,1))-env.dayIndex(new Date(2026,11,31)),1);
for(const [i,h] of HACKS.entries()){
 assert([0,1,2].includes(h[4]));
 assert(env.V.hacks(i).includes(h[1]));
}
for(const [i,tool] of Object.entries(fieldTools)){
 assert(env.fieldTool(i).includes(tool[3](tool[2])));
 assert(!/NaN|Infinity/.test(tool[3](tool[2].map(()=>0))));
}
assert(fieldTools[75][3]([220,92,90]).includes('92 мл'));
for(const [,,steps] of pathways){
 assert.equal(steps.length,6);
 for(const [id] of steps)assert(LESSONS.some(x=>x.id===id&&x.free));
}
const films=JSON.parse(source('film/chapters.json'));
assert.equal(films.length,10);
for(const [i,f] of films.entries()){
 assert.equal(f.length,7);
 assert.equal(LESSONS[236+i].sections[0][0],f[2][0]);
 assert.equal(read(new URL('../public/film/'+i+'.mp4',import.meta.url)).subarray(4,8).toString(),'ftyp');
}
console.log('Проверены 120 карточек, 5 калькуляторов, 186 терминов, цитаты, маршруты и привязка роликов.');
