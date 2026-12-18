"""Из корня проекта: python scripts/guides/build.py. Требуются reportlab, pillow, node и шрифты Lora и Nunito."""
import os, json,io,subprocess,re
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from PIL import Image
D=Path(__file__).parent
P=Path('lib/pdf')
fonts=Path(os.environ.get('FONTS_DIR','/usr/share/fonts/truetype/artifacts'))
for name,face in [('N','Nunito_400Regular'),('B','Nunito_700Bold'),('L','Lora_700Bold'),('I','Lora_400Regular_Italic')]:
 pm.registerFont(TTFont(name,fonts/face.split('_')[0].lower()/(face+'.ttf')))
H=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');eval(fs.readFileSync('public/hacks2.js','utf8')+';console.log(JSON.stringify(HACKS))')"]))
lines=(D/'topics.txt').read_text().splitlines()
ex=(D/'practice.txt').read_text().splitlines()
sections=['Сезон и планирование','Почва и уход','Овощи','Плодовый сад и цветы','Дом и теплица']
colors=[('#265445','#e5efe3'),('#20576b','#e2f1f3'),('#97432d','#fae8db'),('#81364c','#f8e6e9'),('#48573a','#eceddc')]
free='cal water rotation seedtest harvest trial'.split()
ink='#1b332f'; muted='#46625a';light='#fff9ed';rule='#c8d6cc'
W,Y=595,842
items=[]
def line(x,y,x2,y2,c=rule,w=.65):
 pdf.setLineWidth(w);pdf.setStrokeColor(HexColor(c));pdf.line(x,Y-y,x2,Y-y2)
def rect(x,y,w,h,r,c):
 pdf.setFillColor(HexColor(c));pdf.roundRect(x,Y-y-h,w,h,r,fill=1,stroke=0)
def txt(x,y,s,f='N',size=13,c=ink,right=False,maxw=None):
 if maxw:
  while pm.stringWidth(s,f,size)>maxw:size-=.2
  assert size>8,(s,size)
 pdf.setFillColor(HexColor(c));pdf.setFont(f,size)
 (pdf.drawRightString if right else pdf.drawString)(x,Y-y,s)
def wrap(t,w,f,size):
 rows=[]
 for word in t.split():
  if not rows or pm.stringWidth(rows[-1]+' '+word,f,size)>w:rows.append(word)
  else:rows[-1]+=' '+word
 return rows
def para(x,y,t,w,size=13.3,dy=17.6,f='N',color=ink):
 for row in wrap(t,w,f,size):
  txt(x,y,row,f,size,color);y+=dy
 return y
def frame(pg):
 pdf.setTitle('Sadovest · '+title);pdf.setAuthor('Sadovest');pdf.setCreator('Sadovest');pdf.setSubject(sub)
 rect(0,0,W,Y,0,'#fffefa')
 txt(39,37,'Sadovest','L',20,accent)
 txt(556,35,sections[group].upper()+'    /    '+num,'B',10,accent,True)
 line(39,49,556,49)
 pdf.saveState();pdf.translate(31,302);pdf.rotate(90);txt(0,Y,'Sadovest','L',27,'#d7e3da');pdf.restoreState()
 line(39,793,556,793)
 # Fixed-size ASCII literal patched by lib/pdf-brand.js before Telegram delivery.
 label='Sadovest   /   Telegram'
 pdf.addLiteral('BT /F1 11 Tf 0.62 0.72 0.67 rg 0 1 -1 0 30 447 Tm ('+'TELEGRAM'.ljust(34)+') Tj ET')
 pdf.addLiteral('BT /F1 10 Tf 0.18 0.34 0.30 rg 1 0 0 1 40 27 Tm ('+label.ljust(52)+') Tj ET')
 txt(556,815,num+'    /    '+str(pg)+'  из  2','B',10,muted,True)
