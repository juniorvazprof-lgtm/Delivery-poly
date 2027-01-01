# Blender: peças de roupa com dobras de simulação de tecido e equipamento moldado no corpo. Contas em coordenadas do jogo (x, y para cima, z para a frente), em metros.
import bpy,bmesh,numpy as np,math,time
from mathutils import Vector,kdtree,bvhtree
OS=['Hips','Spine','Chest','Neck','Head','UpperArm_L','LowerArm_L','Hand_L','UpperArm_R','LowerArm_R','Hand_R','UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R'];I={n:i for i,n in enumerate(OS)}
b2=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],1);g2=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
def limpa():bpy.ops.wm.read_factory_settings(use_empty=True)
def co(me):a=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',a);return g2(a.reshape(-1,3))
def poe(me,v):me.vertices.foreach_set('co',b2(v).ravel());me.update()
def malha(nome,v,f,mat=None,uv=None,fu=None,w=None):
    me=bpy.data.meshes.new(nome);me.from_pydata(b2(np.asarray(v,float)).tolist(),[],[[int(q) for q in r if q>=0] for r in f]);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    l=me.uv_layers.new(name='uv')
    if uv is not None:l.data.foreach_set('uv',np.concatenate([uv[[q for q in r if q>=0]] for r in fu]).ravel())
    o=bpy.data.objects.new(nome,me);bpy.context.scene.collection.objects.link(o)
    if mat:me.materials.append(mat)
    if w is not None:pesa(o,w)
    return o
def pesa(o,w):                                      # pesos de osso guardados como atributos
    for i in range(17):
        a=o.data.attributes.get('o%d'%i) or o.data.attributes.new('o%d'%i,'FLOAT','POINT');a.data.foreach_set('value',np.broadcast_to(w[i] if np.ndim(w)==1 else w[:,i],(len(o.data.vertices),)).astype(float).copy())
def pesos(o):
    w=np.zeros((len(o.data.vertices),17))
    for i in range(17):
        a=o.data.attributes.get('o%d'%i)
        if a:t=np.empty(len(w));a.data.foreach_get('value',t);w[:,i]=t
    return w
def aplica(o):
    d=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(d),preserve_all_data_layers=True,depsgraph=d);o.modifiers.clear();o.data=me;return o
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,b in k.items():setattr(m,a,b)
    return m
def vizinhos(me,n):
    e=np.empty(len(me.edges)*2,int);me.edges.foreach_get('vertices',e);e=e.reshape(-1,2);g=np.bincount(e.ravel(),minlength=n).clip(1)
    def media(v):s=np.zeros_like(v);np.add.at(s,e[:,0],v[e[:,1]]);np.add.at(s,e[:,1],v[e[:,0]]);return s/(g[:,None] if v.ndim>1 else g)
    return media
def normais(me):a=np.empty(len(me.vertices)*3);me.vertex_normals.foreach_get('vector',a);return g2(a.reshape(-1,3))
class Corpo:
    def __init__(s,arq,mat=None):
        d=np.load(arq);s.d=d;s.v=d['v'];s.f=d['f'];s.fu=d['fu'];s.uv=d['uv'];s.w=d['w'];s.j=d['j'];s.H=s.v[:,1].max()
        s.o=malha('corpo',s.v,s.f,mat,s.uv,s.fu,s.w);s.kd=kdtree.KDTree(len(s.v));[s.kd.insert(p,i) for i,p in enumerate(s.v)];s.kd.balance()
        s.bracos=s.w[:,5:11].sum(1);s.arv=s.arvore([s.o])
    def arvore(s,obs):
        P=[];F=[];n=0
        for o in obs:v=co(o.data);P+=v.tolist();F+=[[i+n for i in p.vertices] for p in o.data.polygons];n+=len(v)
        return bvhtree.BVHTree.FromPolygons(P,F)
    def peso(s,p,k=8):                              # pesos do corpo no ponto mais perto
        r=np.zeros((len(p),17))
        for i,q in enumerate(p):
            a=s.kd.find_n(q,k);z=np.array([1/(c+1e-3)**2 for _,_,c in a]);r[i]=(s.w[[c for _,c,_ in a]]*z[:,None]).sum(0)/z.sum()
        return r
