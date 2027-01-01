# Modelo leve: reduz cada peça, joga fora o que fica escondido, monta o atlas e assa cor, relevo e sombra do modelo fino.
# uso: blender -b <fino.blend> -P assa.py -- <nome> <pasta de saída> [triângulos]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from roupa import *;import time
nome,OUT=sys.argv[sys.argv.index('--')+1:][:2];META=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 12000;t0=time.time();sc=bpy.context.scene;Z=2048,1024
D=np.load(f'{OUT}/../corpo/{nome}.npz') if os.path.exists(f'{OUT}/../corpo/{nome}.npz') else None
alto=[o for o in sc.objects if o.type=='MESH' and o.get('peca')];J=D['j'];OL=D['ov'].mean(0)
# quanto vale cada peça em triângulos e em espaço de textura
PESO={'corpo':1,'olhos':.0}
def tira(o,quem):bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in quem],context='FACES');bm.to_mesh(o.data);bm.free()
CABECA=bpy.data.objects['corpo'].data.copy();CAB_W=pesos(bpy.data.objects['corpo'])
# 1. mãos saem (o jogo usa as próprias) e some o que está coberto
fino={}
for o in alto:
    n=o.data;v=co(n);w=pesos(o)
    if o.name in('corpo',):
        fora=[]
        for a,b_ in((6,7),(9,10)):                  # a junta da mão do corpo fica no meio da palma; o punho está a 77% do caminho (exporta.py estica até lá)
            d_=J[b_]-J[a];m_=np.linalg.norm(d_);h=((v-J[a])@(d_/m_)>.80*m_)&(w[:,[a,b_]].sum(1)>.5);fora+=[p.index for p in n.polygons if h[list(p.vertices)].all()]
        tira(o,set(fora))
for o in alto:                                       # faces sempre para fora: o jogo só desenha um lado
    if o.name not in('corpo','capuz','olhos') and not o.get('dobra'):bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();o.data.update()
todos=Corpo.arvore(None,alto);rs=np.random.RandomState(1);R=rs.normal(size=(40,3));R/=np.linalg.norm(R,axis=1,keepdims=True)
def escondido(o,folga,volta=True):                   # nenhum raio escapa: ninguém vê. Decide na malha fina; a reduzida afunda na própria peça
    me=o.data;v=co(me);nf=len(me.polygons);S=np.zeros(nf,bool);N=np.empty(nf*3);me.polygons.foreach_get('normal',N);N=g2(N.reshape(-1,3))
    for p in me.polygons:
        n=N[p.index];c=v[list(p.vertices)].mean(0)+n*.0015;S[p.index]=True
        for d in R[R@n>.08]:
            if todos.ray_cast(Vector(c+d*.0005),Vector(d),folga)[0] is None:S[p.index]=False;break
    if volta and S.mean()>.9 and o.get('de')!='corpo':                        # peça do avesso: vira e refaz
        me.flip_normals();me.update();return escondido(o,folga,False)
    bm=bmesh.new();bm.from_mesh(me)                  # deixa uma margem para a borda não aparecer
    for _ in range(2):
        m=[all(S[g.index] for w_ in f.verts for g in w_.link_faces) for f in bm.faces];S=np.array(m)
    bm.free();return np.nonzero(S)[0].tolist()
