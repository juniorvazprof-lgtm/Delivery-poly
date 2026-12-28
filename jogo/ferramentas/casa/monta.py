# junta planta e moveis, prepara UVs, luz e materiais; modo 'ver' tira fotos, modo 'assar' grava as luzes
import bpy,sys,os,json,time;sys.path.insert(0,'.');import numpy as np,planta as pl,moveis as mv
from mathutils import Vector,Matrix
from math import radians,sin,cos,pi
ARG=sys.argv[sys.argv.index('--')+1:];T0=time.time();D=os.getcwd();LM=2048;log=lambda *a:print('@@',*a,round(time.time()-T0),'s',flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;B=lambda p:np.stack([p[...,0],-p[...,2],p[...,1]],-1)
# ---- materiais da casa: textura, tinta (linear), aspereza
MAT={'taco':('herringbone_parquet',(.62,.52,.45),.42),'tabua':('old_wooden_floor_02',(1.25,1.15,1.05),.45),'ladrilho':('interior_tiles',(.85,.82,.78),.35),'xadrez':('floor_tiles_06',(.9,.9,.9),.35),'cimento':('grey_tiles',(.95,.98,1.05),.7),
'tinta':('painted_plaster_wall',(1.12,1.10,1.0),.85),'ocre':('yellow_plaster',(1.5,1.55,1.95),.85),'bege':('beige_wall_001',(1.35,1.32,1.28),.9),'azul':('blue_plaster_wall',(.95,.92,.80),.85),'azulejo':('long_white_tiles',(.95,.97,.95),.3),'branca':('white_plaster_02',(1.2,1.2,1.15),.9),'teto':('white_plaster_02',(1.7,1.7,1.68),.95),
'fora':('yellow_plaster',(1.25,1.1,.95),.9),'muro':('damaged_plaster',(.95,.92,.88),.95),'grama':('leafy_grass',(.55,.62,.45),1.),'calcada':('concrete_pavement',(.95,.95,.93),.9),'madeira':('dark_wood',(.85,.80,.72),.5),'branco':('painted_plaster_wall',(1.25,1.25,1.2),.55),'telha':('clay_roof_tiles_02',(1,.9,.85),.9),
'granito':('granite_tile',(.9,.9,.95),.3),'tapete':('dirty_carpet',(.9,.55,.45),1.),'armario':('wood_table_001',(1.6,1.5,1.4),.5),'metal':('white_plaster_02',(.28,.30,.30),.5)}
NM=list(MAT)
def mat(n,img,tin,uvn,alfa=False):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=img;u=t.nodes.new('ShaderNodeUVMap');u.uv_map=uvn;t.links.new(u.outputs[0],i.inputs[0]);x=t.nodes.new('ShaderNodeVectorMath');x.operation='MULTIPLY';x.inputs[1].default_value=tin
    t.links.new(i.outputs[0],x.inputs[0]);t.links.new(x.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.7;b.inputs['Specular IOR Level'].default_value=.2
    if alfa:t.links.new(i.outputs[1],b.inputs['Alpha'])
    return m
# ---- casa: um quad por face, UV de textura e UV de luz empacotada em prateleiras
faces=[([p,p+u,p+u+v,p+v],np.linalg.norm(u),np.linalg.norm(v),mt,d) for p,u,v,mt,d in pl.Q]
for a,b,c,s in pl.TRI:q=[b,a,c] if s>0 else [a,b,c];faces.append((q,np.linalg.norm(b-a),c[1]-a[1],'fora',8))
def empacota(k):
    it=[]
    for i,(q,w,h,mt,d) in enumerate(faces):W,H=max(1,w*d*k),max(1,h*d*k);r=H>W;W,H=(H,W) if r else(W,H);it.append((int(np.ceil(H))+5,int(np.ceil(W))+5,i,r,W,H))
    it.sort(key=lambda a:(-a[0],-a[1]));out={};pr=[];y=0
    for H,W,i,r,rw,rh in it:
        for s in pr:
            if s[1]>=H and s[2]+W<=LM and H>s[1]*.5:out[i]=(s[2]+2.5,s[0]+2.5,r,rw,rh);s[2]+=W;break
        else:
            if y+H>LM or W>LM:return None
            pr.append([y,H,W]);out[i]=(2.5,y+2.5,r,rw,rh);y+=H
    return out
k=2.
while (E:=empacota(k)) is None:k*=.985
log('densidade x%.2f'%k,len(faces))
V=[];UV=[];UL=[];MI=[];NF=[]
for i,(q,w,h,mt,d) in enumerate(faces):
    x,y,r,W,H=E[i];tile=pl.TILE[mt];u=(q[1]-q[0]);u=u/np.linalg.norm(u);n=np.cross(q[1]-q[0],q[2]-q[0]);n/=np.linalg.norm(n);v=np.cross(n,u)
    lado_=h>w and mt=='madeira'
    if mt=='tapete':tu=[(0,0),(1,0),(1,1),(0,1)]
    else:tu=[((p@v)/tile,(p@u)/tile) if lado_ else((p@u)/tile,(p@v)/tile) for p in q]
    m0=np.floor(np.min(tu,0));o=[(0,0),(1,0),(1,1),(0,1)] if len(q)==4 else [(0,0),(1,0),(.5,1)]
    for p,t,(a,b) in zip(q,tu,o):
        V.append(p);UV.append((t[0]-m0[0],t[1]-m0[1]));a,b=(b,a) if r else(a,b);UL.append(((x+a*W)/LM,(y+b*H)/LM));NF.append(n)
    MI.append((len(q),NM.index(mt)))
V=np.array(V);me=bpy.data.meshes.new('casa');ix=[];k0=0
for c,_ in MI:ix.append(list(range(k0,k0+c)));k0+=c
me.from_pydata([tuple(p) for p in B(V)],[],ix)
for n,a in(('uv',UV),('lm',UL)):me.uv_layers.new(name=n).data.foreach_set('uv',np.array(a,np.float32).ravel())
img={}
def abre(f,cor=True):
    if f not in img:img[f]=bpy.data.images.load(f'{D}/ph/tex/{f}');img[f].colorspace_settings.name='sRGB' if cor else 'Non-Color'
    return img[f]
for n in NM:me.materials.append(mat(n,abre(MAT[n][0]+'-d.jpg'),MAT[n][1],'uv'))
me.polygons.foreach_set('material_index',[m for _,m in MI]);casa=bpy.data.objects.new('casa',me);S.collection.objects.link(casa)
# ---- moveis: atlas 2048 e malhas simplificadas
AT=2048;cor=np.zeros((AT,AT,4),np.float32);cor[...,3]=1;nor=np.zeros((AT,AT,4),np.float32);nor[...]=(.5,.5,1,.75);pos_={}
def leva(t):                                                               # lugar livre em blocos de potencia de 2
    for y in range(0,AT,t):
        for x in range(0,AT,t):
            if all(x>=a+c or a>=x+t or y>=b+c or b>=y+t for a,b,c in pos_.values()):return x,y
def pix(im,t):
    c=im.copy();c.scale(t,t);a=np.empty(t*t*4,np.float32);c.pixels.foreach_get(a);bpy.data.images.remove(c);return a.reshape(t,t,4)
def imagem_de(m,tipo):
    if not m.node_tree:return None
    b=[x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'];
    if not b:return None
    f=[(b[0].inputs[{'d':'Base Color','n':'Normal','r':'Roughness'}[tipo]])];vis=0
    while f and vis<30:
        s=f.pop();vis+=1
        for l in s.links:
            if l.from_node.type=='TEX_IMAGE':return l.from_node.image
            f+=[i for i in l.from_node.inputs if i.is_linked]
MOD={}
for n,(tri,tam) in sorted(mv.T.items(),key=lambda a:-a[1][1]):
    antes=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{D}/ph/mod/{n}/m.gltf');novos=[o for o in bpy.data.objects if o not in antes];ms=[o for o in novos if o.type=='MESH'];bpy.context.view_layer.update()
    for o in ms:
        w=o.matrix_world.copy();o.parent=None;o.data=o.data.copy();o.data.transform(w);o.matrix_world=Matrix()
        if w.determinant()<0:o.data.flip_normals()
    bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in ms];o=ms[0];bpy.context.view_layer.objects.active=o
    if len(ms)>1:bpy.ops.object.join()
    for x in novos:
        try:
            if x!=o:bpy.data.objects.remove(x)
        except ReferenceError:pass
    import bmesh;bm=bmesh.new();bm.from_mesh(o.data);mt_=[m.name for m in o.data.materials];kill=[f for f in bm.faces if ('glass' in mt_[f.material_index] and n!='modern_ceiling_lamp_01') or(n=='metal_trash_can' and f.calc_center_median().x<.1)]
    bmesh.ops.delete(bm,geom=kill,context='FACES');bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();nt=len(o.data.polygons)
    if nt>tri:
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;m=o.modifiers.new('d','DECIMATE');m.ratio=tri/nt;bpy.ops.object.modifier_apply(modifier='d')
    uv=o.data.uv_layers[0].data;a=np.empty(len(uv)*2,np.float32);uv.foreach_get('uv',a);a=a.reshape(-1,2).clip(0,1);usados=sorted({p.material_index for p in o.data.polygons})
    for z,mi in enumerate(usados):
        m=o.data.materials[mi];t=tam if z==0 or n=='vintage_suitcase' or 'canvas' in m.name or 'artwork' in m.name else max(64,tam//4);x,y=leva(t);pos_[n,mi]=(x,y,t);im=imagem_de(m,'d')
        if im:c=pix(im,t);cor[y:y+t,x:x+t]=c
        else:
            b=[q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0].inputs['Base Color'].default_value;cor[y:y+t,x:x+t]=[*(np.array(b[:3])**(1/2.2)),1]
        if n!='potted_plant_04':cor[y:y+t,x:x+t,3]=1
        im=imagem_de(m,'n');
        if im:nor[y:y+t,x:x+t,:3]=pix(im,t)[...,:3]
        im=imagem_de(m,'r');nor[y:y+t,x:x+t,3]=pix(im,t)[...,1] if im else .6
        for p in o.data.polygons:
            if p.material_index==mi:
                l=list(p.loop_indices);a[l]=(a[l]*(t-3)+1.5+np.array([x,y]))/AT
    f=np.array([[*p.vertices] for p in o.data.polygons]);v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);o.data.calc_normals_split();ln=np.empty(len(o.data.loops)*3,np.float32);o.data.loops.foreach_get('normal',ln)
    MOD[n]=(np.stack([v[:,0],v[:,2],-v[:,1]],1)[f.ravel()],a,(lambda q:np.stack([q[:,0],q[:,2],-q[:,1]],1))(ln.reshape(-1,3)));bpy.data.objects.remove(o)
def lisa(nome,c,r=.5,t=32):
    x,y=leva(t);pos_[nome]=(x,y,t);cor[y:y+t,x:x+t]=[*c,1];nor[y:y+t,x:x+t]=(.5,.5,1,r);return np.array([(x+t/2)/AT,(y+t/2)/AT])
log('moveis lidos',len(pos_))
P3=[];U3=[];N3=[];INFO=[]
def poe(p,u,n):P3.append(p);U3.append(u);N3.append(n)
for n,x,z,g,y,e,c in mv.P:
    p,u,nn=MOD[n];g=radians(g);R=np.array([[cos(g),0,sin(g)],[0,1,0],[-sin(g),0,cos(g)]]);q=p*e
    if n=='metal_trash_can':q=q-[q[:,0].mean(),0,0]
    q=q@R.T+[x,y,z];poe(q,u,nn@R.T)
    if c:
        a,b=q.min(0),q.max(0)
        if c=='mesa':pl.col(a[0]+.04,b[0]-.04,.3,b[1]-.06,a[2]+.04,b[2]-.04,'vazado');pl.col(a[0],b[0],b[1]-.06,b[1],a[2],b[2],'madeira')
        elif n=='GothicBed_01':pl.col(a[0]+.05,b[0]-.05,0,.62,a[2]+.05,b[2]-.05,c);pl.col(a[0],b[0],0,1.3,a[2],a[2]+.1,'madeira')
        else:pl.col(a[0]+.02,b[0]-.02,max(0,a[1]),b[1]-.04,a[2]+.02,b[2]-.02,c)
# pecas proprias: grades, cortinas, vaso sanitario, box, varao
FERRO=lisa('ferro',(.13,.13,.13),.6);LOUCA=lisa('louca',(.86,.86,.83),.25);PANO=lisa('pano',(.62,.54,.42),1.);PANO2=lisa('pano2',(.36,.40,.42),1.)
def malha(p,f,u):                                                          # normais suaves
    p=np.array(p,float);f=np.array(f);n=np.zeros_like(p);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    for i in range(3):np.add.at(n,f[:,i],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;poe(p[f.ravel()],np.tile(u,(f.size,1)),n[f.ravel()])
def tubo(a,b,r,u,l=5):
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);s=np.cross(d,[.3,.9,.2]);s/=np.linalg.norm(s);t=np.cross(d,s);c=[a*(1-k)+b*k+r*(cos(j*2*pi/l)*s+sin(j*2*pi/l)*t) for k in(0,.5,1) for j in range(l)];f=[]
    for k in(0,1):
        for j in range(l):q=(j+1)%l;f+=[(k*l+j,k*l+q,k*l+l+q),(k*l+j,k*l+l+q,k*l+l+j)]
    malha(c,f,u)
for eixo,f,a,b,y0,y1 in pl.GRADE:
    P=(lambda s,y:(s,y,f)) if eixo=='x' else(lambda s,y:(f,y,s));n=max(3,int((b-a)/.13))
    for i in range(n+1):s=a+(b-a)*i/n;tubo(P(s,y0-.02),P(s,y1+.02),.007,FERRO,4)
    for y in(y0+.1,(y0+y1)/2,y1-.1):tubo(P(a-.03,y),P(b+.03,y),.009,FERRO,4)
def cortina(eixo,f,n,a,b,y0,y1,u):                                         # pano franzido
    nx=int((b-a)*42);ny=9;p=[];F=[];rs=np.random.RandomState(int(abs(a*100)))
    for j in range(ny):
        for i in range(nx+1):
            s=a+(b-a)*i/nx;q=j/(ny-1);am=.012+.024*(1-q);d=.085+am*sin(i*1.05+.5*sin(i*.33+a*9))+.008*sin(i*.4+j);y=y0+(y1-y0)*q;p.append((s,y,f+n*d) if eixo=='x' else(f+n*d,y,s))
    for j in range(ny-1):
        for i in range(nx):k=j*(nx+1)+i;q=[(k,k+1,k+nx+2),(k,k+nx+2,k+nx+1)];F+=q+[(a_,c_,b_) for a_,b_,c_ in q]
    m=len(p);p=p+p;F=[(x+m if z%4>1 else x,y+m if z%4>1 else y,w+m if z%4>1 else w) for z,(x,y,w) in enumerate(F)];malha(p,F,u)
for eixo,f,n,c,l,u in(('x',3.92,-1,-4.9,2.,PANO),('z',-6.92,1,1.5,2.,PANO),('x',-6.92,1,-4.6,1.8,PANO2),('z',-6.92,1,-4.9,1.4,PANO2),('x',-6.92,1,2.2,1.6,PANO2)):
    for a,b in((c-l/2-.24,c-l/2+.2),(c+l/2-.2,c+l/2+.24)):cortina(eixo,f,n,a,b,.55 if f>0 and eixo=='x' else .35,2.24,u)
    q=(lambda s:(s,2.26,f+n*.085)) if eixo=='x' else(lambda s:(f+n*.085,2.26,s));tubo(q(c-l/2-.32),q(c+l/2+.32),.013,FERRO,6)
def gira(perfil,cx,cz,ex,ez,u,l=20,dz=0):                                  # torno eliptico
    p=[];F=[]
    for r,y,o in perfil:
        for j in range(l):a=j*2*pi/l;p.append((cx+r*ex*cos(a)+o,y,cz-r*ez*sin(a)))
    for k in range(len(perfil)-1):
        for j in range(l):q=(j+1)%l;F+=[(k*l+j,k*l+q,k*l+l+q),(k*l+j,k*l+l+q,k*l+l+j)]
    malha(p,F,u)
tx=.10;gira([(.55,0,.06),(.52,.12,.06),(.62,.24,.03),(.95,.36,0),(1,.40,0),(1,.425,0),(.96,.44,0),(.2,.445,0),(.001,.445,0)],tx-.12,-4.55,.24,.19,LOUCA)
def bloco(x0,x1,y0,y1,z0,z1,u,r=.02):
    c=np.array([(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]);q=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    for a,b,c_,d in q:malha(c[[a,b,c_,d]],[(0,1,2),(0,2,3)],u)
bloco(.20,.41,.38,.80,-4.77,-4.33,LOUCA);bloco(.19,.42,.80,.83,-4.78,-4.32,LOUCA);pl.col(-.24,.42,0,.8,-4.77,-4.33,'concreto')
gira([(.001,.80,0),(.75,.845,0),(1,.90,0),(1.02,.905,0),(1.0,.91,0),(.9,.88,0),(.5,.85,0),(.001,.845,0)],-1.65,-4.65,.17,.23,LOUCA)   # cuba
tubo((-1.86,.84,-4.65),(-1.86,1.06,-4.65),.012,FERRO,6);tubo((-1.86,1.05,-4.65),(-1.72,1.03,-4.65),.011,FERRO,6);tubo((-1.9,2.0,-5.96),(.4,2.0,-5.96),.014,FERRO,6);cortina('x',-6.02,1,-1.85,-1.0,.1,1.98,LOUCA)
P3=np.concatenate(P3);U3=np.concatenate(U3);N3=np.concatenate(N3)
fc=np.cross(P3[1::3]-P3[::3],P3[2::3]-P3[::3]);ruim=(fc*(N3[::3]+N3[1::3]+N3[2::3])).sum(1)<0;log('faces viradas',int(ruim.sum()),'de',len(fc))
mm=bpy.data.meshes.new('mob');mm.from_pydata([tuple(p) for p in B(P3)],[],np.arange(len(P3)).reshape(-1,3).tolist());mm.uv_layers.new(name='uv').data.foreach_set('uv',U3.astype(np.float32).ravel());mm.polygons.foreach_set('use_smooth',[True]*len(mm.polygons))
mm.use_auto_smooth=True;mm.normals_split_custom_set([tuple(n) for n in B(N3)])
def guarda(a,n,cs,arq):
    i=bpy.data.images.new(n,AT,AT,alpha=True);i.colorspace_settings.name=cs;i.alpha_mode='CHANNEL_PACKED';i.pixels.foreach_set(a.ravel());i.filepath_raw=f'{D}/out/{arq}.png';i.file_format='PNG';i.save();return i
ia=guarda(cor,'cor','sRGB','atlas-c');guarda(nor,'nor','Non-Color','atlas-n');mm.materials.append(mat('mob',ia,(1,1,1),'uv',True));mob=bpy.data.objects.new('mob',mm);S.collection.objects.link(mob);log('moveis',len(P3)//3,'tri')
np.savez('out/malhas.npz',v=V,uv=np.array(UV),ul=np.array(UL),nf=np.array(NF),mi=np.array(MI),p3=P3,u3=U3,n3=N3);json.dump({'caixas':[[*map(lambda q:round(float(q),3),a+b),t] for a,b,t in pl.COL],'mat':{n:[*MAT[n]] for n in NM},'vidro':pl.VIDRO},open('out/dados.json','w'),default=float)
# ---- luz: sol baixo da tarde entrando pela frente e pela esquerda, ceu azulado, lampadas quentes
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');rp=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[2],rp.inputs[0]);nt.links.new(rp.outputs[0],bg.inputs[0]);rp.color_ramp.elements[0].color=(1.,.86,.70,1);rp.color_ramp.elements[1].color=(.42,.56,.80,1);rp.color_ramp.elements[1].position=.55;bg.inputs[1].default_value=2.6
sol=bpy.data.lights.new('sol','SUN');sol.energy=7.5;sol.angle=.012;sol.color=(1,.80,.58);so=bpy.data.objects.new('sol',sol);SOL=np.array([.62,-.60,-.95]);SOL/=np.linalg.norm(SOL);so.rotation_euler=Vector(B(SOL)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(so)
for (x,y,z),en in zip(pl.LUZES+[(3.3,2.62,-5.0)],(15,38,24,20,30,24,9)):
    if not en:continue
    l=bpy.data.lights.new('l','POINT');l.energy=en;l.color=(1,.72,.42);l.shadow_soft_size=.09;o=bpy.data.objects.new('l',l);o.location=B(np.array([x,y-.14 if y>2.6 else y-.32,z]));S.collection.objects.link(o)
S.render.engine='CYCLES';S.cycles.use_denoising=False;S.cycles.max_bounces=7;S.cycles.diffuse_bounces=6;S.cycles.caustics_reflective=S.cycles.caustics_refractive=False;S.cycles.sample_clamp_indirect=6
if ARG[0]=='ver':
    VIS={'frente':((-1.25,1.6,10.8),(-1,1.5,3)),'sala':((-.2,1.6,.0),(-5,1.0,3.2)),'sala2':((-6.2,1.6,3.5),(-1,1.1,-.8)),'cozinha':((1.0,1.6,-.4),(5,1.,3)),'corredor':((6.6,1.6,-1.8),(-6,1.2,-1.8)),'quarto1':((-2.6,1.6,-3.1),(-5.5,.8,-6)),'banheiro':((-.6,1.6,-2.9),(-.9,1.,-6)),'quarto2':((1.6,1.6,-3.),(2.6,.9,-6)),'despejo':((5.2,1.6,-3.0),(5.4,1.,-6.5)),'fundos':((9.5,1.6,-9.8),(0,1.6,-7)),'planta':None}
    for n in ARG[1].split(','):
        cd=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',cd);S.collection.objects.link(o);S.camera=o;S.cycles.samples=24;S.render.resolution_x,S.render.resolution_y=640,400;cd.sensor_width=36;cd.lens=17
        if VIS[n] is None:cd.type='ORTHO';cd.ortho_scale=16;o.location=(0,1.5,2.5);cd.clip_start=.02;S.render.resolution_y=560
        else:a,b=[Vector(B(np.array(q))) for q in VIS[n]];o.location=a;o.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler()
        S.view_settings.view_transform='Filmic';S.view_settings.exposure=1.0 if n not in('frente','fundos') else -.4;S.render.filepath=f'{D}/out/r_{n}.png';bpy.ops.render.render(write_still=True);log(n)
else:
    exec(open('assa.py').read())