def recorta(o,campo):                                # tira onde campo>0, com borda lisa
    bm=bmesh.new();bm.from_mesh(o.data);fv={v:campo(v.co.x,v.co.z,-v.co.y) for v in bm.verts};nov=set()
    for e in [e for e in bm.edges if fv[e.verts[0]]*fv[e.verts[1]]<0]:
        a,b=e.verts;t=fv[a]/(fv[a]-fv[b]);_,v=bmesh.utils.edge_split(e,a,min(.98,max(.02,t)));fv[v]=0;nov.add(v)
    for f in list(bm.faces):
        q=[v for v in f.verts if v in nov]
        if len(q)==2:
            try:bmesh.utils.face_split(f,q[0],q[1])
            except ValueError:pass
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if sum(fv[v] for v in f.verts)>1e-9],context='FACES');bm.to_mesh(o.data);bm.free()
def empurra(o,sobre,d=.005):                         # a peça de cima nunca fica dentro da de baixo
    p=co(o.data);T=Corpo.arvore(None,sobre)
    for i,q in enumerate(p):
        l,n,_,r=T.find_nearest(Vector(q),.04)
        if l and (Vector(q)-l).dot(n)<d:p[i]=np.array(l+n*d)
    poe(o.data,p)
def bordas(me):                                      # laços de borda, em ordem
    bm=bmesh.new();bm.from_mesh(me);viz={}
    for e in bm.edges:
        if e.is_boundary:a,b=[x.index for x in e.verts];viz.setdefault(a,[]).append(b);viz.setdefault(b,[]).append(a)
    bm.free();L=[];vis=set()
    for a in viz:
        if a in vis:continue
        l=[a];vis.add(a)
        while 1:
            n=[x for x in viz[l[-1]] if x not in vis]
            if not n:break
            l.append(n[0]);vis.add(n[0])
        if len(l)>12:L.append(l)
    return L
def alisa_borda(o,n=6):
    p=co(o.data)
    for l in bordas(o.data):
        for _ in range(n):p[l]=(np.roll(p[l],1,0)+np.roll(p[l],-1,0))*.25+p[l]*.5
    poe(o.data,p)
