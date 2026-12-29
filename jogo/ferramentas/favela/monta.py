# junta planta e moveis, prepara UVs, luz e materiais; modo 'ver' tira fotos, modo 'assar' grava as luzes
import bpy,sys,os,json,time;sys.path.insert(0,'.');import numpy as np,pickle,types
pl=types.SimpleNamespace(**pickle.load(open('out/planta.pkl','rb')))
GH=np.array(pl.GH);chao=lambda x,z:float(GH[int(min(399,max(0,(z+50)*4))),int(min(399,max(0,(x+50)*4)))])
col=lambda x0,x1,y0,y1,z0,z1,t:pl.COL.append(([x0,y0,z0],[x1,y1,z1],t))
exec(open('moveis.py').read())
from mathutils import Vector,Matrix
from math import ceil,radians,sin,cos,pi
ARG=sys.argv[sys.argv.index('--')+1:];T0=time.time();D=os.getcwd();LM=3072;log=lambda *a:print('@@',*a,round(time.time()-T0),'s',flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;B=lambda p:np.stack([p[...,0],-p[...,2],p[...,1]],-1)
# ---- materiais da casa: textura, tinta (linear), aspereza
PT=lambda c,r=.85:('painted_plaster_wall',c,r)
MAT={'quadra':('concrete_floor_worn_001',(.42,.80,.62),.7),'celeste':('painted_plaster_wall',(.50,.92,1.18),.9),'vermelho':('red_plaster_weathered',(1.35,.50,.42),.9),'terra':('grey_plaster_03',(1.15,.78,.56),.95),'pedra':('old_stone_wall',(1.15,1.13,1.08),1.),'mosaico':('mixed_stone_tiles',(1.7,1.6,1.45),.8),'placas2':('placas2',(1.05,1.05,1.05),.7),'asfalto':('asphalt_02',(.62,.62,.64),.92),'calcada':('concrete_pavement',(.92,.91,.88),.9),'cimento':('concrete_floor_worn_001',(1.25,1.22,1.16),.75),'piso':('interior_tiles',(.85,.82,.78),.35),'xadrez':('floor_tiles_06',(.9,.9,.9),.35),'saibro':('red_laterite_soil_stones',(1.75,1.55,1.3),1.),
'azulejo':('long_white_tiles',(.95,.97,.95),.3),'tinta':PT((1.12,1.10,1.0)),'tijolo':('tijolo_baiano',(.80,.80,.80),.95),'reboco':('grey_plaster_03',(1.15,1.12,1.08),.95),'concreto':('concrete_wall_008',(1.15,1.12,1.08),.9),'azul':('blue_plaster_weathered',(.72,.98,1.15),.9),'rosa':PT((1.15,.55,.52)),'verde':PT((.50,.92,.62)),'amarelo':('yellow_plaster',(1.45,1.15,.62),.9),'laranja':('red_plaster_weathered',(1.6,1.05,.75),.9),'branco':PT((1.3,1.3,1.24)),'caixilho':PT((1.25,1.27,1.28),.45),
'aco':('painted_metal_shutter',(.85,.85,.83),.55),'ferrugem':('rusted_shutter',(1.1,1.05,1.),.8),'zinco':('worn_corrugated_iron',(.85,.85,.85),.6),'telha':('corrugated_iron_02',(.95,.92,.88),.9),'madeira':('dark_wood',(.95,.88,.8),.6),'teto':('white_plaster_02',(1.5,1.5,1.48),.95),'metal':('white_plaster_02',(.16,.18,.20),.35),'lona':('denim_fabric',(4.6,.75,.5),1.),'lona2':('denim_fabric',(1.5,2.2,2.5),1.),'granito':('granite_tile',(.9,.9,.95),.3),'grama':('leafy_grass',(.40,.55,.30),1.),'placas':('placas',(1.05,1.05,1.05),.7)}
NM=list(MAT)
def mat(n,img,tin,uvn,alfa=False):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=img;u=t.nodes.new('ShaderNodeUVMap');u.uv_map=uvn;t.links.new(u.outputs[0],i.inputs[0]);x=t.nodes.new('ShaderNodeVectorMath');x.operation='MULTIPLY';x.inputs[1].default_value=tin
    t.links.new(i.outputs[0],x.inputs[0]);t.links.new(x.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.7;b.inputs['Specular IOR Level'].default_value=.2
    if alfa:t.links.new(i.outputs[1],b.inputs['Alpha'])
    return m
# ---- casa: um quad por face, UV de textura e UV de luz empacotada em prateleiras
faces=[];EU=[]
for p,U,V_,n,mt,d,uv in pl.FACES:p,U,V_=np.array(p),np.array(U),np.array(V_);faces.append((p,U,V_,np.array(n),np.ptp(p@U),np.ptp(p@V_),mt,d));EU.append(uv)
def empacota(k):
    it=[]
    for i,(*_,w,h,mt,d) in enumerate(faces):W,H=max(1,w*d*k),max(1,h*d*k);r=H>W;W,H=(H,W) if r else(W,H);pd=3 if H<2 else 5;it.append((int(np.ceil(H))+pd,int(np.ceil(W))+pd,i,r,W,H))
    it.sort(key=lambda a:(-a[0],-a[1]));out={};pr=[];y=0
    for H,W,i,r,rw,rh in it:
        for s in pr:
            if s[1]>=H and s[2]+W<=LM and H>s[1]*.5:out[i]=(s[2]+(H-ceil(rh))/2,s[0]+(H-ceil(rh))/2,r,rw,rh);s[2]+=W;break
        else:
            if y+H>LM or W>LM:return None
            pr.append([y,H,W]);out[i]=((H-ceil(rh))/2,y+(H-ceil(rh))/2,r,rw,rh);y+=H
    return out
k=1.9
while (E:=empacota(k)) is None:k*=.985
log('densidade x%.2f'%k,len(faces))
V=[];UV=[];UL=[];MI=[];NF=[]
for i,(q,u,v,n,w,h,mt,d) in enumerate(faces):
    x,y,r,W,H=E[i];tile=pl.TILE[mt];pu,pv=q@u,q@v;tu=np.c_[pu/tile,pv/tile]
    if EU[i]:a,b,c,d_=EU[i];tu=np.array([(a,b),(c,b),(c,d_),(a,d_)])
    m0=np.floor(tu.min(0)) if not EU[i] else np.zeros(2);oa,ob=(pu-pu.min())/max(w,1e-6),(pv-pv.min())/max(h,1e-6)
    for p,t,a,b in zip(q,tu,oa,ob):V.append(p);UV.append((t[0]-m0[0],t[1]-m0[1]));a,b=(b,a) if r else(a,b);UL.append(((x+a*W)/LM,(y+b*H)/LM));NF.append(n)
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
if len(pl.SOMBRA):so_=np.array(pl.SOMBRA).reshape(-1,3);ms_=bpy.data.meshes.new('sombra');ms_.from_pydata([tuple(p) for p in B(so_)],[],np.arange(len(so_)).reshape(-1,3).tolist());ms_.materials.append(casa.data.materials[NM.index('concreto')]);S.collection.objects.link(bpy.data.objects.new('sombra',ms_))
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
for n,(tri,tam) in sorted(T_M.items(),key=lambda a:-a[1][1]):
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
for n,x,z,g,y,e,c in pl.P:
    p,u,nn=MOD[n];g=radians(g);R=np.array([[cos(g),0,sin(g)],[0,1,0],[-sin(g),0,cos(g)]]);q=p*e
    if n in('metal_trash_can','exterior_aircon_unit'):q=q-[q[:,0].mean(),0,0]
    q=q@R.T+[x,y+0,z];poe(q,u,nn@R.T)
    if c:
        a,b=q.min(0),q.max(0)
        if c=='mesa':col(a[0]+.04,b[0]-.04,a[1]+.3,b[1]-.06,a[2]+.04,b[2]-.04,'vazado');col(a[0],b[0],b[1]-.06,b[1],a[2],b[2],'madeira')
        elif n=='GothicBed_01':col(a[0]+.05,b[0]-.05,a[1],a[1]+.62,a[2]+.05,b[2]-.05,c)
        elif c=='pilha':col(a[0],b[0],a[1],a[1]+.8,a[2],b[2],'espuma')
        else:col(a[0]+.02,b[0]-.02,a[1],b[1]-.04,a[2]+.02,b[2]-.02,c)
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
for a,b,y0,y1 in pl.GRADE:
    a,b=np.array(a),np.array(b);L_=np.linalg.norm(b-a);n=max(3,int(L_/.15));P_=lambda k,y:(a[0]+(b[0]-a[0])*k,y,a[2]+(b[2]-a[2])*k)
    for i in range(n+1):tubo(P_(i/n,y0-.02),P_(i/n,y1+.02),.008,FERRO,3)
    for y in(y0+.1,(y0+y1)/2,y1-.1):tubo(P_(-.02,y),P_(1.02,y),.010,FERRO,3)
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

log('objetos',sum(map(len,P3))//3);exec(open('extras.py').read())
P3=np.concatenate(P3);U3=np.concatenate(U3);N3=np.concatenate(N3)
fc=np.cross(P3[1::3]-P3[::3],P3[2::3]-P3[::3]);ruim=(fc*(N3[::3]+N3[1::3]+N3[2::3])).sum(1)<0;log('faces viradas',int(ruim.sum()),'de',len(fc))
mm=bpy.data.meshes.new('mob');mm.from_pydata([tuple(p) for p in B(P3)],[],np.arange(len(P3)).reshape(-1,3).tolist());mm.uv_layers.new(name='uv').data.foreach_set('uv',U3.astype(np.float32).ravel());mm.polygons.foreach_set('use_smooth',[True]*len(mm.polygons))
mm.use_auto_smooth=True;mm.normals_split_custom_set([tuple(n) for n in B(N3)])
def guarda(a,n,cs,arq):
    i=bpy.data.images.new(n,AT,AT,alpha=True);i.colorspace_settings.name=cs;i.alpha_mode='CHANNEL_PACKED';i.pixels.foreach_set(a.ravel());i.filepath_raw=f'{D}/out/{arq}.png';i.file_format='PNG';i.save();return i
ia=guarda(cor,'cor','sRGB','atlas-c');guarda(nor,'nor','Non-Color','atlas-n');mm.materials.append(mat('mob',ia,(1,1,1),'uv',True));mob=bpy.data.objects.new('mob',mm);S.collection.objects.link(mob);log('moveis',len(P3)//3,'tri')
np.savez('out/malhas.npz',v=V,uv=np.array(UV),ul=np.array(UL),nf=np.array(NF),mi=np.array(MI),p3=P3,u3=U3,n3=N3);json.dump({'bases':pl.BASES,'ronda':pl.RONDA,'rotas':pl.ROTAS,'paredes':[[*map(lambda q:round(float(q),3),w[:6]),w[6]] for w in pl.PAREDES],'caixas':[[*map(lambda q:round(float(q),3),list(a)+list(b)),t] for a,b,t in pl.COL],'mat':{n:[*MAT[n]] for n in NM},'luzes':pl.LUZES},open('out/dados.json','w'),default=float)
# ---- luz: sol baixo da tarde entrando pela frente e pela esquerda, ceu azulado, lampadas quentes
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');rp=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[2],rp.inputs[0]);nt.links.new(rp.outputs[0],bg.inputs[0]);rp.color_ramp.elements[0].color=(1.,.86,.70,1);rp.color_ramp.elements[1].color=(.42,.56,.80,1);rp.color_ramp.elements[1].position=.55;bg.inputs[1].default_value=3.2
sol=bpy.data.lights.new('sol','SUN');sol.energy=7.5;sol.angle=.012;sol.color=(1,.80,.58);so=bpy.data.objects.new('sol',sol);SOL=np.array([.50,-1.25,-.56]);SOL/=np.linalg.norm(SOL);so.rotation_euler=Vector(B(SOL)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(so)
for x,y,z,en in pl.LUZES:
    l=bpy.data.lights.new('l','POINT');l.energy=en;l.color=(1,.72,.42);l.shadow_soft_size=.09;o=bpy.data.objects.new('l',l);o.location=B(np.array([x,y-.12,z]));S.collection.objects.link(o)
S.render.engine='CYCLES';S.cycles.use_denoising=False;S.cycles.max_bounces=7;S.cycles.diffuse_bounces=6;S.cycles.caustics_reflective=S.cycles.caustics_refractive=False;S.cycles.sample_clamp_indirect=6
if ARG[0]=='ver':
    h=lambda x,z,o=1.6:(x,chao(x,z)+o,z);VIS={'atk':(h(-3.6,44.4),h(1,36,1.8)),'ladeira':(h(-29.2,33),h(-34,29,1.7)),'ladeira2':(h(-38,28),h(-37.6,20,1.8)),'ladeira3':(h(-28.6,20),h(-27,12,1.6)),'quadraA':(h(-27.2,-9.8),h(-40,-16,2.4)),'oficina':(h(-22,-7.8),h(-22,-14,1.5)),'oficina2':(h(-16,-.4),h(-16,-7,1.6)),'bar':(h(-.9,3.4),h(-1.4,-6,1.6)),'bar2':(h(1.6,-4),h(-4,.4,1.4)),'varal':(h(9,-4.4),h(9,-10,1.9)),'varal2':(h(16,-8.8),h(16,-17,2.6)),'atalho':(h(13.2,13),h(20,13,1.5)),'saida':(h(20,12.8),h(20.3,9,1.6)),'escadao':(h(23,35.2),h(23,27,2.6)),'escadao2':(h(33.1,20.6),h(33,30,1)),'escadao3':(h(38,14),h(38,5,3)),'escb':(h(34,5.6),h(33.8,-1.6,1.6)),'laje':(h(29.4,-9.4),h(37,-16.6,1.4)),'laje2':(h(31,-15.6),h(38,-9,1.2)),'laje3':(h(36.2,-10),h(28,-17,1.6)),'defA':(h(-15,-36),h(-23,-36,1.5)),'defB':(h(22,-33.8),h(22,-27,1.6)),'mid':(h(-4,25.4),h(-4,17,2.4)),'mid2':(h(-9,16.4),h(-9,7,3)),'dbar':(h(4,-31),h(4,-23,.8)),'base2':(h(2.4,-39.6),h(-6,-44,1.4)),'planta':None}
    for n in ARG[1].split(','):
        cd=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',cd);S.collection.objects.link(o);S.camera=o;S.cycles.samples=24;S.render.resolution_x,S.render.resolution_y=560,340;cd.sensor_width=36;cd.lens=17
        if VIS[n] is None:cd.type='ORTHO';cd.ortho_scale=112;o.location=(0,0,90);S.render.resolution_x,S.render.resolution_y=1100,1100;S.cycles.samples=8
        else:a,b=[Vector(B(np.array(q))) for q in VIS[n]];o.location=a;o.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler()
        S.view_settings.view_transform='Filmic';S.view_settings.exposure=-.1;S.render.filepath=f'{D}/out/r_{n}.png';bpy.ops.render.render(write_still=True);log(n)
else:
    exec(open('assa.py').read())
