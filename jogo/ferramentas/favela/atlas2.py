# segundo atlas: mosaico do sol na porta do bar, pintura "Alto do Sol", letras das areas e setas
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
N=1024;R=np.random.RandomState(9);A=Image.new('RGB',(N,N),(214,212,204));D=ImageDraw.Draw(A);F=lambda t:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',t)
# desenho base do mosaico, depois quebrado em caquinhos
b=Image.new('RGB',(512,1024),(58,150,176));d=ImageDraw.Draw(b)
for k in range(16):
    a=k*np.pi/8;c=(256,330);d.polygon([(c[0]+300*np.cos(a-.09),c[1]+300*np.sin(a-.09)),(c[0]+300*np.cos(a+.09),c[1]+300*np.sin(a+.09)),(c[0]+120*np.cos(a+.16),c[1]+120*np.sin(a+.16)),(c[0]+120*np.cos(a-.16),c[1]+120*np.sin(a-.16))],fill=(238,150,46) if k%2 else (214,70,48))
d.ellipse((116,190,396,470),fill=(250,206,62));d.ellipse((150,224,362,436),fill=(255,232,140))
for x in(210,302):d.ellipse((x-15,300,x+15,330),fill=(40,50,80))
d.arc((200,310,312,400),20,160,fill=(190,60,40),width=14)
for j in range(7):
    y=640+j*58;d.polygon([(0,1024),(0,y)]+[(x,y+22*np.sin(x/41+j*1.3)) for x in range(0,513,8)]+[(512,1024)],fill=[(240,240,232),(34,96,160),(70,190,190),(24,60,120),(236,200,80),(34,120,150),(18,44,92)][j])
d.rectangle((0,0,511,1023),outline=(236,236,226),width=26)
p=np.asarray(b).astype(float);n=2600;S=np.c_[R.uniform(0,512,n),R.uniform(0,1024,n)]
from scipy.spatial import cKDTree
Y,X=np.mgrid[0:1024,0:512];q,i=cKDTree(S).query(np.c_[X.ravel(),Y.ravel()],k=2);c=p[S[:,1].astype(int),S[:,0].astype(int)]*(R.uniform(.72,1.15,n)[:,None]);m=c[i[:,0]].reshape(1024,512,3);g=((q[:,1]-q[:,0])<2.0).reshape(1024,512,1);m=np.where(g,np.array([196,190,176.]),m)
A.paste(Image.fromarray(m.clip(0,255).astype(np.uint8)),(0,0))
def pinta(x,y,w,h,fundo,cor,s,t,seta=0):
    D.rectangle((x,y,x+w-1,y+h-1),fill=fundo);D.text((x+w/2+(0 if not seta else -seta*w*.14),y+h/2),s,font=F(t),fill=cor,anchor='mm')
    if seta:
        c=x+w*(.80 if seta>0 else .20);k=h*.22;D.polygon([(c+seta*k*1.3,y+h/2),(c-seta*k*.2,y+h/2-k),(c-seta*k*.2,y+h/2-k*.4),(c-seta*k*1.4,y+h/2-k*.4),(c-seta*k*1.4,y+h/2+k*.4),(c-seta*k*.2,y+h/2+k*.4),(c-seta*k*.2,y+h/2+k)],fill=cor)
pinta(512,0,512,256,(188,52,42),(250,240,220),'QUADRA  A',70);pinta(512,256,512,256,(36,92,150),(250,240,220),'LAJE  B',88)
pinta(512,512,256,128,(226,222,208),(188,40,34),'A',96,1);pinta(768,512,256,128,(226,222,208),(28,84,150),'B',96,1);pinta(512,640,256,128,(226,222,208),(40,40,44),'BAR',62,1);pinta(768,640,256,128,(236,150,60),(40,30,60),'VARAL',52)
D.rectangle((512,768,1023,1023),fill=(246,196,70));D.ellipse((560,800,720,960),fill=(220,70,46));D.text((860,850),'ALTO',font=F(74),fill=(30,60,110),anchor='mm');D.text((860,930),'DO SOL',font=F(64),fill=(30,60,110),anchor='mm')
from scipy.ndimage import zoom
f=.5*zoom(R.rand(12,12),N/12,order=3)[:N,:N]+.3*zoom(R.rand(70,70),N/70,order=3)[:N,:N]+.2*zoom(R.rand(300,300),N/300,order=1)[:N,:N];a=np.asarray(A).astype(float);k=np.clip(.62+.62*f,0,1.1)[...,None];r=np.clip((zoom(R.rand(120,120),N/120,order=3)[:N,:N]-.84)*7,0,1)[...,None];r[:, :512]*=.2;a=a*k*(1-r*.7)+np.array([150,140,126])*r*.7
Image.fromarray(a.clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.5)).save('ph/tex/placas2-d.jpg',quality=92);Image.new('RGB',(512,512),(128,128,255)).save('ph/tex/placas2-n.jpg')