def laco(o,qual):                                    # pontos da borda escolhida, igualmente espaçados
    p=co(o.data);L=[p[l] for l in bordas(o.data)];l=max(L,key=lambda q:qual(q.mean(0)))
    for _ in range(10):l=(np.roll(l,1,0)+np.roll(l,-1,0))*.25+l*.5
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[l,l[:1]],axis=0),axis=1))];t=np.linspace(0,d[-1],73)[:-1];f=np.r_[l,l[:1]];return np.stack([np.interp(t,d,f[:,i]) for i in range(3)],1)
def pano(C,nome,sel,folga,mat,cortes=(),sub=1,lisa=6,fino=1,cresce=.07,preso=None,quadros=28,rigidez=.25,extra=None,grosso=.0035,colide=(),seed=0,une=.011,cauda=0,campo=None,cedo=1,grav=1.,pressao=0.,proprio=False):
    """tecido: recorta a pele, afasta, corta a barra reta e deixa a física fazer as dobras"""
    t0=time.time();v=C.v;m=sel(v,C.w);k=[i for i,q in enumerate(C.f) if all(m[a] for a in q if a>=0)];us=np.unique(C.f[k]);us=us[us>=0];mp=-np.ones(len(v),int);mp[us]=np.arange(len(us))
    f=np.where(C.f[k]>=0,mp[C.f[k]],-1);o=malha(nome,v[us],f,mat,C.uv,C.fu[k]);me=o.data;p=v[us].copy();viz=vizinhos(me,len(p))
    for _ in range(lisa):p=p*.4+viz(p)*.6
    poe(me,p);n=normais(me)
    for _ in range(3):n=n*.4+viz(n)*.6
    n/=np.linalg.norm(n,axis=1,keepdims=True);fo=np.array([folga(q) for q in p]) if callable(folga) else np.full(len(p),folga);q=p+n*fo[:,None]
    pe=C.w[us][:,11:17];le,ld=pe[:,:3].sum(1),pe[:,3:].sum(1);q[:,0]=np.where((le>ld)&(le>.3)&(p[:,0]>.012),np.maximum(q[:,0],.007),np.where((ld>le)&(ld>.3)&(p[:,0]<-.012),np.minimum(q[:,0],-.007),q[:,0])) # uma perna não invade a outra
    if extra:q=extra(q,p,n)
    poe(me,q)
    if lisa>8:empurra(o,[C.o],min(folga,.012) if not callable(folga) else .008)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=une);bm.to_mesh(me);bm.free();s=mod(o,'SUBSURF',levels=sub,render_levels=sub);aplica(o);me=o.data
    for c0,nn,cond in cortes:                        # barra: plano (ponto, normal para fora) e quem participa
        bm=bmesh.new();bm.from_mesh(me);ok=lambda e:cond(Vector((e.x,e.z,-e.y)));vs=[x for x in bm.verts if ok(x.co)];st=set(vs);es=[e for e in bm.edges if e.verts[0] in st and e.verts[1] in st];fs=[x for x in bm.faces if all(y in st for y in x.verts)];pb=lambda a:Vector((a[0],-a[2],a[1]))
        bmesh.ops.bisect_plane(bm,geom=vs+es+fs,plane_co=pb(c0),plane_no=pb(nn),clear_outer=True,dist=1e-5);bm.to_mesh(me);bm.free()
    bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table();soltos=[x for x in bm.verts if not x.link_faces];bmesh.ops.delete(bm,geom=soltos,context='VERTS');bm.to_mesh(me);bm.free()
    if campo:recorta(o,campo)
    if cauda:                                        # pano que desce reto abaixo do corte
        bm=bmesh.new();bm.from_mesh(me);l=bm.loops.layers.uv.active;ye=min(x.co.z for x in bm.verts);es=[e for e in bm.edges if e.is_boundary and all(x.co.z<ye+.012 for x in e.verts)];n_=max(1,round(cauda/.018))
        cx=sum((x.co for e in es for x in e.verts),Vector())/(2*len(es))
        for a in range(n_):
            r=bmesh.ops.extrude_edge_only(bm,edges=es);vs=[x for x in r['geom'] if isinstance(x,bmesh.types.BMVert)];nf=[x for x in r['geom'] if isinstance(x,bmesh.types.BMFace)];sv=set(vs)
            for f_ in nf:
                for lp in f_.loops:
                    viz_=[o_ for e in lp.vert.link_edges for o_ in [e.other_vert(lp.vert)] if (o_ not in sv)==(lp.vert in sv) and o_ in f_.verts]
                    base=lp.vert if lp.vert not in sv else (viz_ or [lp.vert])[0];ou=[q for q in base.link_loops if q.face is not f_ and q.face not in nf]
                    if ou:lp[l].uv=ou[0][l].uv+(Vector((0,-.018*.5)) if lp.vert in sv else Vector((0,0)))
            for x in vs:x.co.z-=cauda/n_;d=x.co-cx;d.z=0;x.co+=d.normalized()*.0015
            es=[x for x in r['geom'] if isinstance(x,bmesh.types.BMEdge) and x.is_boundary and all(y in sv for y in x.verts)]
        bm.to_mesh(me);bm.free()
    if quadros:
        p=co(me);rs=np.random.RandomState(seed);ps=preso(p) if preso else np.zeros(len(p));g=o.vertex_groups.new(name='p')
        for i in np.nonzero(ps>.01)[0]:g.add([int(i)],float(min(1,ps[i])),'REPLACE')
        poe(me,p+rs.normal(0,.0012,p.shape))
        for x in [C.o,*colide]:
            if not any(y.type=='COLLISION' for y in x.modifiers):mod(x,'COLLISION');x.collision.thickness_outer=.003;x.collision.cloth_friction=12
        c=mod(o,'CLOTH');t=c.settings;t.quality=4;t.mass=.25;t.air_damping=2;t.tension_stiffness=t.compression_stiffness=14;t.shear_stiffness=6;t.bending_stiffness=rigidez;t.bending_damping=.5;t.shrink_min=-cresce;t.effector_weights.gravity=grav
        if (ps>.01).any():t.vertex_group_mass='p'
        if pressao:t.use_pressure=True;t.uniform_pressure_force=pressao
        c.collision_settings.distance_min=.004;c.collision_settings.collision_quality=2;c.collision_settings.use_self_collision=proprio;c.collision_settings.self_distance_min=.003;c.point_cache.frame_end=quadros;sc=bpy.context.scene
        for q_ in range(1,quadros+1):sc.frame_set(q_)
        aplica(o);o.vertex_groups.clear();sc.frame_set(0);print(nome,'tecido %.0fs'%(time.time()-t0),flush=True)
        for x in [C.o,*colide]:x.modifiers.clear()
    if colide:empurra(o,colide)
    alisa_borda(o);C.__dict__.setdefault('laco',{})[nome]=laco(o,lambda c:c[1]) if bordas(o.data) else None
    if fino:mod(o,'SUBSURF',levels=fino,render_levels=fino,boundary_smooth='PRESERVE_CORNERS');aplica(o)
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));pesa(o,C.peso(co(o.data)))
    if grosso:s=mod(o,'SOLIDIFY',thickness=grosso,offset=1,use_rim=True);aplica(o)
    o['dobra']=1;print(nome,len(o.data.vertices),flush=True);return o
