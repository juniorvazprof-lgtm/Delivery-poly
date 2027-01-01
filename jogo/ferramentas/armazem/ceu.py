# ceu do fim da tarde com o porto em volta: 360 graus, de -8 a 62 de altura. Grava out/panorama.png
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import map_coordinates,gaussian_filter as gf
W,H=4096,800;E0,E1=-8.,62.;rs=np.random.RandomState(5)
def fbm(n=1024,c=6,s=1,o=7):
    r=np.random.RandomState(s);a=np.zeros((n,n));p=1
    for k in range(o):
        m=c*2**k
        if m>n//2:break
        u=np.arange(n)*m/n;a+=p*map_coordinates(r.rand(m,m),np.meshgrid(u,u,indexing='ij'),order=3,mode='grid-wrap');p*=.52
    a-=a.min();return a/a.max()
el=np.radians(E1-(np.arange(H)+.5)/H*(E1-E0))[:,None]*np.ones(W);az=np.radians((np.arange(W)+.5)/W*360)*np.ones((H,1));ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
SA,SE=np.radians(296),np.radians(24);cs=np.sin(el)*np.sin(SE)+np.cos(el)*np.cos(SE)*np.cos(az-SA);e=np.clip(el,0,None);mix=lambda a,b,k:a*(1-k[...,None])+np.asarray(b)*k[...,None]
c=mix(np.ones((H,W,3))*[.93,.66,.42],[.34,.43,.58],ss(0,.85,e)**.8);perto=np.clip(cs,0,1);c=mix(c,[1.,.72,.38],perto**5*.75*(1-ss(.5,1.1,e)))
# nuvens num plano alto: perto do horizonte elas se achatam
f1,f2=fbm(s=3),fbm(c=9,s=8);r=1/np.tan(np.clip(el,.035,None)+.06);X,Y=np.sin(az)*r,np.cos(az)*r;am=lambda f,k,d=0:map_coordinates(f,[(Y*k+d)%1*1024,(X*k+d)%1*1024],order=1,mode='grid-wrap')
n=am(f1,.085)*.7+am(f2,.21,.3)*.3;d=ss(.47,.66,n)*ss(-.0,.10,el);luz=am(f1,.085)-am(f1,.085,.012);luz=ss(-.06,.06,-luz);cor=mix(np.ones((H,W,3))*[.50,.42,.43],[1.,.70,.42],np.clip(luz*.55+perto**4*.6,0,1));c=mix(c,cor,d*.86)
c+=(np.clip(cs,0,1)**180)[...,None]*np.array([.7,.6,.45])+(np.clip(cs,0,1)**24)[...,None]*np.array([.16,.10,.05])
haze=np.array([.90,.66,.47]);hz=lambda cor,k:tuple(int(255*v) for v in np.clip(np.array(cor)*(1-k)+haze*k,0,1))
# faixa do horizonte, desenhada 3x maior
S=3;h1=14.;BH=int((h1-E0)*H/(E1-E0));y0=H-BH;im=Image.new('RGBA',(W*S,BH*S),(0,0,0,0));D=ImageDraw.Draw(im);px=W*S/360.;py=BH*S/(h1-E0);xy=lambda a,b:(a%360*px,(h1-b)*py)
def morro(alt,c_,s,esc,base=.3):
    r=np.random.RandomState(s);x=np.arange(W*S);a=np.zeros(len(x))
    for k in range(1,26):a+=r.normal()*np.cos(k*2*np.pi*x/len(x)+r.rand()*6.28)/k**1.05
    a=(a-a.min())/np.ptp(a);a=base+alt*a**1.5;D.polygon([(0,BH*S)]+[(i,(h1-a[i])*py) for i in range(0,len(x),3)]+[(len(x),BH*S)],fill=hz(c_,esc)+(255,))
morro(7.5,(.20,.25,.33),2,.62);morro(4.2,(.16,.21,.26),9,.44)
def predio(a,w,h,k):
    x0,y=xy(a,h);x1,yb=x0+w*px,(h1+.3)*py;D.rectangle((x0,y,x1,yb),fill=hz((.30,.29,.31),k)+(255,))
    for yy in np.arange(y+4,yb-4,7):
        for xx in np.arange(x0+3,x1-4,6):
            if rs.rand()<.16:D.rectangle((xx,yy,xx+2,yy+2),fill=(255,214,140,200))
for a in np.arange(0,360,.55):
    if rs.rand()<.55:predio(a,rs.uniform(.35,.9),rs.uniform(.5,1.7)*(1.6 if 120<a<250 else 1)+.2,rs.uniform(.35,.6))
