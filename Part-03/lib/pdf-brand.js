// Fixed-width PDF string operands keep stream lengths and xref offsets intact.
const valid=name=>typeof name==='string'&&/^[a-zA-Z0-9_]{5,32}$/.test(name);
let cache;
export async function brandPdf(source,telegram){
 let username=cache?.name;
 if(!username||cache.until<Date.now()){
  const info=await telegram('getMe',{}).catch(()=>null);
  if(info?.ok&&valid(info.result?.username)){
   username=info.result.username;
   cache={name:username,until:Date.now()+300000};
  }else if(!username){
   const fallback=process.env.BOT_USERNAME?.replace(/^@/,'');
   if(valid(fallback))username=fallback;
  }
 }
 if(!username)return source;
 return stampGuide(source,username);
}
export function stampGuide(source,name){
 if(!valid(name))throw new Error('Проверьте имя бота');
 const out=Buffer.from(source);
 for(const [text,width,replacement] of [
  ['Sadovest   /   Telegram',52,'Sadovest   /   @'+name],
  ['TELEGRAM',34,'@'+name]
 ]){
  const needle=Buffer.from('('+text.padEnd(width)+') Tj ET','ascii');
  for(let pos=out.indexOf(needle);pos>=0;pos=out.indexOf(needle,pos+needle.length)){
   out.write(replacement.padEnd(width),pos+1,width,'ascii');
  }
 }
 return out;
}