def mascara(l,alvo):                                 # pano da cabeça: parte da malha limpa da própria cabeça, alisada, e vai até encostar no pano; a dobra fica no relevo
    b=bpy.data.objects['corpo'];P=Corpo.arvore(None,[bpy.data.objects['capuz']]);y0=co(bpy.data.objects['capuz'].data)[:,1].min();me=CABECA.copy();w=CAB_W;v=co(me)
    bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[f for f in bm.faces if min(v[x.index,1] for x in f.verts)<y0-.005 or min(w[x.index,[2,3,4]].sum() for x in f.verts)<.6],context='FACES')
    for _ in range(14):bmesh.ops.smooth_vert(bm,verts=[x for x in bm.verts if not x.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update();D_=[]
    for x in bm.verts:                               # de fora para dentro: a primeira coisa que encontra é o pano
        r=P.ray_cast(Vector(g2(np.array([x.co+x.normal*.09]))[0]),Vector(g2(np.array([-x.normal]))[0]),.13);D_.append(.09-r[3] if r[0] is not None else np.nan)
    D_=np.array(D_);bm.verts.index_update();viz=[[e.other_vert(x).index for e in x.link_edges] for x in bm.verts];ruim=np.isnan(D_)
    for _ in range(30):
        for i in np.nonzero(np.isnan(D_))[0]:
            q=[D_[k] for k in viz[i] if not np.isnan(D_[k])]
            if q:D_[i]=np.mean(q)
    D_=np.nan_to_num(D_,nan=.006)
    for _ in range(3):D_=np.array([.5*d+.5*np.median([D_[k] for k in z]) if z else d for d,z in zip(D_,viz)])
    fora=[f for f in bm.faces if sum(ruim[x.index] for x in f.verts)>=2]
    for x in bm.verts:x.co+=x.normal*(D_[x.index]+.0015)
    for f in bm.faces:                               # fenda dos olhos: onde não há pano por perto
        c=g2(np.array([f.calc_center_median()]))[0]
        if abs(c[1]-OL[1])<.05 and c[2]>OL[2]-.02 and P.find_nearest(Vector(c))[3]>.0045:fora.append(f)
    bmesh.ops.delete(bm,geom=list(set(fora)),context='FACES');bm.to_mesh(me);bm.free();l.data=me;me.update();l['dobra']=0
def volta(l):                                        # a redução às vezes atira um vértice longe: traz de volta à peça fina
    A_=Corpo.arvore(None,[bpy.data.objects[l['de']]]);p=co(l.data);k=0
    for i,x in enumerate(p):
        r=A_.find_nearest(Vector(x))
        if r[0] is not None and r[3]>(.015 if l['de']=='capuz' else .003):p[i]=r[0];k+=1
    if k:poe(l.data,p)
def migalha(o,minimo,teto=9):                               # pedaços soltos de pele ou pano que sobraram
    bm=bmesh.new();bm.from_mesh(o.data);feito=set();fora=[]
    for f in bm.faces:
        if f.index in feito:continue
        g=[f];feito.add(f.index)
        for x in g:
            for e in x.edges:
                for y in e.link_faces:
                    if y.index not in feito:feito.add(y.index);g.append(y)
        if sum(x.calc_area() for x in g)<(minimo if g[0].verts[0].co.z<teto else .0001):fora+=g
    bmesh.ops.delete(bm,geom=fora,context='FACES');bm.to_mesh(o.data);bm.free()
tri=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons)
area=lambda o:sum(p.area for p in o.data.polygons)
baixo=[]
for o in alto:
    l=o.copy();l.data=o.data.copy();l.name='L_'+o.name;sc.collection.objects.link(l);l['de']=o.name
    if o.name=='capuz':mascara(l,0)
    if o.name not in('olhos','capuz'):               # o pano da cabeça fica inteiro: nas dobras o teste fura
        h=escondido(l,3.)
        if o.name=='corpo' and any(a.name in('gandola','camisa') for a in alto):  # tronco vestido não se vê
            w=pesos(l);v=co(l.data);h=sorted(set(h)|{p.index for p in l.data.polygons if v[list(p.vertices),1].max()<J[3,1]-.03 and w[list(p.vertices)][:,[0,1,2]].sum(1).mean()>.5})
        if len(h)<len(l.data.polygons):tira(l,h)
        else:print('SUMIU',o.name)
        if o.name=='corpo':migalha(l,.0012,J[3,1]+.06)
        elif l.get('dobra'):migalha(l,.0006)
    baixo.append(l)
print('visto %.0fs'%(time.time()-t0),flush=True)
pz=lambda l:{'corpo':1.25,'capuz':1.5,'cabelo':.9}.get(l['de'],1.0 if l.get('rigido') else 1.1)
q={l.name:area(l)**.62*pz(l) for l in baixo};falta=META;A=sorted(baixo,key=lambda l:tri(l)/max(q[l.name],1e-9));soma=sum(q.values())
for l in A:                                          # quem já é leve cede a sobra aos outros
    T=tri(l);alvo=90 if l['de'] in('olhos','fio','cadarco','cordao') else max(700 if l['de']=='corpo' else 24,falta*q[l.name]/soma);soma-=q[l.name]
    if T>alvo:mod(l,'DECIMATE',ratio=alvo/T,use_collapse_triangulate=True);aplica(l);volta(l)
    falta-=tri(l)
def triang(o):bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
for l in baixo:triang(l)
baixo=[l for l in baixo if len(l.data.polygons)];print('triângulos',sum(map(tri,baixo)),{l['de']:tri(l) for l in baixo},'%.0fs'%(time.time()-t0),flush=True)
# 2. pesos de osso vêm da peça fina
for l in baixo:
    a=bpy.data.objects[l['de']];v=co(a.data);w=pesos(a);k=kdtree.KDTree(len(v));[k.insert(p,i) for i,p in enumerate(v)];k.balance();pesa(l,np.array([w[k.find(p)[1]] for p in co(l.data)]))
# 3. atlas: cada peça com seu corte, rosto maior
ILHAS=[];UV={}
bpy.ops.object.select_all(action='DESELECT')
for l in baixo:
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=l;l.select_set(True);u=l.data.uv_layers;u[0].name='velho';n=u.new(name='atlas');u.active=n
    organico=not l.get('rigido') and l['de'] not in('gola','corrente','alcas','cadarco','faixa','bolsoP','cordao')
    if not organico:
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.002);bpy.ops.object.mode_set(mode='OBJECT')
    # escala: metros por textura iguais, com exceção do rosto e do que é fino
    p=co(l.data);uv=np.empty(len(l.data.loops)*2);l.data.uv_layers['atlas'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);L=np.empty(len(l.data.loops),int);l.data.loops.foreach_get('vertex_index',L);t=L.reshape(-1,3);U=uv.reshape(-1,3,2)
    A3=np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1);d1,d2=U[:,1]-U[:,0],U[:,2]-U[:,0];A2=abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]);e=math.sqrt(A3.sum()/max(1e-12,A2.sum()))
    if bpy.data.objects[l['de']].get('dobra'):           # avesso do tecido: ilha própria e pequena
        if 'KB' not in globals():KB=kdtree.KDTree(len(D['v']));[KB.insert(p_,i) for i,p_ in enumerate(D['v'])];KB.balance()
        m_=p[t].mean(1);n_=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);av=np.array([(a-np.array(KB.find(a)[0]))@b_ for a,b_ in zip(m_,n_)])<0;U[av]+=[3,0];uv=U.reshape(-1,2)
    else:av=np.zeros(len(t),bool)
    # ilhas
    pa={};key=np.round(np.concatenate([p[L],uv*1],1)*2e4).astype(np.int64);_,g=np.unique(key,axis=0,return_inverse=True);g=g.ravel().reshape(-1,3);P_=np.arange(g.max()+1)
    def acha(x):
        while P_[x]!=x:P_[x]=P_[P_[x]];x=P_[x]
        return x
    for a,b,c in g:
        r=acha(a);P_[acha(b)]=r;P_[acha(c)]=r
    ilha=np.array([acha(a) for a in g[:,0]]);f=np.ones(len(t))
    for i in np.unique(ilha):
        k=ilha==i;m=p[t[k]].reshape(-1,3).mean(0);loc=math.sqrt(A3[k].sum()/max(1e-12,A2[k].sum()));x=1.
        if l['de']=='corpo' and m[1]>J[4,1]-.02:x=1.9 if not any(b['de']=='capuz' for b in baixo) else 1.3
        elif l['de'] in('capuz',):x=1.25
        elif l['de'] in('cabelo','olhos'):x=1.3
        elif l['de']=='corpo':x=1.15 if m[1]>.5 else .8
        elif m[1]<.35:x=.8
        f[k]=loc*(x if av[k].mean()<.5 else .3)
    if l['de'] in('corrente','fio','cordao','cadarco','antena','friso'):f*=.45
    U=U*f[:,None,None];ILHAS+=[(l,np.nonzero(ilha==i)[0]) for i in np.unique(ilha)];UV[l.name]=U;l.data.uv_layers['atlas'].data.foreach_set('uv',U.ravel())
