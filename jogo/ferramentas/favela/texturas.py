# texturas proprias: tijolo furado aparente (8 furos, 19 x 29 cm) e o atlas de placas e murais
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter as gf,zoom
R=np.random.RandomState(5);N=1024
def ru(n,s):                                                               # ruido que repete
    a=R.rand(n,n);a=np.pad(a,2,mode='wrap');b=zoom(a,N/n,order=3);o=int(2*N/n);return b[o:o+N,o:o+N]
fb=.5*ru(8,0)+.25*ru(24,0)+.15*ru(80,0)+.1*ru(256,0)
C,L=8,12;cw,lh=N/C,N/L;Y,X=np.mgrid[0:N,0:N].astype(float);X+=(ru(40,0)-.5)*5;Y+=(ru(40,0)-.5)*5
lin=np.floor(Y/lh).astype(int)%L;xs=X/cw+.5*(lin%2);co=np.floor(xs).astype(int)%C;fx=(xs%1)*cw;fy=(Y/lh%1)*lh
j=6+5*(ru(60,0)-.35);d=np.minimum(np.minimum(fx,cw-fx),np.minimum(fy,lh-fy))-j;bl=np.clip(d/2.5,0,1)
T=R.rand(L,C)[lin,co];T2=R.rand(L,C)[lin,co];sul=(.5+.5*np.cos(fy/lh*2*np.pi*6))**3                # sulcos deitados do bloco
base=np.stack([190+38*T-14*T2,98+30*T-20*T2,62+18*T-14*T2],-1)*(1-.20*sul[...,None])*(.80+.4*fb[...,None])
base*=np.where(T2>.9,.72,1)[...,None]
arg=np.stack([158*np.ones_like(X),150*np.ones_like(X),138*np.ones_like(X)],-1)*(.72+.55*fb[...,None])
suj=np.clip((ru(6,0)*.6+ru(30,0)*.4-.62)*5,0,1)[...,None]                  # massa que escorreu por cima do tijolo
im=base*bl[...,None]+arg*(1-bl[...,None]);im=im*(1-suj*.75)+arg*suj*.75;im+=R.randn(N,N,1)*5
Image.fromarray(im.clip(0,255).astype(np.uint8)).save('ph/tex/tijolo_baiano-d.jpg',quality=93)
h=gf(bl*(1-suj[...,0])*1.0-sul*bl*(1-suj[...,0])*.35+fb*.8+(1-bl)*ru(200,0)*.5,1.,mode='wrap');gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0)
n=np.dstack([-gx*3.2,gy*3.2,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save('ph/tex/tijolo_baiano-n.jpg',quality=93)
# ---- placas
F=lambda t,k='DejaVuSans-Bold':ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/{k}.ttf',t);A=Image.new('RGB',(N,N),(200,200,195));D=ImageDraw.Draw(A)
def texto(cx,cy,s,t,cor,borda=None,b=0,k='DejaVuSans-Bold'):D.text((cx,cy),s,font=F(t,k),fill=cor,anchor='mm',stroke_width=b,stroke_fill=borda)
for y in range(384):k=y/384;D.line((0,y,1024,y),fill=(int(40+215*k),int(120+70*k),int(200-90*k)))                    # mural 1: ceu, morros, casinhas e pipas
D.ellipse((640,120,820,300),fill=(255,226,120))
D.polygon([(0,384),(0,250),(120,170),(230,240),(330,120),(390,105),(450,200),(600,290),(760,240),(860,170),(930,165),(1024,260),(1024,384)],fill=(24,92,84))
rr=np.random.RandomState(2);PAL=[(232,84,60),(246,190,56),(70,170,190),(240,240,230),(150,90,170),(238,130,150),(110,180,90)]
for k in range(110):
    x=rr.randint(-10,1010);y=384-rr.randint(10,110);w=rr.randint(28,56);hh=rr.randint(24,50);c=PAL[rr.randint(7)];D.rectangle((x,y-hh,x+w,y),fill=c,outline=(30,30,40),width=2);D.rectangle((x+8,y-hh+8,x+18,y-hh+20),fill=(30,34,50))
for x,y,c,s in((140,70,PAL[0],34),(560,60,PAL[1],40),(900,70,PAL[4],36),(420,50,PAL[6],22)):D.polygon([(x,y-s),(x+s*.75,y),(x,y+s),(x-s*.75,y)],fill=c,outline=(20,20,30));D.line([(x,y+s),(x-14,y+s+30),(x+10,y+s+60),(x-8,y+s+95)],fill=(250,250,250),width=3)
texto(330,215,'PAZ NO MORRO',72,(255,255,255),(20,24,40),9)
D.rectangle((0,384,511,703),fill=(236,120,52))                                                                       # mural 2: geometrico, como as casas pintadas
for k in range(70):
    x=rr.randint(-40,500);y=rr.randint(384,700);s=rr.randint(40,130);c=PAL[rr.randint(7)];q=rr.randint(3);p=[[(x,y),(x+s,y),(x,y+s)],[(x+s,y),(x+s,y+s),(x,y+s)],[(x,y),(x+s*.5,y+s),(x+s,y)]][q];D.polygon([(a,min(max(b,384),703)) for a,b in p],fill=c)
texto(256,545,'CRIA',150,(255,255,255),(24,24,34),12)
def placa(x,y,w,hh,fundo,s,t,cor,sub=None,k='DejaVuSans-Bold'):
    D.rectangle((x,y,x+w-1,y+hh-1),fill=fundo);D.rectangle((x+5,y+5,x+w-6,y+hh-6),outline=cor,width=3);texto(x+w/2,y+hh/2-(12 if sub else 0),s,t,cor,k=k)
    if sub:texto(x+w/2,y+hh-26,sub,20,cor)
placa(512,384,512,128,(196,30,28),'BAR DO TONHO',54,(255,226,90),'cerveja gelada  •  sinuca  •  PF');placa(512,512,512,96,(250,204,40),'MOTOTÁXI',60,(20,20,24));placa(512,608,256,160,(84,28,110),'AÇAÍ',76,(250,240,250),'na tigela')
placa(768,608,256,96,(245,245,240),'VENDE-SE GELO',25,(30,70,170));placa(768,704,256,64,(20,70,150),'BECO DA PAZ',28,(255,255,255));placa(0,704,384,96,(20,120,90),'LAN HOUSE',50,(255,255,255));placa(384,768,384,96,(235,90,140),'SALÃO DA NEIDE',38,(255,255,255));placa(768,768,256,96,(250,250,245),'ESCADÃO 12',30,(30,30,30))
placa(0,800,384,96,(240,235,215),'MERCADINHO DO BETO',27,(170,30,30),'frios  •  bebidas');placa(384,864,640,72,(30,30,34),'OFICINA DE MOTO DO JUCA',38,(250,204,40))
    

placa(0,896,256,128,(250,220,60),'BAILE',52,(180,20,90),'sábado na quadra');placa(256,896,128,128,(255,255,255),'ALUGA',28,(20,20,20),'(21)')
g=np.asarray(A).astype(float);z=np.clip(fb*1.3+.28,0,1)[...,None];risc=(np.clip((ru(90,0)-.80)*8,0,1)*np.clip((ru(7,0)-.45)*4,0,1))[...,None];g=g*z*(1-risc*.7)+np.array([140,130,118])*risc*.7
Image.fromarray(g.clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)).save('ph/tex/placas-d.jpg',quality=92);Image.new('RGB',(512,512),(128,128,255)).save('ph/tex/placas-n.jpg')