class Perfil:
    """superfície lisa em volta do corpo (ou da coxa, ou da cabeça): ponto = P(s, y, fora), com s = comprimento de arco a partir da frente"""
    def __init__(s,obs,centro,y0,y1,eixo=(0,1,0),frente=(0,0,1),filtro=None,ny=24,na=96,raio=.4,casco=True,lisa=2,cheio=False):
        s.u=np.array(eixo,float);s.u/=np.linalg.norm(s.u);z=np.array(frente,float);z-=s.u*(z@s.u);s.z=z/np.linalg.norm(z);s.x=np.cross(s.u,s.z);s.c=np.array(centro,float);s.Y=np.linspace(y0,y1,ny);s.A=np.linspace(-np.pi,np.pi,na+1);P=[]
        for o in obs:
            a=o if isinstance(o,np.ndarray) else co(o.data)
            if filtro is not None:a=a[filtro(a)]
            P.append(a)
        P=np.concatenate(P)-s.c;h=P@s.u;X=P@s.x;Z=P@s.z;dy=(y1-y0)/(ny-1);R=np.zeros((ny,na+1));dirs=np.stack([np.sin(s.A),np.cos(s.A)],1)
        for i,y in enumerate(s.Y):
            k=abs(h-y)<dy*.9+.004;q=np.stack([X[k],Z[k]],1);q=q[(q**2).sum(1)<raio**2]
            if len(q)<8 or cheio and (q@dirs.T).max(0).min()<.008:R[i]=np.nan;continue   # só metade do contorno: usa os vizinhos
            if casco:                                # contorno convexo: o tecido grosso não entra nas reentrâncias
                sup=(q@dirs.T).max(0);e=np.cos(s.A[:,None]-s.A[None]);e[e<.05]=np.nan;R[i]=np.nanmin(sup[None]/e,1)
            else:
                a=np.arctan2(q[:,0],q[:,1]);r=np.hypot(q[:,0],q[:,1]);R[i]=[r[np.abs(np.arctan2(np.sin(a-t),np.cos(a-t)))<.1].max(initial=np.nan) for t in s.A]
        for c in range(na+1):k=np.isnan(R[:,c]);R[k,c]=np.interp(s.Y[k],s.Y[~k],R[~k,c])
        for _ in range(lisa):R[1:-1]=(R[:-2]+2*R[1:-1]+R[2:])/4;t=R[:,:-1];t=(np.roll(t,1,1)+2*t+np.roll(t,-1,1))/4;R=np.concatenate([t,t[:,:1]],1)
        s.R=R;m=R[ny//2];p=np.stack([m*np.sin(s.A),m*np.cos(s.A)],1);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s.S=d-np.interp(0,s.A,d);s.meia=s.S[-1]
    def r(s,a,y):
        i=np.interp(y,s.Y,np.arange(len(s.Y)));i0=np.floor(i).astype(int).clip(0,len(s.Y)-2);t=(i-i0);b=np.interp(a,s.A,np.arange(len(s.A)));b0=np.floor(b).astype(int).clip(0,len(s.A)-2);q=b-b0;R=s.R
        return (R[i0,b0]*(1-t)*(1-q)+R[i0+1,b0]*t*(1-q)+R[i0,b0+1]*(1-t)*q+R[i0+1,b0+1]*t*q)
    def ang(s,S):L=s.S[-1]-s.S[0];return np.interp((np.asarray(S)-s.S[0])%L+s.S[0],s.S,s.A)
    def __call__(s,S,y,f=0):
        S,y,f=np.broadcast_arrays(*[np.asarray(q,float) for q in(S,y,f)]);a=s.ang(S);r=s.r(a,y)+f;return s.c+y[...,None]*s.u+(r*np.sin(a))[...,None]*s.x+(r*np.cos(a))[...,None]*s.z
def bloco(w,h,d,chanfro=.004,nx=None,ny=None,passo=.012,seg=2):
    """caixa arredondada em espaço plano: x em ±w/2, y em ±h/2, z de 0 a d, com malha para poder curvar"""
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);c=min(chanfro,w*.45,h*.45,d*.49)
    for v in bm.verts:v.co=Vector((v.co.x*w,v.co.y*h,(v.co.z+.5)*d))
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=c,segments=seg,profile=.5,affect='EDGES')
    for ax,t in((0,w),(1,h)):
        n=int(t/passo)
        for i in range(1,n):
            no=Vector((1,0,0)) if ax==0 else Vector((0,1,0));bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=no*(-t/2+t*i/n),plane_no=no)
    v=np.array([x.co[:] for x in bm.verts]);bm.verts.index_update();f=[[x.index for x in q.verts] for q in bm.faces];bm.free();return v,f
