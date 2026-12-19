import {gardenAnswers} from '../lib/plan.js';
import {LESSONS} from '../lib/lessons.js';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const env={V:{},seasonIndex:0};
runInNewContext(readFileSync(new URL('../public/plan.js',import.meta.url),'utf8')+';this.quiz=gardenQuiz',env);
const base={survey:1,city:'Москва',place:['Дача'],level:'Любитель',crop:1,stage:1,goal:0,light:1,pace:1,access:0,format:0};
assert.equal(env.quiz.length,10);
assert.equal(gardenAnswers({...base,stage:-1}),null);
assert.equal(gardenAnswers({...base,city:' '}),null);
assert.deepEqual(gardenAnswers({city:'Казань',cityOnly:true},base),{...base,city:'Казань'});
assert.deepEqual(gardenAnswers({...base,admin:true}),base);
const free=new Set(LESSONS.filter(l=>l.free).map(l=>l.id));
let count=0;
for(const level of env.quiz[0][2])for(const place of env.quiz[1][2])for(let stage=0;stage<5;stage++)for(let crop=0;crop<6;crop++)for(let goal=0;goal<4;goal++)for(let pace=0;pace<3;pace++){
 const p=gardenAnswers({...base,level,place:[place],stage,crop,goal,pace,format:pace,light:goal,access:pace});
 const [name,info,steps]=env.makeRoute(p);
 assert(!JSON.stringify([name,info,steps]).includes('undefined'));
 assert.equal(steps.length,4+pace);
 assert(steps.every(([id,title,task])=>free.has(id)&&title&&task));
 if(stage===1)assert.equal(steps[0][1],'Проверьте готовность места');
 count++;
}
console.log('Проверено планов',count);
