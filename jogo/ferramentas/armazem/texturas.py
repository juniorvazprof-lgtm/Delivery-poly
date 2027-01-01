# texturas proprias do Armazem 07: conteineres, chapa do galpao, pisos, faixas e letreiro. Grava tx/<nome>-d.png e -n.png (azul do -n dos pisos = aspereza)
import numpy as np,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter as gf,map_coordinates
rs=np.random.RandomState(7);os.makedirs('tx',exist_ok=True)
F='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'
def ruido(h,w,c,oit=5,sem=None):                                               # fractal que emenda nas bordas
    r=np.random.RandomState(sem) if sem is not None else rs;a=np.zeros((h,w));p=1.
    for o in range(oit):
        n=c*2**o
        if n>min(h,w):break
        a+=p*map_coordinates(r.rand(n,n),np.meshgrid(np.arange(h)*n/h,np.arange(w)*n/w,indexing='ij'),order=3,mode='grid-wrap');p*=.62                # emenda nas bordas
    a-=a.min();return a/a.max()
def normal(alt,f):gx=(np.roll(alt,-1,1)-np.roll(alt,1,1))*f;gy=(np.roll(alt,-1,0)-np.roll(alt,1,0))*f;n=np.dstack([-gx,gy,np.ones_like(alt)]);return n/np.linalg.norm(n,axis=2,keepdims=True)*.5+.5
salva=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)).save(f'tx/{n}.png')
mix=lambda a,b,k:a*(1-k[...,None])+np.array(b)*k[...,None] if np.ndim(b)==1 else a*(1-k[...,None])+b*k[...,None]
passo=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# ---- conteiner: metade de baixo = lateral de 6 m (repete em u); de cima = portas (0-.42), fundo (.42-.84) e cor lisa (.86-1)
N=1024;H=N//2;x=np.arange(N)/N;per=22;t=(x*per)%1;perfil=np.clip(np.minimum(passo(.05,.2,t),1-passo(.55,.7,t)),0,1);alt=np.zeros((N,N));alt[H:]=perfil
alt[H:H+14]=1.2;alt[N-20:]=1.2
pw=int(.42*N);tp=((np.arange(pw)/pw)*9)%1;alt[:H,pw:2*pw]=np.minimum(passo(.05,.2,tp),1-passo(.55,.7,tp))
d=np.full((H,pw),.6)                                                           # porta: dois panos, tres almofadas, quatro varoes
for a,b in((.03,.49),(.51,.97)):
    for y0,y1 in((.05,.33),(.37,.63),(.67,.95)):d[int(y0*H):int(y1*H),int((a+.03)*pw):int((b-.03)*pw)]=.25
d[:,int(.495*pw):int(.505*pw)]=0;d=gf(d,1.2);alt[:H,:pw]=d;alt[:H,2*pw:]=.5
def varoes(im,cor):
    for c in(.13,.37,.63,.87):
        X=int(c*pw);r=np.arange(-7,8);im[10:H-10,X-7:X+8]=np.array(cor)*(1-.55*np.abs(r/7.)**2)[None,:,None]*(.85+.15*rs.rand(H-20,1,1))
        for y in(.08,.36,.64,.92):Y=int(y*H);im[Y-7:Y+7,X-13:X+14]=np.array(cor)*.72
        im[int(.58*H):int(.60*H),X-4:X+int(.11*pw)]=np.array(cor)*.95