# empacota pelo contorno: cada ilha deita no menor retângulo e desce até encostar nas que já estão lá
def deita(P):
    c=P.reshape(-1,2);b_=min((np.ptp(c@np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]]),axis=0).prod(),a) for a in np.linspace(0,math.pi/2,31))[1];r=P@np.array([[math.cos(b_),-math.sin(b_)],[math.sin(b_),math.cos(b_)]]);return r-r.reshape(-1,2).min(0)
IL=[deita(UV[l.name][k]) for l,k in ILHAS];GX,GY=1024,512;FO=4/2048*GX                       # folga de 4 px no atlas
def contorno(P):                                     # por coluna, onde começa e onde acaba
    w=int(P[...,0].max()+2*FO)+1;lo=np.full(w,1e9);hi=np.full(w,-1e9)
    for a,b_ in((0,1),(1,2),(2,0)):
        A_,B_=P[:,a],P[:,b_];n=int(np.abs(A_[:,0]-B_[:,0]).max()*1.5)+2
        for t in np.linspace(0,1,n):q_=A_+(B_-A_)*t;x=(q_[:,0]+FO/2).astype(int);np.minimum.at(lo,x,q_[:,1]);np.maximum.at(hi,x,q_[:,1])
    m=int(FO)+1;L2,H2=lo.copy(),hi.copy()
    for k in range(1,m+1):L2[k:]=np.minimum(L2[k:],lo[:-k]);H2[k:]=np.maximum(H2[k:],hi[:-k]);L2[:-k]=np.minimum(L2[:-k],lo[k:]);H2[:-k]=np.maximum(H2[:-k],hi[k:])
    return L2,H2
