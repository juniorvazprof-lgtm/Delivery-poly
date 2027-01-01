# Pele de cada um: tom, cabelo raspado ou descolorido, barba e tatuagens genéricas (nada de facção), e as camuflagens.
# sem nomes, faz as camuflagens, o lenço e os tênis; com nomes, a pele de cada um
# uso: python pele.py <pasta ara3d-data/package/assets> <pasta dos corpos> [nomes]
import sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from gente import GENTE
A,C=sys.argv[1:3];N=2048;F='/usr/share/fonts/truetype/dejavu/DejaVuSerif%s.ttf'
ab=lambda n:np.asarray(Image.open(f'{A}/textures/{n}.jpg').convert('RGB')).astype(np.float32)/255
su=lambda a,r:np.asarray(Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def posmapa(d,n=512):
    M=np.zeros((n,n,3),np.float32);K=np.zeros((n,n),bool);v=d['v'];uv=d['uv']*[n,-n]+[0,n]
    for q,t in zip(d['f'],d['fu']):
        for i in((0,1,2),(0,2,3))[:2 if q[3]>=0 else 1]:
            a,b,c=uv[t[list(i)]];x=v[q[list(i)]];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int).clip(0);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1;X,Y=np.meshgrid(np.arange(x0,min(x1,n)),np.arange(y0,min(y1,n)));D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(D)<1e-9 or not X.size:continue
            l=((b[1]-c[1])*(X+.5-c[0])+(c[0]-b[0])*(Y+.5-c[1]))/D;m=((c[1]-a[1])*(X+.5-c[0])+(a[0]-c[0])*(Y+.5-c[1]))/D;o=1-l-m;k=(l>-.3)&(m>-.3)&(o>-.3);M[Y[k],X[k]]=l[k][:,None]*x[0]+m[k][:,None]*x[1]+o[k][:,None]*x[2];K[Y[k],X[k]]=1
    for _ in range(3):
        for ax,s in((0,1),(0,-1),(1,1),(1,-1)):r=np.roll(K,s,ax);z=r&~K;M[z]=np.roll(M,s,ax)[z];K|=z
    return np.stack([np.asarray(Image.fromarray(M[...,i]).resize((N,N),Image.BILINEAR)) for i in range(3)],2),np.asarray(Image.fromarray(K).resize((N,N),0))
# desenhos em branco sobre preto, 512 px
def tela():i=Image.new('L',(512,512));return i,ImageDraw.Draw(i)
def texto(t,it='-Italic',tam=210):
    i,d=tela();f=ImageFont.truetype(F%it,tam);d.text((256,250),t,font=f,anchor='mm',fill=255);w=d.textlength(t,font=f);x=np.linspace(-w*.55,w*.55,60);d.line([(256+a,256+tam*.52+18*math.sin(a*.022)) for a in x],fill=255,width=7);return i
