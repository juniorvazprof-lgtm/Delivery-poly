# Recorta, limpa, nivela e junta as gravações em um só arquivo: sons/banco.mp3 + js/sons.js
# uso: python sons.py <pasta jogo>   (na pasta com wav/ e, se houver, tiros.json)
import sys,os,json,subprocess;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from corta import *
from scipy.signal import stft,istft
def pega(x,a,dur,antes=.004,fim=.05):
    i=max(0,int((a-antes)*SR));y=x[i:i+int(dur*SR)].copy();n=int(.002*SR);y[:n]*=np.linspace(0,1,n);m=min(len(y),int(fim*SR));y[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2;return y
def limpa(x,forca=2.2,piso=.06):       # tira o chiado constante
    f,t,Z=stft(x,SR,nperseg=2048);m=abs(Z);r=np.percentile(m,18,axis=1,keepdims=True)*forca;g=np.clip((m-r)/(m+1e-9),piso,1);return istft(Z*g,SR,nperseg=2048)[1].astype(np.float32)
def nivel(y,alvo=.25,teto=.97,ms=30):  # mesmo volume percebido (trecho mais forte), sem estourar
    r=env(y,ms).max();g=min(alvo/r,1e9);p=abs(y).max()*g
    if p>teto:y=np.tanh(y*g/teto*1.0)*teto if p<teto*2.2 else np.tanh(y/abs(y).max()*2.2)*teto
    else:y=y*g
    return y
def refina(x,a):                      # começo exato da subida
    i=int(a*SR);w=abs(x[i:i+int(.2*SR)]);k=np.argmax(w>w.max()*.25);return (i+k)/SR
def passos(n,q,dur,gap,corte=70,lim=False,db=14):
    x=hp(le(n),corte);x=limpa(x) if lim else x;g=[a/SR for a,_ in golpes(x,gap,db)[0]];c=[]
    for a in g:
        if a+dur>len(x)/SR:continue
        y=x[int(a*SR):int((a+dur)*SR)];e=env(y,30);c.append((e.max(),abs(y).max()/(e.max()+1e-9),a))
    med=np.median([v for v,_,_ in c]);c=[(v,k,a) for v,k,a in c if .6*med<v<3.2*med]
    c.sort(key=lambda t:t[1]*.5+abs(np.log(t[0]/med/1.4))*2);r=[]
    for v,k,a in c:
        if all(abs(a-b)>dur for b in r):r.append(a)
        if len(r)==q:break
    def ini(a):
        if n!='1254':return refina(x,a)
        i=int(max(0,a-.1)*SR);return max(0,i/SR+np.argmax(env(x[i:i+int(.45*SR)],30))/SR-.13)   # grama: começa pouco antes do pico
    return [pega(x,ini(a),dur,fim=dur*.5) for a in r]
B={};TETO={}
B['passo_madeira']=passos('1517',3,.36,.35,100)+passos('1515',3,.36,.4,100)
B['passo_azulejo']=passos('0179',6,.34,.5)
B['passo_cimento']=passos('1318',6,.34,.4,90,True)
B['passo_grama']=passos('1254',5,.5,.45,120,True)
B['tecido']=[pega(limpa(le('1104')),a,d,.0,.12) for a,d in [(3.47,.26),(4.5,.32),(5.8,.28),(7.08,.28),(5.02,.36)]]
for k,L in (('9',(1355,1356,1357,1359)),('556',(1361,1362,1363,1365)),('762',(1367,1368,1371))):
    r=[]
    for n in L:
        x=hp(le(n),200);a=refina(x,golpes(x)[0][0][0]/SR);r.append(pega(x,a,.75,fim=.3))
    B['capsula_'+k]=r
def ate(n,a,b,**k):x=hp(le(n),60);return pega(x,a,b-a,0,.04)
B['pente_entra']=[ate('1989',.35,.47),ate('1990',.37,.54),ate('1991',.44,.58),ate('1988',.33,.44)]
B['pente_sai']=[ate('1991',.24,.31),ate('1985',.1,.18),ate('1990',.385,.43)]
B['ferrolho']=[ate('1984',.03,.19),ate('1984',1.47,1.62),ate('1985',.07,.36),ate('1986',0,.45)]
B['clique']=[pega(hp(le('1992'),150),refina(hp(le('1992'),150),golpes(le('1992'))[0][0][0]/SR),.12),ate('1988',.34,.375),ate('1991',.44,.468)]
B['queda']=[ate(n,max(0,golpes(le(n),.25,24)[0][0][0]/SR-.02),1.5) for n in ('2452','2453','2454')]+[ate('2456',.72,1.35)]
x=hp(le('0006'),70);B['bate_concreto']=[pega(x,refina(x,a/SR),.3,fim=.2) for a,_ in golpes(x)[0][1:9:2]]
x=hp(le('1590'),60);B['bate_madeira']=[pega(x,refina(x,a/SR),.28,fim=.2) for a,_ in golpes(x)[0]]
B['lasca']=[pega(hp(le(n),300),a/SR,.4,fim=.25) for n in ('2205','2206') for a,_ in golpes(hp(le(n),300))[0][1:4]][:5]
def laco(x,a,d,c=.6):                  # emenda sem marca
    n,k=int(d*SR),int(c*SR);y=x[int(a*SR):int(a*SR)+n+k].copy();w=np.sqrt(np.linspace(0,1,k));y[:k]=y[:k]*w+y[n:n+k]*w[::-1];return y[:n]
L={'respira':laco(hp(limpa(le('1103'),2.4,.03),150),3,12),'fora':laco(hp(le('0716'),90),2,18,1.5),'geladeira':laco(hp(le('1157'),50),8,6),'ventila':laco(hp(le('2435'),50),1.5,6)}
B={k:[nivel(y,{'queda':.3,'tecido':.16,'passo_grama':.2}.get(k,.25)) for y in v] for k,v in B.items()}
for k,y in L.items():B[k]=[y*(.9/max(1e-9,np.percentile(abs(y),99.95)))*.5]
if os.path.exists('tiros.json'):
    for k,v in json.load(open('tiros.json')).items():
        B[k]=[]
        for arq,ini,dur in v:
            x=hp(sf.read(arq,dtype='float32')[0],35);y=pega(x,ini,dur,.002,dur*.55);B[k].append(np.tanh(y/abs(y).max()*1.6)*.97)
sai=[np.zeros(int(.6*SR),np.float32)];sai[0][int(.25*SR):int(.25*SR)+48]=.95;pos=.6;m={}
for k,v in B.items():
    m[k]=[]
    for y in v:
        m[k].append([round(pos,4),round(len(y)/SR,4)]);z=np.concatenate([np.clip(y,-1,1),np.zeros(int(.08*SR))]).astype(np.float32);sai.append(z);pos+=len(z)/SR
jogo=sys.argv[1];sf.write('banco.wav',np.concatenate(sai),SR,subtype='PCM_16')
subprocess.run(['ffmpeg','-v','error','-y','-i','banco.wav','-map_metadata','-1','-c:a','libmp3lame','-b:a','112k','-ac','1',jogo+'/sons/banco.mp3'],check=True)
open(jogo+'/js/sons.js','w').write('// Gerado por ferramentas/sons/sons.py: onde cada gravação começa e quanto dura (segundos) em sons/banco.mp3\nexport const RECORTES = {\n'+',\n'.join(f'  {k}: {json.dumps(v)}' for k,v in m.items())+',\n};\n')
json.dump(m,open('mapa.json','w'));print({k:len(v) for k,v in m.items()},'%.1f s'%pos,os.path.getsize(jogo+'/sons/banco.mp3')//1024,'KB')
