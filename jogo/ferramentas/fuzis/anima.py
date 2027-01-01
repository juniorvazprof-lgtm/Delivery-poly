# blender -b X-cor.blend -P anima.py -- m16|ak47 pasta saida.glb
# Clipes: tiro (ferrolho e tampa), gatilho, recarga (com calma), rapida (larga o carregador) e vazia (larga e arma o ferrolho).
# Autoria no espaço do jogo: -Z cano, +X direita, +Y cima, metros. 'mao' é onde vai a mão esquerda; 'inclina' é o quanto a arma toda mexe.
import bpy,sys,math,json
from mathutils import Vector,Matrix,Quaternion,Euler
n,D,SAI=sys.argv[sys.argv.index('--')+1:][:3];s=bpy.context.scene;FPS=30;s.render.fps=FPS;V=Vector;AK=n=='ak47'
for m in list(bpy.data.materials):
    if m.name!='arma':bpy.data.materials.remove(m)
rot=lambda x,y=0,z=0:(Matrix.Rotation(x,3,'X')@Matrix.Rotation(y,3,'Y')@Matrix.Rotation(z,3,'Z')).to_quaternion()     # igual ao Euler XYZ do jogo
def base(x,z):
    X=V(x).normalized();Z=-V(z).normalized();Y=Z.cross(X).normalized();X=Y.cross(Z);return Matrix((X,Y,Z)).transposed().to_quaternion()
MEIA=Quaternion((0,1,0),math.pi)                                # jogo -> arquivo
bq=lambda q:Quaternion((q.w,q.x,-q.z,q.y));bv=lambda p:V((p[0],-p[2],p[1]))   # arquivo -> Blender
for k in('mao','inclina'):
    o=bpy.data.objects.new(k,None);s.collection.objects.link(o)
O=bpy.data.objects
for o in O:o.rotation_mode='QUATERNION'
def liso(t):return t*t*(3-2*t)
def curva(K,t):                                                 # K: (tempo, valor); entra e sai devagar
    if t<=K[0][0]:return K[0][1]
    for a,b in zip(K,K[1:]):
        if t<=b[0]:
            u=liso((t-a[0])/(b[0]-a[0]));x,y=a[1],b[1]
            return x.slerp(y,u) if isinstance(x,Quaternion) else x.lerp(y,u) if isinstance(x,V) else x+(y-x)*u
    return K[-1][1]
def grava(nome,canais,dur,passo=1/FPS):                          # canais: objeto -> função(t) -> {loc, rot}
    N=max(1,round(dur/passo))
    for no,f in canais.items():
        o=O[no];o.animation_data_create();a=bpy.data.actions.new(f'{nome}|{no}');o.animation_data.action=a;ant=None
        for i in range(N+1):
            t=dur*i/N;r=f(t)
            if 'loc' in r:o.location=r['loc'];o.keyframe_insert('location',frame=t*FPS)
            if 'rot' in r:
                q=r['rot'].copy()
                if ant and ant.dot(q)<0:q.negate()
                ant=q;o.rotation_quaternion=q;o.keyframe_insert('rotation_quaternion',frame=t*FPS)
        for c in a.fcurves:
            for k in c.keyframe_points:k.interpolation='LINEAR'
        tr=o.animation_data.nla_tracks.new();tr.name=nome;tr.strips.new(nome,0,a);o.animation_data.action=None
LOC={o.name:o.location.copy() for o in O};arq=lambda p:V((-p[0],p[1],-p[2]))     # jogo -> arquivo
def corre(no,dz):return LOC[no]+bv((0,0,-dz))                     # peça recua dz metros
MARCAS={}
# ---------- medidas de cada arma ----------
APQ=base((.2,.97,0),(.8,0,-.6))
if AK:
    AP=V((0,-.018,-.165));PIV=V((0,-.0187,-.0175));PEGA=V((0,-.088,.004))-PIV;PQ=rot(-.15,.1,.12);CUR=.088;BACK=V((-.20,-.27,.42))
    HX=V((.030,.010,.031));HQ=base((-.30,-.95,0),(.90,.05,-.43))   # por cima da tampa, dedos na alavanca
