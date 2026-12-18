"""Run after build.py with PyMuPDF installed. Creates a printable collection with internal links."""
import fitz, io, json, os
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from PIL import Image
fonts=Path(os.environ.get('FONTS_DIR','/usr/share/fonts/truetype/artifacts'))
for name,face in [('N','Nunito_400Regular'),('B','Nunito_700Bold'),('L','Lora_700Bold')]:
 pm.registerFont(TTFont(name,fonts/face.split('_')[0].lower()/(face+'.ttf')))
items=json.load(open('lib/pdf/index.json'))
buf=io.BytesIO()
c=Canvas(buf,pagesize=(595,842))
pine='#143f34';peach='#f7e0b0'
def label(x,y,t,f='B',size=13,col=pine):
 c.setFont(f,size);c.setFillColor(HexColor(col));c.drawString(x,842-y,t)
c.setFillColor(HexColor(pine));c.rect(0,0,595,842,fill=1,stroke=0)
c.drawImage(ImageReader(Image.open('public/film/5.webp').convert('RGB')),0,0,595,595)
c.setFillColor(HexColor(pine));c.roundRect(0,511,595,146,50,fill=1,stroke=0)
label(40,54,'Sadovest','L',24,peach)
label(40,128,'Огород и сад','L',54,'#ffffff')
label(42,179,'40 практических пособий','B',24,peach)
label(43,212,'От первого посева до хранения урожая','N',18,'#ffffff')
label(43,284,'ПОЛЕВАЯ БИБЛИОТЕКА     /     ВЫПУСК 01','B',12,peach)
c.showPage()
for page in range(2):
 label(40,45,'Sadovest     /     ПОЛЕВАЯ БИБЛИОТЕКА','B',11)
 label(40,96,'Содержание','L',34)
 label(40,128,'Нажмите на название, чтобы открыть пособие.','N',14)
 label(40,151,'Нажмите на Sadovest вверху страницы, чтобы вернуться сюда.','N',13)
 for j in range(20):
  i=20*page+j;y=195+j*31;f=items[i]
  label(40,y,'%02d'%(i+1),'B',12,'#97432d');label(80,y,f['title'],'B',14)
  label(527,y,str(4+2*i),'B',13)
  c.setStrokeColor(HexColor('#dce6db'));c.line(40,842-y-8,555,842-y-8)
 label(40,820,'СОДЕРЖАНИЕ     /     '+str(page+1)+' ИЗ 2','B',10)
 c.showPage()
c.save()
out=fitz.open(stream=buf.getvalue(),filetype='pdf')
toc=[[1,'Содержание',2]]
for i,f in enumerate(items):
 doc=fitz.open('lib/pdf/'+f['id']+'.pdf')
 out.insert_pdf(doc)
 toc.append([1,f['title'],4+i*2])
def link(a,b,rect):
 out[a].insert_link(dict(kind=fitz.LINK_GOTO,page=b,from_=rect,**{'from':fitz.Rect(rect)},to=fitz.Point(0,0)))
link(0,1,(0,0,595,842))
for i in range(len(items)):
 y=195+31*(i%20)
 link(1+i//20,3+2*i,(34,y-19,560,y+10))
 for a in range(2):link(3+2*i+a,1+i//20,(30,10,170,50))
out.set_toc(toc)
out.set_metadata({'title':'Огород и сад. 40 практических пособий','author':'Sadovest'})
out.save('../Sadovest-40.pdf',garbage=4,deflate=True)