n=normal(gf(alt,.8),2.6);n2=ruido(N,N,24,4,3);n=np.clip(n+(normal(n2,1.2)-.5)*.6,0,1);n[...,2]=.62+.25*ruido(N,N,8,5,5);salva(n,'cont-n')
COR={'verm':(.33,.06,.048),'azul':(.055,.14,.30),'verde':(.07,.20,.115),'laranja':(.55,.155,.025),'petro':(.035,.21,.22)};COD={'verm':('PTOU','590481 2'),'azul':('CRGU','428376 0'),'verde':('MARU','781654 7'),'laranja':('SALU','315892 2'),'petro':('NVTU','264310 5')}
f1,f2=ImageFont.truetype(F,40),ImageFont.truetype(F,19)
for i,(k,c) in enumerate(COR.items()):
    rz=lambda *a:ruido(N,N,*a);a=np.ones((N,N,3))*c;a*=(.80+.4*rz(5,6,10+i))[...,None];a=mix(a,np.array(c)*.55+.28,passo(.62,.85,rz(3,6,20+i))*.28)   # tinta desbotada pelo sol
    a*=(.72+.28*np.clip(gf(alt,2),0,1))[...,None];
    if True:varoes(a,(.50,.49,.46))
    L=Image.new('L',(N,N),0);q=ImageDraw.Draw(L);A_,B_=COD[k];ox=int(.52*pw);q.text((ox,int(.10*H)),A_,255,f2);q.text((ox,int(.14*H)),B_,255,f2)
    for j,s in enumerate(('PESO MAX  30.480 KG','TARA       2.230 KG','CARGA    28.250 KG','CUBAGEM  33,2 M3')):q.text((ox,int((.21+.035*j)*H)),s,210,ImageFont.truetype(F,11))
    q.text((int(.70*N),H+34),A_+' '+B_,255,f1);q.text((int(.47*N),int(.08*H)),A_+' '+B_,255,f2);m=np.asarray(L)/255.*passo(.25,.45,rz(30,4,40+i));a=mix(a,(.78,.77,.72),m*.85)
    br=rz(6,7,50+i);borda=np.zeros((N,N));borda[H:H+26]=.16;borda[N-60:]=.22;borda[:30]=.15;borda[H-50:H]=.2;borda=gf(borda,9);fe=passo(.80,.85,br+borda);pon=passo(.80,.83,rz(60,4,60+i)+borda*.4)
    esc=np.zeros((N,N));s=np.clip(fe+pon,0,1)
    for g in range(1,90,3):esc=np.maximum(esc,np.roll(s,g,0)*(1-g/90)*.55)                     # escorrido de ferrugem
    a=mix(a,np.array([.13,.06,.03])*1.,esc*passo(.35,.7,rz(40,3,70+i))*.75);fr=np.array([.105,.042,.02])*(.5+1.1*rz(70,4,80+i))[...,None];a=mix(a,fr,np.clip(fe+pon,0,1))
    a*=(1-.35*passo(.5,1,np.r_[np.linspace(0,1,H),np.linspace(0,1,H)])[:,None]*rz(9,4,90+i))[...,None];salva(np.clip(a,0,1)**(1/2.2),f'cont_{k}-d')
# ---- chapa trapezoidal do galpao: 4 m, nervuras verticais, emenda e sujeira escorrida
t=(x*16)%1;per=np.minimum(passo(.0,.12,t),1-passo(.38,.5,t));al=np.tile(per,(N,1));al[500:506]-=.5;n=normal(gf(al,1),2.2);n[...,2]=1;salva(n,'chapa-n')
a=np.ones((N,N,3))*(.50,.505,.49);a*=(.86+.2*ruido(N,N,4,6,1))[...,None]*(.84+.16*al)[...,None];es=gf(np.random.RandomState(4).rand(1,N),(0,2),mode='wrap');es=(es-es.min())/np.ptp(es);es=es*(.5+.5*ruido(N,N,3,4,2));a*=(1-.42*passo(.35,.8,es))[...,None];a[498:508]*=.66
for px in range(8,N,64):
    for py in(150,495,850):a[py-3:py+3,(px+16)%N-3:(px+16)%N+3]*=.5
fe=passo(.86,.93,ruido(N,N,14,6,6)+gf((np.abs(np.arange(N)-503)<10)[:,None]*np.ones(N)*.5,6));a=mix(a,(.16,.085,.05),fe*.7);salva(a**(1/2.2),'chapa-d')
# ---- concreto: do piso gasto da Poly Haven, mais escuro, com trincas, juntas e manchas de pneu. Azul do relevo = aspereza
def trincas(k,sem,esp=1.):
    r=np.random.RandomState(sem);L=Image.new('L',(N*3,N*3),0);q=ImageDraw.Draw(L)
    for _ in range(k):
        px,py=r.rand(2)*N;an=r.rand()*6.28;pt=[(px,py)]
        for _ in range(r.randint(18,60)):an+=r.normal()*.38;px+=np.cos(an)*13;py+=np.sin(an)*13;pt.append((px,py))
        for dx in(0,N,2*N):
            for dy in(0,N,2*N):q.line([(u+dx,v+dy) for u,v in pt],fill=255,width=int(2*esp))
    return gf(np.asarray(L.crop((N,N,2*N,2*N)))/255.,.7)
