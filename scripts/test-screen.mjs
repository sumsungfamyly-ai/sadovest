import {readFileSync as read} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
import assert from 'node:assert/strict';
const src=f=>read('public/'+f,'utf8');
const handlers={},root={scrollTop:0,scrollHeight:1200,clientHeight:600};
let disabled=false;
const doc={scrollingElement:root,addEventListener:(k,fn)=>handlers[k]=fn};
runInNewContext(src('gestures.js'),{document:doc,window:{Telegram:{WebApp:{disableVerticalSwipes(){disabled=true}}}}});
assert(disabled);
function gesture(type,props){
 let stopped=false;
 handlers[type]({...props,cancelable:true,preventDefault:()=>stopped=true});
 return stopped
}
const at=y=>({touches:[{clientX:0,clientY:y}]});
gesture('touchstart',at(10));
assert(gesture('touchmove',at(25)));
assert(!gesture('touchmove',at(10)));
root.scrollTop=600;
assert(gesture('touchmove',at(5)));
assert(!gesture('touchmove',at(20)));
assert(gesture('touchmove',{touches:[{},{}]}));
assert(gesture('wheel',{ctrlKey:true}));
assert(!gesture('wheel',{}));
const html=src('index.html');
assert(!html.includes('sodaLogo'));
new Script([...html.matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g)].map(([,url,s])=>url?.startsWith('/')?src(url.slice(1)):s).join('\n;\n'));
const nodes={},node=id=>nodes[id]??={};
const env={V:{},document:{addEventListener(){},getElementById:node,querySelector:node,querySelectorAll:()=>[]},setTimeout(){},cur:'film',head:()=>'',esc:String,fetch:async url=>({json:()=>JSON.parse(src(url.slice(1).split('?')[0]))})};
runInNewContext(['data2','data3','hacks2','academy'].map(f=>src(f+'.js')).join('\n'),env);
for(let i=0;i<10;i++){
 env.curArg=i;
 const markup=await env.V.film(i);
 assert(markup.includes('jumpPart(6)')&&markup.includes('Бонус'));
 const video={dataset:{},isConnected:true};
 for(const t of [0,12,24,36,48,60,66,72,78]){
  video.currentTime=t;env.movieTick(video);
  assert(nodes.stepExplain.textContent?.length>10);
  assert.equal(nodes.bonusCheck.hidden,t<72)
 }
 const checks=JSON.parse(src('film/checks.json'));
 assert.equal(nodes.stepExplain.textContent,checks[i][4]);
}
console.log('OK: gestures, app scripts, 10 video timelines');
