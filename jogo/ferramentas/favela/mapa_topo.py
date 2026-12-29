import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import traco as tr
from shapely.geometry import LineString
S=2240;M_=44;K=S/(2*M_);p=lambda x,z:((x+M_)*K,(z+M_)*K)
im=Image.open('out/alto_planta.png').convert('RGB').filter(ImageFilter.MedianFilter(3))
def masc(gs):
    m=Image.new('L',(S,S),0);d=ImageDraw.Draw(m)
    for g in gs:
        for q in getattr(g,'geoms',[g]):
            d.polygon([p(*c) for c in q.exterior.coords],fill=255)
            for h in q.interiors:d.polygon([p(*c) for c in h.coords],fill=0)
    return m
a=np.asarray(im).astype(float);g=a.mean(2,keepdims=True);a=(a*.45+g*.55)*.62                       # casas apagadas
m=np.asarray(masc([tr.CHAO]))[...,None]/255.;o=np.asarray(im).astype(float)
COR={'ladeira':(255,190,70),'escadao':(255,190,70),'escadaoB':(255,190,70),'quadra':(255,190,70),'travessaA':(120,215,175),'travessaB':(120,215,175),'meio':(110,200,255)};c=np.full((S,S,3),(225,222,214),float)
for (w,q),n in zip(tr.VIAS,tr.NOMES):
    if n in COR:k=np.asarray(masc([LineString(q).buffer(w/2,cap_style='flat',join_style='mitre')]))>0;c[k]=COR[n]
sal=np.asarray(masc([q for q,_ in tr.QUAD[:5]]))[...,None]/255.
cor=np.clip(o*.55+c*.62,0,255)*(1-sal)+np.clip(o*1.25+12,0,255)*sal;a=a*(1-m)+cor*m
im=Image.fromarray(a.clip(0,255).astype(np.uint8));d=ImageDraw.Draw(im)
for q in [tr.CHAO.exterior,*tr.CHAO.interiors]:d.line([p(*u) for u in q.coords],fill=(20,20,22),width=3)
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
def rot(x,z,t,s=30,cf=(20,22,26),ct=(255,255,255)):
    X,Y=p(x,z);b=d.multiline_textbbox((X,Y),t,font=F(s),anchor='mm',align='center',spacing=6);d.rounded_rectangle((b[0]-12,b[1]-9,b[2]+12,b[3]+9),10,fill=cf);d.multiline_text((X,Y),t,font=F(s),fill=ct,anchor='mm',align='center',spacing=6)
rot(0,38.2,'BASE AZUL (seu time)',34,(28,88,190));rot(0,-40.6,'BASE VERMELHA',34,(186,40,36));rot(-28,-14.8,'QUADRA A',34);rot(21,-14.6,'LAJE B',34);rot(-.2,3.7,'BAR',28)
rot(-19,31.6,'LADEIRA\n2,80 m',30,(150,96,10));rot(20.6,27.6,'ESCADÃO\n2,80 m',30,(150,96,10));rot(-5.6,22.4,'CENTRO\n2,80 m',30,(20,96,150));rot(14.2,4.2,'ATALHO 1,80 m',24);rot(-13.4,2.2,'OFICINA 2,50 m',24);rot(11.4,-.2,'VARAL 2,50 m',24);rot(-3.6,-25.2,'CAIXA ALTA',24,(40,110,85));rot(-9.4,-17.4,'TRAVESSA 2,40 m',24,(40,110,85));rot(-10.6,19,'LIGAÇÃO 2,30 m',24)
x,y=p(-42,42);d.line((x,y,x+10*K,y),fill=(255,255,255),width=8);d.text((x+5*K,y-14),'10 m',font=F(28),fill=(255,255,255),anchor='mb',stroke_width=3,stroke_fill=(0,0,0))
im.save('mapa-alto-do-sol.png')