def encaixa(esc):
    S_=np.zeros(GX);R_=[None]*len(IL)
    for i in sorted(range(len(IL)),key=lambda i:-max(np.ptp(IL[i][...,0]),np.ptp(IL[i][...,1]))):
        P0=IL[i]*esc;me_=None
        for g in range(4):
            P=[P0,P0[...,::-1]*[1,-1],-P0,P0[...,::-1]*[-1,1]][g];P=P-P.reshape(-1,2).min(0);lo,hi=contorno(P);w=len(lo)
            if w>GX:continue
            ok=lo<1e8;j_=np.nonzero(ok)[0];y=np.full(GX-w+1,-1e9)
            for c in j_:np.maximum(y,S_[c:c+GX-w+1]-lo[c],out=y)
            y=np.maximum(y,FO/2);x=int(y.argmin());nota=y[x]+hi[ok].max()
            if me_ is None or nota<me_[0]:me_=(nota,x,y[x],P,hi,ok,w)
        if me_ is None or me_[0]>GY-FO/2:return None
        _,x,y,P,hi,ok,w=me_;S_[x:x+w][ok]=np.maximum(S_[x:x+w][ok],y+hi[ok]+FO);R_[i]=P+[x+FO/2,y]
    return R_
tot=sum(abs(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])).sum()/2 for P in IL);a=math.sqrt(GX*GY*.30/tot);b_=math.sqrt(GX*GY*.95/tot);R_=None
for _ in range(7):
    m=(a+b_)/2;r=encaixa(m)
    if r:a,R_=m,r
    else:b_=m