else:
    AP=V((0,-.014,-.165));PIV=V((0,-.052,.0787));PEGA=V((0,-.125,.071))-PIV;PQ=rot(-.42,.1,.12);CUR=.082;BACK=V((-.20,-.27,.46))
    RT=V((-.048,-.020,.140));RQ=rot(.10,-.28,-.12)
def molas(t,L):                                                  # trancos amortecidos: (quando, x, z, sobe)
    r=V((0,0,0))
    for q,a,b,c in L:
        if t>q:u=t-q;r+=V((a,b,c))*math.exp(-u*15)*math.sin(u*38)
    return r
def recarga(nome,T,larga,arma):
    # tempos em fração de T
    if larga:k=dict(pega=.10,solta=.17,cinto=.30,novo=.37,perto=.50,poe=.58 if arma else .66,fim=.94) if not AK else dict(pega=.12,solta=.24,cinto=.36,novo=.42,perto=.54,poe=.64 if arma else .72,fim=.95)
    else:k=dict(pega=.14,solta=.27,cinto=.42,novo=.52,perto=.65,poe=.77,fim=.97)
    k={a:b*T for a,b in k.items()};ZERO=V((0,0,0));B=BACK-PIV-PEGA
    if AK:   # engata na frente e gira: sai com o fundo para a frente, entra do mesmo jeito
        fora,longe=V((0,-.035,-.030)),V((-.035,-.13,.01));g0,g1=.62,.45
        PM=[(0,ZERO),(k['pega']+.05,ZERO),(k['pega']+.55*(k['solta']-k['pega']),V((0,-.004,-.004))),(k['solta'],longe if not larga else V((-.02,-.09,-.03)))]
        GM=[(0,0.),(k['pega']+.05,0.),(k['pega']+.55*(k['solta']-k['pega']),g0),(k['solta'],g1)]
        volta=[(k['perto'],longe),(k['perto']+.55*(k['poe']-k['perto']),V((0,-.006,-.005))),(k['poe'],ZERO),(T,ZERO)];vg=[(k['perto'],g1+.1),(k['perto']+.55*(k['poe']-k['perto']),g0),(k['poe'],0.),(T,0.)]
    else:
        longe=V((-.02,-.16,.012));PM=[(0,ZERO),(k['pega']+(.05 if not larga else 0),ZERO),(k['solta'],longe if not larga else V((0,-.20,.008)))];GM=[(0,0.),(k['pega'],0.),(k['solta'],.10 if larga else -.06)]
        volta=[(k['perto'],longe),(k['perto']+.45*(k['poe']-k['perto']),V((0,-.085,.004))),(k['poe'],ZERO),(T,ZERO)];vg=[(k['perto'],-.10),(k['perto']+.45*(k['poe']-k['perto']),0.),(k['poe'],0.),(T,0.)]
    PM+=[(k['cinto'],B),(k['novo'],B)]+volta;GM+=[(k['cinto'],.5),(k['novo'],.5)]+vg
    gx=lambda t:Quaternion((1,0,0),curva(GM,t));pm=lambda t:curva(PM,t)
    def noMag(t):return PIV+pm(t)+gx(t)@PEGA,gx(t)@PQ
    def mao(t):
        fim=k['fim'];poe=k['poe']
        if larga and not AK:                                     # o dedo solta o carregador; a mão já vai buscar o outro
            if t<k['cinto']:return curva([(0,AP),(.5*k['cinto'],V((-.13,-.15,.10))),(k['cinto'],BACK)],t),curva([(0,APQ),(k['cinto'],gx(k['cinto'])@PQ)],t)
        elif t<k['pega']:p,q=noMag(k['pega']);return curva([(0,AP),(.5*k['pega'],(AP+p)/2+V((-.035,-.045,0))),(k['pega'],p)],t),curva([(0,APQ),(k['pega'],q)],t)
        if t<=poe+.04:return noMag(t)
        p,q=noMag(poe+.04)
        if not arma:
            a=poe+.04;return curva([(a,p),(a+.07,p+V((0,-.012,0))),(a+.12,p),(a+.45*(fim-a),(AP+p)/2+V((-.04,-.05,0))),(fim,AP),(T,AP)],t),curva([(a+.12,q),(fim,APQ),(T,APQ)],t)
        if AK:
            r0,r1,r2=k['r0'],k['r1'],k['r2'];tras=V((0,0,CUR))
            return curva([(poe+.04,p),((poe+r0)/2,V((-.085,.02,.02))),(r0-.05,HX+V((-.012,.030,-.006))),(r0,HX),(r1,HX+tras),(r2,HX+tras*.93+V((.004,.022,0))),((r2+fim)/2,V((-.10,.02,-.05))),(fim,AP),(T,AP)],t),curva([(poe+.04,q),(r0-.05,HQ),(r2,HQ),(fim,APQ),(T,APQ)],t)
        r0,r1=k['r0'],k['r1'];return curva([(poe+.04,p),((poe+r0)/2,V((-.085,-.075,.12))),(r0-.06,RT+V((-.030,.004,.006))),(r0,RT),(r1,RT),(r1+.10,RT+V((-.035,0,0))),((r1+fim)/2,V((-.06,-.06,-.03))),(fim,AP),(T,AP)],t),curva([(poe+.04,q),(r0-.06,RQ),(r1,RQ),(fim,APQ),(T,APQ)],t)
    imp=[(k['solta']-.06,-.010,.006,-.10),(k['poe'],.030,-.012,.28)];sons=[[.05,'pega'],[(k['pega']+.55*(k['solta']-k['pega'])) if not larga or AK else k['pega'],'tira'],[k['poe'],'poe']]
    # a arma tomba para mostrar o encaixe; no AK, tomba para o outro lado na hora de puxar a alavanca
    X0,X1=(.20,.14,-.34),(.24,.10,-.26)
    P0=V((-.055,.080,.03));inc=[(0,V((0,0,0))),(k['pega'],V(X0)),(k['cinto'],V((.17,.16,-.30))),(k['perto'],V(X0)),(k['poe'],V(X1))];pos=[(0,ZERO),(k['pega'],P0),(k['poe']+.05,P0)]
    if arma and AK:
        k.update(r0=k['poe']+.15*T,r1=k['poe']+.205*T,r2=k['poe']+.225*T);imp+=[(k['r1'],.016,.010,-.12),(k['r2']+.03,-.022,-.012,.16)];sons+=[[k['r1']-.03,'puxa']];inc+=[(k['r0'],V((.16,.20,.34))),(k['r2']+.05,V((.15,.18,.30)))];pos+=[(k['r0'],V((-.07,.060,.045))),(k['r2']+.05,V((-.07,.060,.045)))]
    elif arma:k.update(r0=k['poe']+.13*T,r1=k['poe']+.17*T);imp+=[(k['r0']+.03,-.022,.014,.12)];sons+=[[k['r0'],'solta']];inc+=[(k['r0'],V((.13,.10,-.24))),(k['r1'],V((.13,.10,-.24)))]
    inc+=[(k['fim']-.03*T,V((-.012,0,.012))),(T,V((0,0,0)))];pos+=[(T,ZERO)]
    def inclina(t):m=molas(t,imp);e=curva(inc,t)+V((m.x,0,m.y));return dict(loc=bv(curva(pos,t)+V((0,m.z*.02,0))),rot=bq(rot(*e)))
    def fm(t):p,q=mao(t);return dict(loc=bv(arq(p)),rot=bq(MEIA@q))
    def fg(t):return dict(loc=LOC['magazine']+bv(arq(pm(t))),rot=bq(MEIA@gx(t)@MEIA.inverted()))
    C=dict(mao=fm,inclina=inclina,magazine=fg)
    if arma and AK:C['ferrolho']=lambda t:dict(loc=corre('ferrolho',CUR*(0 if t<k['r0'] else liso((t-k['r0'])/(k['r1']-k['r0'])) if t<k['r1'] else 1 if t<k['r2'] else max(0,1-(t-k['r2'])/.035))))
    elif arma:
        C['ferrolho']=lambda t:dict(loc=corre('ferrolho',CUR*max(0,1-max(0,t-k['r0'])/.035)));C['retem']=lambda t:dict(rot=Quaternion((0,1,0),.16*(1 if t<k['r0'] else max(0,1-(t-k['r0'])/.05))))
        C['tampa']=lambda t:ABERTA
    grava(nome,C,T);sem=[k['solta'],k['cinto']] if larga else None
    dedos=[[0,'solta'],[.72*k['pega'] if not(larga and not AK) else k['cinto'],'pegar']]+([[k['solta'],'solta'],[k['cinto'],'pegar']] if larga and AK else [])+[[k['poe']+.12,'solta']]+([[k['r0']-.04,'pegar'],[k['r2'],'solta']] if arma and AK else [])+[[k['fim']-.10,'apoio']]
    MARCAS[nome]=dict(dur=T,sons=[[round(a/T,3),b] for a,b in sons],some=sem and [round(a/T,3) for a in sem],dedos=[[round(a/T,3),b] for a,b in dedos])
