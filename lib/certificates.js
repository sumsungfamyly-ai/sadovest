import {readFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {LESSONS} from './lessons.js';
const range=(start,n)=>Array.from({length:n},(_,i)=>start+i);
const tracks=[
 ['first','Первая грядка',range(1,5)],
 ['care','От рассады до зимовки',range(6,5)],
 ['practice','Практика садовода',range(237,5)],
 ['field','Полевые исследования',range(242,6)],
 ['full','Полный курс СадоВест',LESSONS.map(l=>l.id)]
];
export function certificates(user){
 const done=new Set(user.progress);
 return tracks.map(([id,title,ids])=>({id,title,total:ids.length,completed:ids.filter(i=>done.has(i)).length,next:ids.find(i=>!done.has(i)),issued:user.diplomas?.[id]?.date,holder:user.diplomas?.[id]?.name,serial:user.diplomas?.[id]?.serial}));
}
let art;
function assets(){
 const load=file=>readFileSync('lib/pdf/diploma/'+file);
 if(!art){
  art={paper:load('paper.jpg')};
  for(const key of ['serif','body'])art[key]={map:JSON.parse(load(key+'.json')),bytes:load(key+'.ttf')};
 }
 return art
}
export function makeCertificate(user,id,input,now=Date.now(),sample=false){
 const course=certificates(user).find(c=>c.id===id);
 if(!course||course.completed!==course.total)throw Error('Для сертификата завершите все уроки курса.');
 const name=String(input??'').normalize('NFC').trim().replace(/\s+/gu,' ');
 if(!/^[\p{L}][\p{L} .’'ʼ-]{1,63}$/u.test(name)||[...name].some(c=>!assets().serif.map[c]))throw Error('Укажите имя и фамилию кириллицей или латиницей, от 2 до 64 знаков.');
 if(course.holder&&course.holder!==name)throw Error('Этот сертификат уже оформлен на другое имя.');
 const date=user.diplomas?.[id]?.date||now;
 const serial=sample?'SV-DEMO':course.serial||'SV-'+createHash('sha256').update(JSON.stringify([user.id,id,date,name])).digest('hex').slice(0,16).toUpperCase();
 const displayDate=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric'}).format(date);
 const pdf=render(name,course,serial,displayDate);
 return {pdf,name,date,serial,course};
}
const hex=n=>n.toString(16).padStart(4,'0');
function render(name,course,serial,date){
 const objects=[null,null,null], add=buf=>objects.push(buf);
 const stream=(bytes,tag='')=>Buffer.concat([Buffer.from('<< '+tag+' /Length '+bytes.length+' >>\nstream\n'),bytes,Buffer.from('\nendstream')]);
 const image=add(stream(assets().paper,'/Type /XObject /Subtype /Image /Width 1491 /Height 1055 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode'));
 const used={body:new Map(),serif:new Map()};
 function font(key){
  const base=key==='serif'?'Lora-Bold':'Nunito-Regular';
  const bytes=assets()[key].bytes;
  const file=add(stream(deflateSync(bytes),'/Filter /FlateDecode /Length1 '+bytes.length));
  const desc=add(`<< /Type /FontDescriptor /FontName /${base} /Flags 32 /FontBBox [-600 -500 1700 1300] /ItalicAngle 0 /Ascent 1020 /Descent -300 /CapHeight 710 /StemV 90 /FontFile2 ${file} 0 R >>`);
  const glyphs=Array.from(used[key],([c,[gid,w]])=>({gid,w,c})).sort((a,b)=>a.gid-b.gid);
  const widths=glyphs.map(g=>g.gid+' ['+g.w+']').join(' ');
  const cid=add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${base} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /CIDToGIDMap /Identity /W [${widths}] >>`);
  const map=glyphs.map(g=>'<'+hex(g.gid)+'> <'+hex(g.c.charCodeAt(0))+'>').join('\n');
  const cmap=add(stream(Buffer.from(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
${glyphs.length} beginbfchar
${map}
endbfchar endcmap CMapName currentdict /CMap defineresource pop end end`)));
  return add(`<< /Type /Font /Subtype /Type0 /BaseFont /${base} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${cmap} 0 R >>`);
 }
 const pine='.07 .24 .19',brass='.55 .35 .11',jet='.12 .20 .23';
 let s='q 842 0 0 596 0 0 cm /Bg Do Q\n.68 .49 .20 RG 1 w 16 16 810 564 re S .45 w 21 21 800 554 re S\n';
 function text(t,y,size,key='body',color=pine,x=421,max=550,spacing=0){
  let str='',width=0;
  for(const ch of t){
   const glyph=assets()[key].map[ch];
   if(!glyph)throw Error('Недоступный символ '+ch);
   used[key].set(ch,glyph);width+=glyph[1]/1000;str+=hex(glyph[0]);
  }
  const pad=spacing*(t.length-1);
  size=Math.min(size,(max-pad)/width);
  s+=`BT /${key} ${size} Tf ${spacing} Tc ${color} rg 1 0 0 1 ${x-(width*size+pad)/2} ${y} Tm <${str}> Tj ET\n`
 }
 text('Sadovest',525,24,'serif');
 text('Ш К О Л А   С А Д О В О Д С Т В А',503,10,'body',brass);
 text('СЕРТИФИКАТ',423,50,'serif',pine,421,510,3);
 text('о прохождении курса',393,18,'body',jet);
 s+='1 w 344 367 m 411 367 l 431 367 m 498 367 l S 421 372 m 426 367 l 421 362 l 416 367 l h S\n';
 const pieces=name.split(' ');
 if(name.length>30&&pieces.length>1){
  let k=1;for(let i=2;i<pieces.length;i++)if(Math.abs(pieces.slice(0,i).join(' ').length-name.length/2)<Math.abs(pieces.slice(0,k).join(' ').length-name.length/2))k=i;
  text(pieces.slice(0,k).join(' '),328,27,'serif',pine,421,535);
  text(pieces.slice(k).join(' '),296,27,'serif',pine,421,535);
 }else text(name,305,39,'serif',pine,421,542);
 text(serial+'   ·   СадоВест   ·   '+serial,276,8,'body','.39 .51 .45',421,430,1);
 text('Курс «'+course.title+'»',249,22,'serif',brass);
 text('Завершены все уроки курса и пройдены итоговые тесты',218,15,'body',jet);
 text('Уроков пройдено  ·  '+course.total+' из '+course.total,193,13,'body',jet);
 // Embossed seal with a two-leaf sprout.
 s+='q .08 .29 .22 rg .8 .6 .26 RG 1.4 w ';
 for(let i=0;i<80;i++){const a=i*Math.PI/40,r=i%2?40:43;s+=(421+r*Math.cos(a))+' '+(113+r*Math.sin(a))+(i?' l ':' m ')}
 s+='h B 387 113 m 387 158 455 158 455 113 c 455 68 387 68 387 113 c S .96 .81 .48 rg 421 104 m 421 122 407 124 401 124 c 402 112 407 104 421 104 c f 422 110 m 422 126 435 131 441 131 c 442 118 433 110 422 110 c f 2 w 421 92 m 420 110 423 116 433 123 c S Q\n';
 text(date,104,13,'body',jet,276,150);
 text('Вадим Романов',83,13,'serif',pine,585,164);
 text('Дата выдачи',83,11,'body',brass,276,142);
 text('Автор проекта',66,10,'body',brass,585,150);
 text(serial==='SV-DEMO'?'ОБРАЗЕЦ   ·   SV-DEMO':serial,40,11,'body',brass,421,260,1.3);
 text('Проверка в боте   /verify   номер   имя и фамилия',168,9,'body',pine);
 // Original cursive monogram В. Романов
 s+=`q .88 .065 -.10 .88 502 117 cm .07 .18 .31 RG 1 J 1 j
 1.75 w 8 13 m -2 29 56 50 38 29 c 32 22 17 20 18 21 c 20 24 48 26 30 9 c 21 0 8 -2 11 5 c 14 12 23 32 26 36 c S
 3 w 39 5 m 40 6 l S
 1.7 w 45 -6 m 58 21 74 51 66 40 c 52 21 38 -18 50 -11 c 59 -5 68 17 57 19 c 45 21 48 45 78 43 c 112 41 74 14 59 17 c S
 1.5 w 63 9 m 76 25 84 19 75 9 c 65 -1 64 12 74 16 c 84 17 78 2 89 16 c 96 26 86 0 95 10 c 108 27 93 1 106 9 c 123 26 119 11 112 7 c 100 1 115 24 120 18 c 122 15 109 1 124 11 c 133 18 131 26 124 8 c 141 24 131 4 139 9 c 150 26 158 16 147 8 c 141 4 140 15 150 16 c 164 16 166 32 166 34 c 165 44 147 -2 164 7 c 175 14 162 16 159 10 c 157 4 169 4 184 18 c S
 .95 w 5 -10 m 45 1 117 -3 181 1 c 202 3 182 -2 165 -4 c 108 -10 57 -13 30 -21 c S Q\n`;
 const serif=font('serif'),body=font('body'),contents=add(stream(Buffer.from(s)));
 objects[0]='<< /Type /Catalog /Pages 2 0 R >>';
 objects[1]='<< /Type /Pages /Count 1 /Kids [3 0 R] >>';
 objects[2]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 596] /Resources << /Font << /serif ${serif} 0 R /body ${body} 0 R >> /XObject << /Bg ${image} 0 R >> >> /Contents ${contents} 0 R >>`;
 const parts=[Buffer.from('%PDF-1.6\n%\xff\xff\xff\xff\n','latin1')];let offset=parts[0].length;
 let xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
 objects.forEach((value,i)=>{
  xref+=String(offset).padStart(10,'0')+' 00000 n \n';
  const part=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),Buffer.from(value),Buffer.from('\nendobj\n')]);
  parts.push(part);offset+=part.length
 });
 parts.push(Buffer.from(xref+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF`));
 return Buffer.concat(parts)
}
