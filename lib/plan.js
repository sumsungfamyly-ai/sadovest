const places=['Дача','Теплица','Балкон','Огород во дворе','Подоконник','Пока выбираю'];
const levels=['Новичок','Любитель','Опытный'];
const limits={stage:5,crop:6,goal:4,light:4,pace:3,access:3,format:3};
export function gardenAnswers(b,previous){
 const city=typeof b.city==='string'?b.city.trim().slice(0,40):'';
 if(!city)return null;
 if(b.cityOnly===true)return previous?{...previous,city}:null;
 const place=[...new Set(Array.isArray(b.place)?b.place.filter(p=>places.includes(p)):[])];
 if(!place.length||!levels.includes(b.level))return null;
 const profile={...previous,place,level:b.level,city};
 if(b.survey===1){
  for(const [key,n] of Object.entries(limits)){
   if(!Number.isInteger(b[key])||b[key]<0||b[key]>=n)return null;
   profile[key]=b[key];
  }
  profile.survey=1;
 }
 return profile;
}