def junta(nome,Ps,mat,w=None):                      # várias malhas (v,f) num objeto só
    V=[];F=[];n=0
    for v,f in Ps:V.append(np.asarray(v));F+=[[i+n for i in q] for q in f];n+=len(v)
    return malha(nome,np.concatenate(V),F,mat,w=w)
def chapa(poly,d,chanfro=.005,passo=.014,seg=2):
    """contorno plano com espessura, chanfrado e dividido para curvar"""
    bm=bmesh.new();vs=[bm.verts.new((x,y,0)) for x,y in poly];f=bm.faces.new(vs);r=bmesh.ops.extrude_face_region(bm,geom=[f]);[setattr(x.co,'z',d) for x in r['geom'] if isinstance(x,bmesh.types.BMVert)];bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    ed=bm.edges[:] if len(poly)<=10 else [e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6]
    bmesh.ops.bevel(bm,geom=ed,offset=min(chanfro,d*.45),segments=seg,profile=.5,affect='EDGES',clamp_overlap=True);P=np.array(poly)
    for ax in(0,1):
        a,b=P[:,ax].min(),P[:,ax].max();n=int((b-a)/passo)
        for i in range(1,n):no=Vector((1,0,0)) if ax==0 else Vector((0,1,0));bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=no*(a+(b-a)*i/n),plane_no=no)
    v=np.array([x.co[:] for x in bm.verts]);bm.verts.index_update();f=[[x.index for x in q.verts] for q in bm.faces];bm.free();return v,f
def redondo(w,h,r,n=5):                              # retângulo de cantos redondos
    a=np.linspace(0,np.pi/2,n);return [(sx*(w/2-r)+r*np.cos(t+o),sy*(h/2-r)+r*np.sin(t+o)) for sx,sy,o in((1,1,0),(-1,1,np.pi/2),(-1,-1,np.pi),(1,-1,3*np.pi/2)) for t in a]
def moldada(P,peca,s=0,y=0,fora=0,gira=0,curva=1):  # leva a peça plana para a superfície do perfil
    v,f=peca;v=v.copy()
    if gira:c,q=math.cos(gira),math.sin(gira);v[:,:2]=v[:,:2]@np.array([[c,q],[-q,c]])
    if curva>=1:return P(s+v[:,0],y+v[:,1],fora+v[:,2]),f
    o=P(s,y,fora);e=.01;tx=P(s+e,y,fora)-P(s-e,y,fora);tx/=np.linalg.norm(tx);ty=P(s,y+e,fora)-P(s,y-e,fora);ty-=tx*(ty@tx);ty/=np.linalg.norm(ty);n=np.cross(tx,ty);r=o+v[:,:1]*tx+v[:,1:2]*ty+v[:,2:]*n
    return r if curva==0 and False else (r*(1-curva)+P(s+v[:,0],y+v[:,1],fora+v[:,2])*curva),f
def tubo(pts,r,seg=8,fecha=False):                  # cordão por uma lista de pontos
    p=np.asarray(pts,float);n=len(p);t=np.gradient(p,axis=0) if not fecha else np.roll(p,-1,0)-np.roll(p,1,0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9;a=np.cross(t,[0,1,.01]);k=np.linalg.norm(a,axis=1)<.15;a[k]=np.cross(t[k],[1,0,0]);a/=np.linalg.norm(a,axis=1,keepdims=True);b=np.cross(t,a);r=np.broadcast_to(np.asarray(r,float),(n,));q=np.arange(seg)*2*np.pi/seg
    v=(p[:,None]+r[:,None,None]*(np.cos(q)[None,:,None]*a[:,None]+np.sin(q)[None,:,None]*b[:,None])).reshape(-1,3);f=[[i*seg+j,i*seg+(j+1)%seg,((i+1)%n)*seg+(j+1)%seg,((i+1)%n)*seg+j] for i in range(n if fecha else n-1) for j in range(seg)]
    if not fecha:f+=[list(range(seg))[::-1],[(n-1)*seg+j for j in range(seg)]]
    return v,f
def grade(P,volta=False,tampa=False):               # matriz de pontos (n,m,3) vira malha
    n,m=P.shape[:2];f=[[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j] for i in range(n-1) for j in range(m if volta else m-1)];return P.reshape(-1,3),f