while R_ is None:R_=encaixa(a);a*=.85
for (l,k),P in zip(ILHAS,R_):UV[l.name][k]=P/[GX,GY]
for l in baixo:l.data.uv_layers['atlas'].data.foreach_set('uv',UV[l.name].ravel());l.data.uv_layers.active=l.data.uv_layers['atlas'];l.data.uv_layers['atlas'].active_render=False
print('ilhas',len(IL))
us=0
for l in baixo:
    d=l.data.uv_layers['atlas'].data;a=np.empty(len(d)*2);d.foreach_get('uv',a);U=a.reshape(-1,3,2);d1,d2=U[:,1]-U[:,0],U[:,2]-U[:,0];us+=abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum()/2
print('atlas usado %.0f%%'%(us*100),'%.0fs'%(time.time()-t0),flush=True)
# 4. assa cada peça fina na sua peça leve
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=False;sc.cycles.max_bounces=0;b=sc.render.bake;b.margin=4;b.use_selected_to_active=True;b.use_clear=False
im={k:bpy.data.images.new(k,*Z,float_buffer=False,is_data=k!='c') for k in 'cn'};im['n'].generated_color=(.5,.5,1,1);im['c'].generated_color=(.10,.10,.10,1)
ma=bpy.data.materials.new('atlas');ma.use_nodes=True;nt=ma.node_tree;tx=nt.nodes.new('ShaderNodeTexImage');nt.nodes.active=tx
for l in baixo:l.data.materials.clear();l.data.materials.append(ma);l.data.polygons.foreach_set('material_index',[0]*len(l.data.polygons));l.data.polygons.foreach_set('use_smooth',[True]*len(l.data.polygons));l.data.use_auto_smooth=bool(l.get('rigido'));l.data.auto_smooth_angle=1.0;l.hide_render=False
luz=[o for o in sc.objects if o.type!='MESH'];[bpy.data.objects.remove(o) for o in luz]
for o in alto:o.hide_render=True
for l in baixo:
    a=bpy.data.objects[l['de']];a.hide_render=False;bpy.ops.object.select_all(action='DESELECT');a.select_set(True);l.select_set(True);bpy.context.view_layer.objects.active=l
    d=.022 if l['de']=='capuz' else .012 if not l.get('rigido') else .007;b.cage_extrusion=d;b.max_ray_distance=d*2.4
    tx.image=im['c'];bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'});tx.image=im['n'];sc.cycles.samples=4;bpy.ops.object.bake(type='NORMAL');sc.cycles.samples=8;a.hide_render=True
print('assado %.0fs'%(time.time()-t0),flush=True)
# 5. sombra de contato entre as peças, no modelo leve inteiro
oc=bpy.data.images.new('o',Z[0]//2,Z[1]//2,is_data=True);tx.image=oc;b.use_selected_to_active=False;b.margin=2;sc.cycles.samples=24;w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=.25
bpy.ops.object.select_all(action='DESELECT');[l.select_set(True) for l in baixo];bpy.context.view_layer.objects.active=baixo[0];b.use_clear=False;oc.generated_color=(1,1,1,1);bpy.ops.object.bake(type='AO')
for k,i in(*im.items(),('o',oc)):i.filepath_raw=f'{OUT}/{nome}-{k}.png';i.file_format='PNG';i.save()
# 6. malha final
V=[];NN=[];UU=[];WW=[];PP=[]
for l in baixo:
    me=l.data;me.calc_normals_split();L=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',L);n=np.empty(len(L)*3);me.loops.foreach_get('normal',n);d=me.uv_layers['atlas'].data;u=np.empty(len(d)*2);d.foreach_get('uv',u);V.append(co(me)[L]);NN.append(g2(n.reshape(-1,3)));UU.append(u.reshape(-1,2));WW.append(pesos(l)[L]);PP.append(np.full(len(L),l['de']=='corpo'))
np.savez(f'{OUT}/{nome}.npz',v=np.concatenate(V),n=np.concatenate(NN),uv=np.concatenate(UU),w=np.concatenate(WW),j=J,pele=np.concatenate(PP));print('PRONTO',nome,len(np.concatenate(V))//3,'tri %.0fs'%(time.time()-t0))
