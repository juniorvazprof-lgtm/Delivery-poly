# junta planta e moveis, prepara UVs, luz e materiais; modo 'ver' tira fotos, modo 'assar' grava as luzes
import bpy,sys,os,json,time;sys.path.insert(0,'.');import numpy as np,planta as pl,moveis as mv
from mathutils import Vector,Matrix
from math import radians,sin,cos,pi
ARG=sys.argv[sys.argv.index('--')+1:];T0=time.time();D=os.getcwd();LM=3072;log=lambda *a:print('@@',*a,round(time.time()-T0),'s',flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;B=lambda p:np.stack([p[...,0],-p[...,2],p[...,1]],-1)
# ---- materiais da casa: textura, tinta (linear), aspereza
PT=lambda c,r=.85:('painted_plaster_wall',c,r)
MAT={'asfalto':('asphalt_02',(.62,.62,.64),.92),'calcada':('concrete_pavement',(.92,.91,.88),.9),'cimento':('concrete_floor_worn_001',(1.25,1.22,1.16),.75),'piso':('interior_tiles',(.85,.82,.78),.35),'xadrez':('floor_tiles_06',(.9,.9,.9),.35),'saibro':('red_laterite_soil_stones',(1.75,1.55,1.3),1.),
'azulejo':('long_white_tiles',(.95,.97,.95),.3),'tinta':PT((1.12,1.10,1.0)),'tijolo':('tijolo_baiano',(.95,.88,.82),.95),'reboco':('grey_plaster_03',(1.15,1.12,1.08),.95),'concreto':('concrete_wall_008',(1.15,1.12,1.08),.9),'azul':('blue_plaster_weathered',(.72,.98,1.15),.9),'rosa':PT((1.15,.55,.52)),'verde':PT((.50,.92,.62)),'amarelo':('yellow_plaster',(1.45,1.15,.62),.9),'laranja':('red_plaster_weathered',(1.6,1.05,.75),.9),'branco':PT((1.3,1.3,1.24)),'caixilho':PT((1.25,1.27,1.28),.45),
'aco':('painted_metal_shutter',(.85,.85,.83),.55),'ferrugem':('rusted_shutter',(1.1,1.05,1.),.8),'zinco':('worn_corrugated_iron',(.85,.85,.85),.6),'telha':('corrugated_iron_02',(.95,.92,.88),.9),'madeira':('dark_wood',(.95,.88,.8),.6),'teto':('white_plaster_02',(1.5,1.5,1.48),.95),'metal':('white_plaster_02',(.16,.18,.20),.35),'lona':('denim_fabric',(4.6,.75,.5),1.),'lona2':('denim_fabric',(1.1,2.2,3.),1.),'granito':('granite_tile',(.9,.9,.95),.3),'grama':('leafy_grass',(.40,.55,.30),1.),'placas':('placas',(1.05,1.05,1.05),.7)}
NM=list(MAT)
def mat(n,img,tin,uvn,alfa=False):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=img;u=t.nodes.new('ShaderNodeUVMap');u.uv_map=uvn;t.links.new(u.outputs[0],i.inputs[0]);x=t.nodes.new('ShaderNodeVectorMath');x.operation='MULTIPLY';x.inputs[1].default_value=tin
    t.links.new(i.outputs[0],x.inputs[0]);t.links.new(x.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.7;b.inputs['Specular IOR Level'].default_value=.2
    if alfa:t.links.new(i.outputs[1],b.inputs['Alpha'])
    return m
# ---- casa: um quad por face, UV de textura e UV de luz empacotada em prateleiras
faces=[([p,p+u,p+u+v,p+v],np.linalg.norm(u),np.linalg.norm(v),mt,d) for p,u,v,mt,d,_ in pl.Q];EU=[q[5] for q in pl.Q]+[None]*len(pl.TRI)
for a,b,c,s,mt in pl.TRI:q=[b,a,c] if s>0 else [a,b,c];faces.append((q,np.linalg.norm(b-a),c[1]-a[1],mt,6))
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
    lado_=(h>w and mt=='madeira') or (mt=='zinco' and abs(n[1])<.3 and False)
    tu=[((p@v)/tile,(p@u)/tile) if lado_ else((p@u)/tile,(p@v)/tile) for p in q]
    if EU[i]:a,b,c,d_=EU[i];tu=[(a,b),(c,b),(c,d_),(a,d_)]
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
    import bmesh;bm=bmesh.new();bm.from_mesh(o.data);mt_=[m.name for m in o.data.materials];kill=[f for f in bm.faces if ('glass' in mt_[f.material_index] and n!='modern_ceiling_lamp_01') or(n=='metal_trash_can' and f.calc_center_median().x<.1) or(n=='exterior_aircon_unit' and f.calc_center_median().x>0)]
    bmesh.ops.delete(bm,geom=kill,context='FACES');bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();nt=len(o.data.polygons)
    if nt>tri:
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;m=o.modifiers.new('d','DECIMATE');m.ratio=tri/nt;bpy.ops.object.modifier_apply(modifier='d')
    uv=o.data.uv_layers[0].data;a=np.empty(len(uv)*2,np.float32);uv.foreach_get('uv',a);a=a.reshape(-1,2).clip(0,1);usados=sorted({p.material_index for p in o.data.polygons})
    for z,mi in enumerate(usados):
        m=o.data.materials[mi];t=tam if z==0 or n=='vintage_suitcase' or 'canvas' in m.name or 'artwork' in m.name or n in('exterior_aircon_unit','covered_car') else max(64,tam//4);x,y=leva(t);pos_[n,mi]=(x,y,t);im=imagem_de(m,'d')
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
    if n in('metal_trash_can','exterior_aircon_unit'):q=q-[q[:,0].mean(),0,0]
    q=q@R.T+[x,y+(pl.chao(x,z) or 0) if y<50 else y-100,z];poe(q,u,nn@R.T)
    if c:
        a,b=q.min(0),q.max(0)
        if c=='mesa':pl.col(a[0]+.04,b[0]-.04,a[1]+.3,b[1]-.06,a[2]+.04,b[2]-.04,'vazado');pl.col(a[0],b[0],b[1]-.06,b[1],a[2],b[2],'madeira')
        elif n=='GothicBed_01':pl.col(a[0]+.05,b[0]-.05,a[1],a[1]+.62,a[2]+.05,b[2]-.05,c)
        elif c=='pilha':pl.col(a[0],b[0],a[1],a[1]+.8,a[2],b[2],'espuma')
        else:pl.col(a[0]+.02,b[0]-.02,a[1],b[1]-.04,a[2]+.02,b[2]-.02,c)
# pecas proprias: grades, cortinas, vaso sanitario, box, varao
FERRO=lisa('ferro',(.13,.13,.13),.6);CONC=lisa('conc',(.52,.51,.48),.9);AZ=lisa('caixa',(.10,.28,.62),.45);FRUTA=[lisa('f%d'%i,c,.5) for i,c in enumerate(((.93,.50,.09),(.42,.62,.16),(.80,.14,.09),(.95,.78,.18)))];BAND=[lisa('b%d'%i,c,.9) for i,c in enumerate(((.85,.16,.12),(.96,.80,.15),(.14,.42,.78),(.15,.60,.30)))];GARR=[lisa('g%d'%i,c,.2) for i,c in enumerate(((.25,.13,.05),(.08,.25,.10),(.72,.70,.62)))]
def malha(p,f,u):                                                          # normais suaves
    p=np.array(p,float);f=np.array(f);n=np.zeros_like(p);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    for i in range(3):np.add.at(n,f[:,i],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;poe(p[f.ravel()],np.tile(u,(f.size,1)),n[f.ravel()])
def tubo(a,b,r,u,l=5):
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);s=np.cross(d,[.3,.9,.2]);s/=np.linalg.norm(s);t=np.cross(d,s);c=[a*(1-k)+b*k+r*(cos(j*2*pi/l)*s+sin(j*2*pi/l)*t) for k in(0,1) for j in range(l)];f=[]
    for k in(0,):
        for j in range(l):q=(j+1)%l;f+=[(k*l+j,k*l+q,k*l+l+q),(k*l+j,k*l+l+q,k*l+l+j)]
    malha(c,f,u)
for eixo,f,a,b,y0,y1 in pl.GRADE:
    P=(lambda s,y:(s,y,f)) if eixo=='x' else(lambda s,y:(f,y,s));n=max(3,int((b-a)/.15))
    for i in range(n+1):s=a+(b-a)*i/n;tubo(P(s,y0-.02),P(s,y1+.02),.008,FERRO,3)
    for y in(y0+.1,(y0+y1)/2,y1-.1):tubo(P(a-.03,y),P(b+.03,y),.010,FERRO,3)
def gira(perfil,cx,cz,ex,ez,u,l=20,dz=0):                                  # torno eliptico
    p=[];F=[]
    for r,y,o in perfil:
        for j in range(l):a=j*2*pi/l;p.append((cx+r*ex*cos(a)+o,y,cz-r*ez*sin(a)))
    for k in range(len(perfil)-1):
        for j in range(l):q=(j+1)%l;F+=[(k*l+j,k*l+q,k*l+l+q),(k*l+j,k*l+l+q,k*l+l+j)]
    malha(p,F,u)
def bloco(x0,x1,y0,y1,z0,z1,u,r=.02):
    c=np.array([(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]);q=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    for a,b,c_,d in q:malha(c[[a,b,c_,d]],[(0,1,2),(0,2,3)],u)

exec(open('extras.py').read())
P3=np.concatenate(P3);U3=np.concatenate(U3);N3=np.concatenate(N3)
fc=np.cross(P3[1::3]-P3[::3],P3[2::3]-P3[::3]);ruim=(fc*(N3[::3]+N3[1::3]+N3[2::3])).sum(1)<0;log('faces viradas',int(ruim.sum()),'de',len(fc))
mm=bpy.data.meshes.new('mob');mm.from_pydata([tuple(p) for p in B(P3)],[],np.arange(len(P3)).reshape(-1,3).tolist());mm.uv_layers.new(name='uv').data.foreach_set('uv',U3.astype(np.float32).ravel());mm.polygons.foreach_set('use_smooth',[True]*len(mm.polygons))
mm.use_auto_smooth=True;mm.normals_split_custom_set([tuple(n) for n in B(N3)])
def guarda(a,n,cs,arq):
    i=bpy.data.images.new(n,AT,AT,alpha=True);i.colorspace_settings.name=cs;i.alpha_mode='CHANNEL_PACKED';i.pixels.foreach_set(a.ravel());i.filepath_raw=f'{D}/out/{arq}.png';i.file_format='PNG';i.save();return i
ia=guarda(cor,'cor','sRGB','atlas-c');guarda(nor,'nor','Non-Color','atlas-n');mm.materials.append(mat('mob',ia,(1,1,1),'uv',True));mob=bpy.data.objects.new('mob',mm);S.collection.objects.link(mob);log('moveis',len(P3)//3,'tri')
np.savez('out/malhas.npz',v=V,uv=np.array(UV),ul=np.array(UL),nf=np.array(NF),mi=np.array(MI),p3=P3,u3=U3,n3=N3);json.dump({'piso':[[*q[:7],round(abs(q[5]-q[4])/round(abs(q[5]-q[4])/.16)/2,3) if q[8] else 0] for q in pl.PISO],'bases':pl.BASES,'ronda':pl.RONDA,'rotas':pl.ROTAS,'caixas':[[*map(lambda q:round(float(q),3),a+b),t] for a,b,t in pl.COL],'mat':{n:[*MAT[n]] for n in NM},'vidro':pl.VIDRO,'luzes':pl.LUZES,'clara':pl.CLARA},open('out/dados.json','w'),default=float)
# ---- luz: sol baixo da tarde entrando pela frente e pela esquerda, ceu azulado, lampadas quentes
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');rp=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[2],rp.inputs[0]);nt.links.new(rp.outputs[0],bg.inputs[0]);rp.color_ramp.elements[0].color=(1.,.86,.70,1);rp.color_ramp.elements[1].color=(.42,.56,.80,1);rp.color_ramp.elements[1].position=.55;bg.inputs[1].default_value=2.6
sol=bpy.data.lights.new('sol','SUN');sol.energy=7.5;sol.angle=.012;sol.color=(1,.80,.58);so=bpy.data.objects.new('sol',sol);SOL=np.array([.62,-.86,-.62]);SOL/=np.linalg.norm(SOL);so.rotation_euler=Vector(B(SOL)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(so)
for (x,y,z),en in zip(pl.LUZES,(34,40,34,34,26,26,26,26,26,26)):
    if not en:continue
    l=bpy.data.lights.new('l','POINT');l.energy=en;l.color=(1,.72,.42);l.shadow_soft_size=.09;o=bpy.data.objects.new('l',l);o.location=B(np.array([x,y-.12,z]));S.collection.objects.link(o)

for x,z,a,b in pl.CLARA:
    l=bpy.data.lights.new('c','AREA');l.shape='RECTANGLE';l.size=a;l.size_y=b;l.energy=95*a*b/4;l.color=(.92,.96,1);o=bpy.data.objects.new('c',l);o.location=B(np.array([x,4.33,z]));S.collection.objects.link(o)
S.render.engine='CYCLES';S.cycles.use_denoising=False;S.cycles.max_bounces=7;S.cycles.diffuse_bounces=6;S.cycles.caustics_reflective=S.cycles.caustics_refractive=False;S.cycles.sample_clamp_indirect=6
if ARG[0]=='ver':
    VIS={'rua':((-17,1.6,19.5),(8,1.8,15)),'escadao':((.6,1.6,19),(0,4.4,0)),'praca':((3,1.6,28.5),(-3,2.2,15)),'largo':((-6.5,4.,8.9),(3,4.6,-2)),'largo2':((6.6,4.,1.8),(-6,4.4,9)),'laje':((-7.3,6.4,-3),(1,3.4,9)),'viela':((-18.9,1.6,14.8),(-18.9,2.8,5)),'viela2':((-19,2.8,6.8),(-8,3.6,6.8)),'viela3':((-14.9,4,3.),(-14.9,6.4,-5)),'ladeira':((17,1.6,16.5),(16.8,5,-4)),'ladeira2':((17.5,6.4,-5),(16,1.4,16)),'cima':((18,6.4,-5.4),(-10,6,-5.4)),'campo':((-12,6.4,-12.5),(6,6,-20)),'bar':((8.6,4,7.4),(14,3.6,2.6)),'casa':((-13.2,4,5),(-8.4,3.6,-.2)),'casacima':((-2.5,6.4,-7.6),(2.6,6,-10.8)),'bA':((-7.1,1.6,15.8),(-7.1,4.2,9)),'bB':((8.9,1.6,16.2),(8.9,4.2,9)),'bC':((6.9,4,4.),(7.1,6.6,-4)),'bD':((-13.9,2.8,8.2),(-13.9,1.6,16)),'bE':((13,6.4,-12),(0,6.2,-12)),'bF':((6.9,4,9.6),(6.9,3.9,1)),'cima2':((-9,6.4,-4.8),(8,6.2,-4.8)),'planta':None}
    for n in ARG[1].split(','):
        cd=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',cd);S.collection.objects.link(o);S.camera=o;S.cycles.samples=24;S.render.resolution_x,S.render.resolution_y=560,340;cd.sensor_width=36;cd.lens=17
        if VIS[n] is None:cd.type='ORTHO';cd.ortho_scale=60;o.location=(0,-4,60);S.render.resolution_x,S.render.resolution_y=1300,1000;S.cycles.samples=8
        else:a,b=[Vector(B(np.array(q))) for q in VIS[n]];o.location=a;o.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler()
        S.view_settings.view_transform='Filmic';S.view_settings.exposure=1.0 if n in('bar','casa','casacima') else -.5;S.render.filepath=f'{D}/out/r_{n}.png';bpy.ops.render.render(write_still=True);log(n)
else:
    exec(open('assa.py').read())