if not AK:ABERTA=dict(rot=Quaternion((0,1,0),2.75))              # a tampa da janela cai no primeiro tiro e fica aberta
# tiro: ferrolho vai atrás em 22 ms e volta até 62 ms; 'atras' é onde ele trava vazio
vai,fim=.022,.062;fe=lambda t:dict(loc=corre('ferrolho',CUR*(math.sin(min(1,t/vai)*math.pi/2) if t<vai else max(0,1-((t-vai)/(fim-vai))**1.4) if t<fim else 0)))
C=dict(ferrolho=fe)
if not AK:C['tampa']=lambda t:dict(rot=Quaternion((0,1,0),2.75*min(1,t/.03)));C['retem']=lambda t:dict(rot=Quaternion((1,0,0,0)))
grava('gatilho',dict(gatilho=lambda t:dict(rot=Quaternion((1,0,0),.30*t))),1,1);MARCAS['gatilho']=dict(dur=1)
R=3.0 if AK else 2.9
recarga('recarga',R*1.12,False,False);recarga('rapida',R*.8,True,False);recarga('vazia',R*.8*(1.12 if AK else 1),True,True)
# por último: a faixa de cima é a que o exportador usa como posição de repouso (ferrolho e tampa fechados)
lento=lambda f:lambda t:f(t/10)                                  # gravado 10x mais devagar: o exportador só enxerga 30 quadros por segundo
grava('tiro',{k:lento(f) for k,f in C.items()},.7);MARCAS['tiro']=dict(dur=.07,atras=vai,lento=10)
for o in O:
    if o.name in LOC:o.location=LOC[o.name];o.rotation_quaternion=(1,0,0,0)
O['mao'].location=bv(arq(AP));O['mao'].rotation_quaternion=bq(MEIA@APQ);O['inclina'].location=(0,0,0);O['inclina'].rotation_quaternion=(1,0,0,0)
O['inclina']['marcas']=json.dumps(MARCAS);s.frame_start=0;s.frame_end=120
for i in bpy.data.images:
    if i.name in('cor','orm','nor') :i.filepath=f'{D}/{n}-{i.name}.png';i.reload()
m=bpy.data.materials['arma'];bpy.ops.wm.save_as_mainfile(filepath=f'{D}/{n}-anima.blend')
bpy.ops.export_scene.gltf(filepath=SAI,export_format='GLB',export_image_format='WEBP',export_image_quality=86,export_extras=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=False,export_optimize_animation_size=True,export_tangents=False,export_apply=False,export_yup=True,export_cameras=False,export_lights=False)