def mandala(k=12):
    i,d=tela();c=256
    for r,n,s in((60,k//2,30),(110,k,30),(165,k,42),(215,k*2,22)):
        for q in range(n):
            a=q*2*math.pi/n;x,y=c+r*math.cos(a),c+r*math.sin(a);P=[(x+(s*1.5*math.cos(t))*math.cos(a)-(s*.62*math.sin(t))*math.sin(a),y+(s*1.5*math.cos(t))*math.sin(a)+(s*.62*math.sin(t))*math.cos(a)) for t in np.linspace(0,6.283,30)];d.polygon(P,outline=255,width=5);d.line([(x-s*math.cos(a),y-s*math.sin(a)),(x+s*math.cos(a),y+s*math.sin(a))],fill=170,width=4)
    for r in(28,82,138,190,246):d.ellipse([c-r,c-r,c+r,c+r],outline=255,width=5)
    d.ellipse([c-14,c-14,c+14,c+14],fill=255);return i
def rosa():
    i,d=tela();c=(256,225)
    for s in(1,-1):
        P=[(256+s*(60+150*t),330+90*t+s*0-70*math.sin(math.pi*t)) for t in np.linspace(0,1,20)]+[(256+s*(60+150*t),330+90*t+55*math.sin(math.pi*t)) for t in np.linspace(1,0,20)];d.polygon(P,fill=120,outline=255,width=6);d.line([P[0],P[19]],fill=255,width=5)
    for r,n,o in((165,5,0),(125,5,.6),(85,4,.2),(50,3,.9)):
        for q in range(n):
            a=q*6.283/n+o;x,y=c[0]+r*.45*math.cos(a),c[1]+r*.45*math.sin(a);R=r*.62;d.ellipse([x-R,y-R,x+R,y+R],fill=40+int((165-r)*.9),outline=255,width=6)
    t=np.linspace(0,13,90);d.line([(c[0]+3.0*a*math.cos(a),c[1]+3.0*a*math.sin(a)) for a in t],fill=255,width=6);return i
def estrela():
    i,d=tela()
    for n,R,r in((4,240,38),(4,150,38)):
        o=0 if R==240 else math.pi/4
        for q in range(n):
            a=q*math.pi/2+o;p=(256+R*math.cos(a),256+R*math.sin(a))
            for s,f in((1,255),(-1,70)):d.polygon([(256,256),p,(256+r*1.4*math.cos(a+s*math.pi/4),256+r*1.4*math.sin(a+s*math.pi/4))],fill=f,outline=255,width=4)
    d.ellipse([176,176,336,336],outline=255,width=5);return i
def cruz():i,d=tela();d.rounded_rectangle([232,40,280,470],8,outline=255,fill=150,width=8);d.rounded_rectangle([120,150,392,198],8,outline=255,fill=150,width=8);[d.line([(256,174),(256+230*math.cos(a),174+230*math.sin(a))],fill=90,width=3) for a in np.arange(0,6.28,.35)];return i
def andorinha():i,d=tela();d.polygon([(40,120),(190,190),(250,170),(300,60),(330,40),(330,170),(400,190),(470,175),(420,225),(330,270),(250,320),(210,470),(190,380),(110,440),(170,320),(180,260),(110,200)],fill=230);d.line([(120,175),(260,230),(325,110)],fill=0,width=9);return i
def escamas():
    i,d=tela()
    for y in range(-1,12):
        for x in range(-1,10):X=x*56+(y%2)*28;Y=y*44;[d.arc([X-28-k,Y-28-k,X+28+k,Y+28+k],0,180,fill=255-k*18,width=4) for k in(0,-9,-16)]
    return i
def banda():
    i,d=tela()
    for o,h in((0,1),(1,-1)):
        for x in range(-1,5):X=x*128+o*64;d.polygon([(X,256-h*20),(X+64,256-h*150),(X+128,256-h*20),(X+84,256-h*36),(X+64,256-h*95),(X+44,256-h*36)],fill=255)
    d.line([(0,256),(512,256)],fill=255,width=16);return i
def notas():
    i,d=tela();r=np.random.RandomState(4)
    for k in range(9):x,y=60+(k%3)*190+r.randint(-25,25),80+(k//3)*175+r.randint(-25,25);s=r.randint(22,42);d.polygon([(x+(s if q%2==0 else s*.42)*math.sin(q*math.pi/5),y-(s if q%2==0 else s*.42)*math.cos(q*math.pi/5)) for q in range(10)],outline=255,fill=90 if k%2 else 0,width=5)
    return i
DES=dict(mae=lambda:texto('Mãe'),fe=lambda:texto('Fé',tam=270),mandala=mandala,rosa=rosa,estrela=estrela,cruz=cruz,ave=andorinha,escamas=escamas,banda=banda,estrelas=notas)
def tatua(im,P,K,J,lst):
    a=np.zeros((N,N),np.float32)
    REL={-9:J[3,1]-.10,-8:J[1,1]+.10,-7:J[3,1]-.16}
    for des,onde,ang,t,tam in lst:
        t=REL.get(t,t)                     # ang em graus em volta do membro; t posição ao longo; tam em metros
        D=np.asarray(DES[des]().filter(ImageFilter.MaxFilter(3))).astype(np.float32)/255
        if onde in('peito','costas','barriga'):s=1 if onde!='costas' else -1;u=(P[...,0]-ang)*s/tam+.5;v=.5-(P[...,1]-t)/tam;k=K&((P[...,2]-J[2,2])*s>.0)&(abs(P[...,0])<abs(J[5,0])*1.15)
        else:
            i,j={'bracoE':(5,6),'anteE':(6,7),'bracoD':(8,9),'anteD':(9,10),'pescoco':(3,4),'pernaE':(12,13),'pernaD':(15,16)}[onde];o=J[i];e=J[j]-J[i];L=np.linalg.norm(e);e=e/L;f=np.array([0,0,1.])-e*e[2];f/=np.linalg.norm(f);g=np.cross(e,f);g*=np.sign(g[1]) if 'pesc' not in onde else 1;q=P-o;y=q@e;r=q-y[...,None]*e;rr=np.linalg.norm(r,axis=2);th=np.arctan2(r@g,r@f)
            dth=np.angle(np.exp(1j*(th-math.radians(ang))));R=.042 if 'braco' in onde else .035 if 'ante' in onde else .06;u=(th/(2*np.pi)*2)%1 if des=='banda' else dth*R/tam+.5;v=(y-t*L)/tam+.5;k=K&(rr<(.11 if onde!='pescoco' else .085))&(y>-.07)&(y<L+.02)&((abs(P[...,0])>abs(J[5,0])*.97)|(onde[:4] not in('brac','ante')))
            if onde=='pescoco':v=1-v;k&=(P[...,1]<J[4,1]+.03)
        k=k&(u>=0)&(u<.998)&(v>=0)&(v<.998);a[k]=np.maximum(a[k],D[(v[k]*512).astype(int),(u[k]*512).astype(int)])
    a=su(a,.7)[...,None]*.88;return im*(1-a)+np.array([.055,.068,.082])*a*(.6+.4*im.mean(2,keepdims=True))
ref=ab('skin_young_african_male');ESC=su((np.clip((.20-ref.mean(2))/.10,0,1)*(np.add.outer(np.zeros(N),np.arange(N))>N*.60)*(np.add.outer(np.arange(N),np.zeros(N))<N*.9)),9)   # onde nasce cabelo
def faz(nome,c):
    d=np.load(f'{C}/{nome}.npz');tipo,cor=c['pele'];im=ab('skin_'+tipo);rs=np.random.RandomState(len(nome));med=np.median(im[700:1000,700:1000].reshape(-1,3),0);cab=c.get('cabelo',{});L=im.mean(2)
    k=(np.array(cor)/255)/med;im=im*k;P,K=posmapa(d);J=d['j'];olho=d['ov'].mean(0)
    c3=np.array(cor)/255;im=im*.50+.50*(im@np.array([.3,.59,.11]))[...,None]*c3/(c3@np.array([.3,.59,.11]))      # segura o tom: nada de pele acinzentada
    im=im*(1+.10*(su(rs.rand(N,N),12)*1.-.5)[...,None]*4)                                        # manchas leves
    suor=su(rs.rand(N//4,N//4).repeat(4,0).repeat(4,1),3)[...,None];im*=.94+.12*suor
    # couro cabeludo: cabelo da textura sai; entra a cor pedida com fios curtos
    fio=su(rs.rand(N,N),.8);e=ESC[...,None];pelebase=np.array(cor)/255
    if 'raspado' in cab:im=im*(1-e)+e*(np.array(cab['raspado'])/255*(.62+.75*fio[...,None])*cab.get('mistura',.75)+pelebase*(1-cab.get('mistura',.75)))
    y=P[...,1]-olho[1];z=P[...,2]-J[4,2];x=abs(P[...,0]);m=K&(P[...,1]>J[3,1])
    if 'barba' in c:                                                                            # barba rente: queixo, bigode e costeleta
        b=(y<-.045)&(y>-.135)&(z>-.012)|((y<-.045)&(y>-.058)&(x<.03)&(z>.05))|((x>.055)&(y<.0)&(y>-.135)&(z<.05)&(z>-.005));boca=(x<.025)&(abs(y+.070)<.011);face=((x-.050)/.034)**2+((y+.036)/.040)**2<1;q=su((b&m&~boca&~face).astype(np.float32),11);f=c['barba'];im=im*(1-(q*f)[...,None]*(.45+.55*(fio>.45))[...,None])+.05*(q*f)[...,None]*(.45+.55*(fio>.45))[...,None]
    q=su((m&(x<.027)&(abs(y+.0715)<.0085)&(z>.05)).astype(np.float32),6)[...,None]*.45;im=im*(1-q)+q*im.mean(2,keepdims=True)*np.array([1.45,.86,.80])       # lábio
    if 'bigode' in c:q=su((m&(y<-.050)&(y>-.061)&(x<.030)&(z>.05)).astype(np.float32),4);im=im*(1-q[...,None]*c['bigode']*(.6+.4*(fio>.5))[...,None])+.045*q[...,None]*c['bigode']
    s=su((m&(abs(y-.021-.10*np.clip(.03-abs(x-.032),-1,0))<.0030)&(x>.015)&(x<.050)&(z>.03)).astype(np.float32),5)*.62*(.55+.45*(fio>.5));im=im*(1-s[...,None]*.9)+np.array([.05,.04,.035])*s[...,None]*.9   # sobrancelha
    if 'tatu' in c:im=tatua(im,P,K,J,c['tatu'])
    if 'cueca' in c:y0,y1,cc=c['cueca'];q=(K&(P[...,1]<J[0,1]+y1)&(P[...,1]>J[0,1]+y0)&(x<.25))[...,None];im=np.where(q,np.array(cc)/255,im)
    Image.fromarray((im.clip(0,1)*255).astype(np.uint8)).save(f'{C}/{nome}-pele.png')
    uv=np.zeros((len(d['v']),2));uv[d['f'][d['f']>=0]]=d['uv'][d['fu'][d['f']>=0]];le=lambda a:a[((1-uv[:,1])*N).astype(int).clip(0,N-1),(uv[:,0]*N).astype(int).clip(0,N-1)]
    mm=le(ESC)*(d['w'][:,4]>.5);e_=np.concatenate([d['f'][:,[a,b]] for a,b in((0,1),(1,2),(2,3),(3,0))]);e_=e_[(e_>=0).all(1)];par=np.unique(np.concatenate([np.stack([d['f'][:,i],d['fu'][:,i]],1) for i in range(4)]),axis=0);cos=np.bincount(par[par[:,0]>=0,0],minlength=len(mm))>1
    for _ in range(3):
        t=mm.copy();np.maximum.at(t,e_[:,0],mm[e_[:,1]]);np.maximum.at(t,e_[:,1],mm[e_[:,0]]);mm=np.where(cos,t,mm)            # na costura da textura vale o vizinho
    np.save(f'{C}/{nome}-couro.npy',mm);print(nome,flush=True)
def camu(f,cores,pes,seed,n=256):                     # camuflagem digital: quadradinhos em manchas
    r=np.random.RandomState(seed);im=np.zeros((n,n,3),np.uint8);im[:]=cores[0]
    for c,p in zip(cores[1:],pes):
        a=sum(np.asarray(Image.fromarray(np.tile(r.rand(k,k).astype(np.float32),(3,3))).resize((n*3,n*3),3))[n:2*n,n:2*n]*w for k,w in((8,1.),(20,.8),(64,.55)));im[a>np.quantile(a,1-p)]=c
    Image.fromarray(im).save(f)
if __name__=='__main__':
    if not sys.argv[3:]:
        camu(f'{C}/camu-mata.png',[(122,116,90),(86,92,62),(70,58,42),(38,40,32)],[.42,.25,.13],3);camu(f'{C}/camu-urbana.png',[(74,78,82),(52,56,60),(100,103,104),(30,32,35)],[.40,.20,.16],7)
        xadrez=np.zeros((128,128),np.uint8);yy,xx=np.mgrid[0:128,0:128];q=((xx//8+yy//8)%2==0)&((xx%64>10)&(yy%64>10));Image.fromarray(np.where(q[...,None],(40,42,34),(112,108,84)).astype(np.uint8)).save(f'{C}/lenco.png')
        t=np.asarray(Image.open(f'{A}/textures/outfit_shoes02.jpg').convert('L')).astype(np.float32)/255                # tênis: só costura e cadarço, sem marca
        for nm,c,g in(('branco',(214,212,206),.55),('preto',(44,45,48),.9)):l=(t/.30).clip(.25,1.5)**g;im=l[...,None]*np.array(c);im[:290]=t[:290,:,None]*np.array((205,203,198) if nm=='preto' else (150,150,152))*1.6;Image.fromarray(im.clip(0,255).astype(np.uint8)).save(f'{C}/tenis-{nm}.png')
    for n in sys.argv[3:]:faz(n,GENTE[n])
