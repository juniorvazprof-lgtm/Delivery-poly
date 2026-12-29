# desgaste da favela: tijolo velho, cimento de beco, camadas de limo/descascado/mancha e detritos do chao. Tudo repete sem emenda.
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter as gf,zoom,map_coordinates as mc
from scipy.spatial import cKDTree
R=np.random.RandomState(11);N=1024;Y,X=np.mgrid[0:N,0:N].astype(float)
def ru(n,m=None):
    m=m or n;a=R.rand(m,n);a=np.pad(a,3,mode='wrap');b=zoom(a,(N/m,N/n),order=3,grid_mode=True,mode='nearest');o,q=int(3*N/m),int(3*N/n);return b[o:o+N,q:q+N].clip(0,1)
def fr(n,k=5,p=.55,m=1):
    s=0;t=0
    for i in range(k):
        if n*2**i>512:break
        s=s+ru(n*2**i,max(2,int(n*2**i*m)))*p**i;t+=p**i
    return s/t
def nz(a,lo=2,hi=98):p,q=np.percentile(a,[lo,hi]);return ((a-p)/(q-p)).clip(0,1)
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(((x-a)/(b-a)).clip(0,1))
F=lambda n:np.asarray(Image.open(f'ph/tex/{n}-d.jpg').convert('RGB').resize((N,N),3)).astype(float)
W=lambda a,s:gf(a,s,mode='wrap')
def det(n,s=24):a=F(n).mean(2);return (a/W(a,s))                          # so o detalhe fino da foto, sem a cor
def nor(h,k):gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0);n=np.dstack([-gx*k,gy*k,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);return n
def grava(n,im,h,k):Image.fromarray(im.clip(0,255).astype(np.uint8)).save(f'ph/tex/{n}-d.jpg',quality=94);Image.fromarray(((nor(h,k)*.5+.5)*255).astype(np.uint8)).save(f'ph/tex/{n}-n.jpg',quality=94)
# ---- tijolo: cada bloco com cor, desalinho, quina quebrada e furo aparente; junta grossa, torta, com massa escorrida
C,L=8,12;cw,lh=N/C,N/L;x=X+(ru(24)-.5)*7+(ru(90)-.5)*4;y=Y+(ru(24)-.5)*7+(ru(90)-.5)*4
li0=np.floor(y/lh).astype(int);lin=li0%L;xs=x/cw+.5*(lin%2)+(R.rand(L)*.12)[lin];co=np.floor(xs).astype(int)%C
r=lambda:R.rand(L,C)[lin,co]
u=(xs%1)*cw+(r()-.5)*5;v=(y/lh%1)*lh+(r()-.5)*5+((xs%1)-.5)*(r()-.5)*7
borda=np.minimum(np.minimum(u,cw-u),np.minimum(v,lh-v));quina=np.hypot(np.minimum(u,cw-u),np.minimum(v,lh-v))
j=7+7*(fr(18,4)-.4)+(r()-.5)*4;d=borda-j-st(.62,.95,r())*np.clip(26-quina,0,26)*fr(40,3)*1.3
bl=st(0,3.,d);t1,t2,t3,t4=r(),r(),r(),r()
sul=(.5+.5*np.cos(v/lh*2*np.pi*9))**2;poro=det('red_plaster_weathered',14);gr=det('grey_plaster_03',10);risc=det('worn_plaster_wall',10)
cor=np.stack([150+34*t1-22*t2,88+26*t1-14*t2+8*t3,64+24*t1-10*t2+8*t3],-1);cor=np.where((t3>.86)[...,None],cor*np.array([.62,.60,.62]),cor);cor=np.where((t4>.88)[...,None],cor*.5+np.array([176,142,112])*.5,cor)
cor=cor*(1-.13*sul[...,None])*poro[...,None]**1.6*(.84+.32*fr(10,5))[...,None]
que=st(.80,.84,r())*st(.50,.58,fr(9,5)+.05)*bl                              # face quebrada: aparecem os furos do bloco
fur=st(.42,.60,np.abs(((u-8)/(cw-16)*4)%1-.5)*2)*st(.12,.2,v/lh)*st(.12,.2,1-v/lh);cor=cor*(1-que[...,None]*(.25+.62*(1-fur[...,None])))
po=nz(fr(5,6));cor=cor*(1-.38*po[...,None])+np.array([142,130,116])*.38*po[...,None]              # poeira velha
masa=F('white_plaster_02')*np.array([.94,.90,.84])*gr[...,None]**1.5*.98*(.8+.35*fr(30,4))[...,None]
esc=st(.60,.70,nz(fr(6,6,.6))*.75+nz(fr(40,3))*.25+.0)*.85;esc=np.maximum(esc,st(.72,.9,nz(fr(26,4,m=.25)))*st(2,16,16-np.clip(v,0,16))*.8)
f=bl*(1-esc);im=cor*f[...,None]+masa*(1-f[...,None]);im*=(1-.30*np.exp(-np.clip(d,0,30)/3)*(d>0)*(1-esc))[...,None]
fu=st(.55,.95,nz(fr(4,6,.6,m=.6)));im*=(1-.24*fu*risc)[...,None];sal=st(.72,.95,nz(fr(7,6,.65)))*f;im=im*(1-sal[...,None]*.35)+np.array([196,190,180])*sal[...,None]*.35
h=W(bl*2.2*(1-esc)-sul*bl*.35*(1-esc)-que*(1.6-fur)+esc*1.7+(gr-1)*5+(poro-1)*3+fr(60,3)*1.2,.8);grava('tijolo_velho',im,h,1.5)
# ---- cimento do beco: remendos, trincas, pedrisco aparecendo e marcas de escorrido
def trinca(n,esp):
    p=R.rand(n,2)*N;q=np.concatenate([p+[a*N,b*N] for a in(-1,0,1) for b in(-1,0,1)]);qx=X+(fr(12,5)-.5)*90;qy=Y+(fr(12,5)-.5)*90;d,_=cKDTree(q).query(np.c_[qx.ravel(),qy.ravel()],k=2);return np.exp(-((d[:,1]-d[:,0]).reshape(N,N)/esp)**2)
tr=np.maximum(trinca(5,2.6)*st(.35,.6,fr(4,3)),trinca(22,1.8)*st(.62,.78,nz(fr(4,3))));asf=det('worn_asphalt',10);cp=det('concrete_floor_worn_001',30)
gast=st(.52,.62,nz(fr(6,6,.62)));rem=st(.0,1.,(np.minimum(np.abs(((X+fr(20,3)*20)/N-.3)*N)-0,1e9)<0)*1.)
bs=np.array([128,123,114])*(.78+.44*fr(5,6,.62))[...,None]*(gr**1.5*cp)[...,None];ag=np.array([112,104,94])*(asf**1.7)[...,None]*(.85+.3*fr(30,3))[...,None]
im=bs*(1-gast[...,None]*.85)+ag*gast[...,None]*.85;mn=st(.55,.95,nz(fr(3,7,.6)));im*=(1-.38*mn)[...,None];im*=(1-.72*tr)[...,None]
h=W((gr-1)*6-gast*1.6+(asf-1)*7*gast-tr*3.5+fr(40,3)*1.5,.7);grava('cimento_velho',im,h,1.6)
# ---- camadas: R limo que escorre, G casca de tinta (altura), B mancha e granulado
mo=F('worn_mossy_plasterwall').mean(2);mo=nz(-mo/W(mo,90));esr=nz(.55*fr(40,4,.6,m=.07)+.45*fr(9,6,.6,m=.3));lim=(esr*.62+mo*.38)
ca=nz(fr(5,8,.62)*.8+.2*nz(-W(F('damaged_plaster')[...,2],2)));gn=nz(.55*fr(4,7,.66)+.25*(gr-1)*2+.2*nz(asf))
Image.fromarray((np.dstack([lim,ca,gn])*255).clip(0,255).astype(np.uint8)).save('out/desgaste.png')
# ---- detritos: terra solta, pedrisco, caco de tijolo, folha, bituca, tampinha e papel (com sombra curta)
S=2048;rr=np.random.RandomState(4);A=Image.new('RGBA',(S,S),(70,62,52,0));sb=Image.new('L',(S,S),0);D=ImageDraw.Draw(A);E=ImageDraw.Draw(sb)
def poli(p,c):
    for a in(-S,0,S):
        for b in(-S,0,S):
            q=[(x+a,y+b) for x,y in p]
            if max(x for x,_ in q)<0 or min(x for x,_ in q)>S or max(y for _,y in q)<0 or min(y for _,y in q)>S:continue
            E.polygon([(x+5,y+6) for x,y in q],fill=150);D.polygon(q,fill=c)
def pedra(x,y,s,c,k=7):a=np.sort(rr.rand(k)*6.28);poli([(x+np.cos(t)*s*rr.uniform(.6,1),y+np.sin(t)*s*rr.uniform(.5,.9)) for t in a],c)
def var(c,q=22):o=rr.randint(-q,q);return tuple(int(np.clip(v+o,0,255)) for v in c)+(255,)
g=rr.rand(26,2)*S
def onde(e=170):c=g[rr.randint(len(g))];return (c+rr.randn(2)*e)%S if rr.rand()<.72 else rr.rand(2)*S
for _ in range(2600):x,y=onde(200);pedra(x,y,rr.uniform(2,6),var((122,112,98)),5)
for _ in range(330):x,y=onde();pedra(x,y,rr.uniform(6,15),var((132,124,112)))
for _ in range(120):x,y=onde(120);pedra(x,y,rr.uniform(9,26),var((150,92,66)),6)
for _ in range(210):
    x,y=onde();t=rr.rand()*6.28;s=rr.uniform(16,34);c=var([(126,92,48),(104,78,44),(148,120,60),(88,92,46)][rr.randint(4)]);w=rr.uniform(.25,.42);poli([(x+np.cos(t)*a*s-np.sin(t)*b*s*w,y+np.sin(t)*a*s+np.cos(t)*b*s*w) for a,b in((-1,0),(-.4,.8),(.3,.8),(1,0),(.3,-.8),(-.4,-.8))],c)
def ret(x,y,t,l,w,c):poli([(x+np.cos(t)*a*l-np.sin(t)*b*w,y+np.sin(t)*a*l+np.cos(t)*b*w) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],c)
for _ in range(46):x,y=onde();t=rr.rand()*6.28;ret(x,y,t,14,3.6,var((214,206,190)));ret(x+np.cos(t)*18,y+np.sin(t)*18,t,6,3.6,var((190,130,70)))
for _ in range(16):x,y=onde();pedra(x,y,12,var([(128,48,40),(160,136,66),(62,84,116)][rr.randint(3)]),14)
for _ in range(13):x,y=onde();t=rr.rand()*6.28;s=rr.uniform(26,50);poli([(x+np.cos(t+a)*s*rr.uniform(.6,1),y+np.sin(t+a)*s*rr.uniform(.6,1)) for a in(0,1.2,1.7,3.1,4.4,5.1)],var([(172,166,152),(150,132,100),(128,66,56),(104,114,124)][rr.randint(4)],14))
a=np.asarray(A.resize((N,N),Image.LANCZOS)).astype(float);s=np.asarray(sb.filter(ImageFilter.GaussianBlur(5)).resize((N,N))).astype(float)/255
tx=(gr*asf)[...,None]**1.3;al=a[...,3:]/255;ter=st(.50,.80,nz(fr(6,7,.66)))[...,None]*.75;cb=np.array([98,84,66])*tx*(.75+.5*fr(20,4))[...,None];o=1-(1-al)*(1-ter)*(1-s[...,None]*.6)
cc=(a[...,:3]*tx*al+(1-al)*(cb*(1-s[...,None]*.6)*np.maximum(ter,.01)+30*s[...,None]*.6*(1-ter))/np.maximum(ter+s[...,None]*.6*(1-ter),.01))
Image.fromarray(np.dstack([cc.clip(0,255),o[...,0]*255]).astype(np.uint8)).save('out/detrito.png')