CC=[(.52,.16,.12),(.16,.30,.48),(.18,.36,.26),(.66,.34,.12),(.45,.45,.43)]
def conteineres(a,b,n,k,w=.62,h=.27):
    for x in np.arange(a,b,w*1.05):
        for y in range(int(n*(.5+.6*rs.rand()))):x0,yy=xy(x,(y+1)*h);D.rectangle((x0,yy,x0+w*px,yy+h*py-1),fill=hz(CC[rs.randint(5)],k)+(255,))
for a,b in((318,350),(4,40),(60,118),(150,210),(232,300)):conteineres(a,b,4,.42)
def grua(a,h,k=.22,lado=1):                                                       # portico de cais
    cor=hz((.10,.24,.42),k)+(255,);L=lambda p,q,w:D.line([xy(a+p[0]*h*.01*lado,p[1]*h*.01),xy(a+q[0]*h*.01*lado,q[1]*h*.01)],fill=cor,width=max(2,int(w*h/7)))
    for x in(-16,16):L((x,-2),(x*.8,62),5)
    L((-16,34),(16,34),5);L((-14,62),(14,62),6);L((-34,64),(70,64),6);L((-34,68),(70,68),2);L((0,62),(6,98),5);L((14,62),(6,98),3);L((6,98),(66,67),2);L((6,98),(38,67),2);L((6,98),(-32,67),2);L((-16,2),(13,34),2);L((13,34),(-13,62),2);L((26,64),(26,44),2);L((-30,64),(-30,72),9)
    for x in range(-34,70,6):L((x,64),(x+3,68),1);L((x+3,68),(x+6,64),1)
for a,h,l in((12,9.5,1),(21,8.6,1),(305,7.,-1),(313,6.6,-1),(64,6.,1),(98,7.5,-1),(162,7.,1),(176,8.,-1),(205,6.5,1),(252,6.,1)):grua(a,h,.20 if h>8 else .34,l)
def navio(a,b,h):
    k=.18;q=[xy(a,-.15),xy(a-1.,h*.42),xy(b+.6,h*.42),xy(b,-.15)];D.polygon(q,fill=hz((.13,.10,.13),k)+(255,));D.polygon([xy(a,-.15),xy(a-.15,.06),xy(b+.1,.06),xy(b,-.15)],fill=hz((.40,.10,.08),k)+(255,))
    for x in np.arange(a+.6,b-4.2,.66):
        for y in range(rs.randint(3,7)):x0,yy=xy(x,h*.42+(y+1)*.26);D.rectangle((x0,yy,x0+.63*px,yy+.26*py-1),fill=hz(CC[rs.randint(5)],k+.05)+(255,))
    x0,y=xy(b-3.4,h*1.25);x1,yb=xy(b-1.2,h*.42);D.rectangle((x0,y,x1,yb),fill=hz((.80,.78,.72),.15)+(255,))
    for yy in np.arange(y+5,yb-4,9):D.line((x0+3,yy,x1-3,yy),fill=hz((.2,.2,.22),.2)+(255,),width=3)
    x0,y=xy(b-2.9,h*1.6);x1,yb=xy(b-2.1,h*1.25);D.rectangle((x0,y,x1,yb),fill=hz((.55,.18,.10),.2)+(255,))
navio(324,348,2.5)
# agua ao norte (280 a 80 graus); nos outros lados, terra escura que os muros cobrem
ag=Image.new('RGBA',im.size,(0,0,0,0));A=ImageDraw.Draw(ag);yy=(h1+.12)*py;A.rectangle((0,yy,W*S,BH*S),fill=(150,124,104,255))
for _ in range(5200):
    b_=rs.rand()**2*7.5+.15;a=rs.rand()*360;l=.3+b_*.5;s=rs.rand();v=int(95+110*s);x0,y=xy(a,-b_);A.line((x0,y,x0+l*px,y),fill=(v,int(v*.82),int(v*.68),110),width=max(1,int(b_*1.1)))
im=Image.alpha_composite(im,ag).resize((W,BH),3);b=np.asarray(im)/255.;al=b[...,3:];c=np.clip(c,0,1);c[y0:]=c[y0:]*(1-al)+b[...,:3]*al
nev=np.exp(-np.abs(np.degrees(el))/1.6)*.34;c=mix(c,haze,nev);c+=(rs.rand(H,W,1)-.5)/255*1.6
Image.fromarray((np.clip(c,0,1)*255).round().astype(np.uint8)).save('out/panorama.png')