for nome,base,esc,junta,sem in(('piso07','concrete_floor_worn_001',.62,0,1),('patio07','concrete_pavement' if False else 'concrete_floor_worn_001',.66,1,2)):
    b=np.asarray(Image.open(f'ph/tex/{base}-d.jpg').convert('RGB').resize((N,N),3))/255.;b=b**2.2;g=b.mean(2,keepdims=True);b=(g*.75+b*.25);b=b/b.mean()*(.17 if junta else .155)
    a=b*np.array([1.03,1.,.94]);ma=ruido(N,N,3,6,sem);a*=(.62+.72*ma)[...,None];al=ruido(N,N,90,3,sem+5)*.25+ma*.3;tr=trincas(7 if junta else 5,sem+8);a=mix(a,(.025,.023,.02),np.clip(tr*1.5,0,1)*.85);al-=tr*.9
    oleo=passo(.72,.86,ruido(N,N,5,5,sem+20));a*=(1-.5*oleo)[...,None]
    if junta:
        for p in(0,N//2):
            for s in range(-4,5):w=1-abs(s)/5;a[(p+s)%N]*=1-.75*w;a[:,(p+s)%N]*=1-.75*w;al[(p+s)%N]-=w*.8;al[:,(p+s)%N]-=w*.8
    n=normal(al,3.0);n[...,2]=np.clip(.50+.30*ma-.2*oleo+.2*tr,.2,1);salva(n,nome+'-n');salva(np.clip(a,0,1)**(1/2.2),nome+'-d')
# ---- tinta amarela gasta (esquerda) e zebrado (direita)
M=512;con=np.ones((M,M,3))*(.14,.135,.125)*(.7+.6*ruido(M,M,6,5,31))[...,None];am=np.array([.74,.42,.025]);a=np.ones((M,M,3))*am*(.75+.35*ruido(M,M,5,5,32))[...,None];yy,xx=np.mgrid[:M,:M]/M;ze=((xx*4+yy*4)%1)<.5;pr=passo(.68,.76,ruido(M,M,14,6,33))
z=a.copy();z[ze]=(.018,.018,.018);salva(mix(a,con,pr*.92)**(1/2.2),'amarelo-d');salva(mix(z,(.16,.10,.06),passo(.74,.8,ruido(M,M,10,6,34))*.9)**(1/2.2),'zebra-d');nn=normal(ruido(M,M,40,3,35)-pr*.4,1.6);nn[...,2]=1;salva(nn,'amarelo-n')
# ---- letreiro pintado sobre a chapa: em cima ARMAZEM 07 (14 x 3,5 m), embaixo 07 (5,25 x 3,5 m)
ch=np.asarray(Image.open('tx/chapa-d.png'))/255.;k=int(N*14/4/2);tira=np.tile(ch,(1,4,1))[:int(3.5/4*N)];tira=np.asarray(Image.fromarray((tira[:,:int(14/4*N)]*255).astype(np.uint8)).resize((1024,256),3))/255.;im=np.concatenate([tira,tira])**2.2
L=Image.new('L',(1024,512),0);q=ImageDraw.Draw(L)
def letra(txt,cx,cy,h,esp):
    f=ImageFont.truetype(F,400);b=f.getbbox(txt);i=Image.new('L',(b[2]-b[0],b[3]-b[1]),0);ImageDraw.Draw(i).text((-b[0],-b[1]),txt,255,f);w=int(i.width*h/i.height*esp);i=i.resize((w,h),3);L.paste(i,(cx-w//2,cy-h//2))
letra('ARMAZÉM 07',512,128,190,.66);letra('07',192,384,212,.72);m=np.asarray(L)/255.;m*=1-.8*passo(.66,.76,ruido(512,1024,14,6,41));im=mix(im,np.array([.018,.085,.10])*1.,m*.94);salva(im**(1/2.2),'letreiro-d')
cn=np.asarray(Image.open('tx/chapa-n.png'));tn=np.tile(cn,(1,4,1))[:int(3.5/4*N),:int(14/4*N)];tn=np.asarray(Image.fromarray(tn).resize((1024,256),3));Image.fromarray(np.concatenate([tn,tn])).save('tx/letreiro-n.png')
# ---- telha translucida com as travessas
a=np.ones((256,64,3))*(1.,.93,.80)*(.72+.35*ruido(256,64,4,4,51))[...,None]
for y in range(0,256,32):a[y:y+3]*=.25
a[:,:2]*=.3;a[:,-2:]*=.3;a*=(1-.5*passo(.5,.9,ruido(256,64,3,4,52)))[...,None];salva(np.clip(a,0,1)**(1/2.2),'translucida-d')
# ---- madeira de pinho dos caixotes: veio das tabuas velhas da Poly Haven, sem o alaranjado
b=(np.asarray(Image.open('ph/tex/old_wooden_floor_02-d.jpg').convert('RGB').resize((N,N),3))/255.)**2.2;g=b.mean(2,keepdims=True);g=g/g.mean();a=np.clip(g,0,2.2)**.75*np.array([.40,.275,.145])*(.8+.4*ruido(N,N,4,4,61))[...,None];salva(np.clip(a,0,1)**(1/2.2),'pinho-d');Image.open('ph/tex/old_wooden_floor_02-n.jpg').convert('RGB').save('tx/pinho-n.png')