def titleblock():
 rect(38,66,519,152,20,accent)
 rect(415,76,131,131,16,'#fff5de')
 pdf.drawImage(pic,421,Y-201,119,119)
 txt(56,95,'ПРАКТИЧЕСКАЯ СЕРИЯ    /    '+num,'B',10,'#f8deb4')
 size=30
 while len(wrap(title,350,'L',size))>2:size-=1
 rows=wrap(title,350,'L',size)
 para(56,140 if len(rows)==1 else 132,title,350,size,32,'L','#ffffff')
 txt(56,193,sub,'N',12.4,'#ffffff',maxw=347)
def makepic(n):
 sheet=['icons','crops','herbs','orchard'][0 if n<16 else 1+(n-16)//36]
 im=Image.open('public/art/'+sheet+'.webp').convert('RGB')
 cols=4 if n<16 else 6
 j=n if n<16 else (n-16)%36
 x,y=j%cols,j//cols
 w,h=im.width/cols,im.height/cols
 thumb=im.crop((round(x*w)+3,round(y*h)+3,round((x+1)*w)-3,round((y+1)*h)-3))
 thumb.save('public/covers/'+key+'.webp',quality=84)
 buf=io.BytesIO();thumb.save(buf,'JPEG',quality=92);buf.seek(0)
 return ImageReader(buf)
for i in range(len(ex)):
 key,g,im,ids,sub,title=lines[i*7].split('|')
 group=int(g);accent,tint=colors[group];num='%02d'%(i+1)
 pic=makepic(int(im));data=[s.split('|') for s in lines[i*7+1:i*7+6]]
 cols=lines[i*7+6].split('|')
 pdf=Canvas(str(P/(key+'.pdf')),pagesize=(W,Y),pageCompression=0,invariant=1)
 frame(1);titleblock()
 y=251;size=13.5
 while True:
  lead=size*1.29
  heights=[len(wrap(body,466,'N',size))*lead+26 for h,body in data]
  if sum(heights)<=505:break
  size-=.2
 assert size>11.3
 gap=(527-sum(heights))/4
 for j,(h,body) in enumerate(data):
  rect(39,y-18,32,28,8,tint);txt(48,y+1,'%02d'%(j+1),'B',12,accent)
  txt(85,y,h,'L',16,accent);para(85,y+21,body,466,size,lead)
  y+=heights[j]+gap
  if j<4:line(85,y-23,553,y-23)
 pdf.showPage();frame(2)
 txt(39,84,title,'L',25,accent,maxw=510)
 rect(39,104,517,153,16,tint)
 h,body=ex[i].split('|');txt(56,131,'ПРАКТИКУМ    /    '+num,'B',10,accent)
 txt(56,158,h,'L',18,accent,maxw=485)
 end=para(56,182,body,480,13.2,17)
 assert end<264,(key,end)
 txt(39,292,'Два полезных приёма','L',18,ink)
 for j,hid in enumerate(map(int,ids.split(','))):
  x=39+j*268;cat,h,why,how,level=H[hid]
  txt(x,323,h,'B',14,accent,maxw=246)
  a=para(x,346,why,244,12.4,15.6,'I',muted)
  b=para(x,a+5,how,244,12.5,15.7)
  assert b<503,(key,h,b)
 line(296,310,296,481)
 txt(39,517,'Лист наблюдений','L',19,ink)
 txt(556,516,'Дата   ____  /  ____  /  ______','B',11,muted,True)
 rect(39,534,517,33,7,accent)
 for j,x in enumerate([39,208,365]):
  txt(x+10,555,cols[j],'B',11.8,'#ffffff',maxw=[150,138,170][j])
  if j:line(x,567,x,697)
 for j in range(4):line(39,599.5+32.5*j,556,599.5+32.5*j)
 txt(39,726,'Что изменю в следующий раз','I',14,accent)
 line(39,751,556,751);line(39,776,556,776)
 pdf.showPage();pdf.save()
 items.append(dict(id=key,title=title,vip=int(key not in free),section=sections[group],summary=sub,pages=2,topics=[h for h,t in data]))
P.joinpath('index.json').write_text(json.dumps(items,ensure_ascii=False,indent=2))
