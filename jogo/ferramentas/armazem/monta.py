# junta planta e moveis, prepara UVs, luz e materiais; modo 'ver' tira fotos, modo 'assar' grava as luzes
import bpy,sys,os,json,time;sys.path.insert(0,os.environ.get('FER','.'));import numpy as np,planta as pl,moveis as mv
from mathutils import Vector,Matrix
from math import radians,sin,cos,pi
ARG=sys.argv[sys.argv.index('--')+1:];T0=time.time();D=os.getcwd();LM=3072;log=lambda *a:print('@@',*a,round(time.time()-T0),'s',flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;B=lambda p:np.stack([p[...,0],-p[...,2],p[...,1]],-1)
# ---- materiais da casa: textura, tinta (linear), aspereza
# 4o item: nome do relevo, quando varias cores dividem o mesmo
_c=lambda k:('cont_'+k,(1.,1.,1.),.62,'cont')
MAT={'piso07':('piso07',(1.,1.,1.),.55),'patio07':('patio07',(1.,1.,1.),.7),'chapa':('chapa',(.80,.82,.80),.6),'faixa':('chapa',(.055,.235,.245),.6),'teto':('worn_corrugated_iron',(.42,.44,.44),.7),'conc':('concrete_wall_008',(.62,.61,.58),.9),'muro':('concrete_wall_008',(.50,.49,.46),.95),'amarelo':('amarelo',(1.,1.,1.),.6),'zebra':('zebra',(1.,1.,1.),.6,'amarelo'),
'aco':('white_plaster_02',(.055,.20,.205),.5),'tabuas':('pinho',(1.,1.,1.),.85),'ripa':('pinho',(1.15,1.12,1.05),.8),'escuro':('white_plaster_02',(.05,.05,.05),.9),'porta':('painted_metal_shutter',(.50,.52,.50),.6),'asf':('asphalt_02',(.6,.6,.6),.95),'letreiro':('letreiro',(.80,.82,.80),.6),'cont_verm':_c('verm'),'cont_azul':_c('azul'),'cont_verde':_c('verde'),'cont_laranja':_c('laranja'),'cont_petro':_c('petro')}
NM=list(MAT)
def mat(n,img,tin,uvn,alfa=False):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=img;u=t.nodes.new('ShaderNodeUVMap');u.uv_map=uvn;t.links.new(u.outputs[0],i.inputs[0]);x=t.nodes.new('ShaderNodeVectorMath');x.operation='MULTIPLY';x.inputs[1].default_value=tin
    t.links.new(i.outputs[0],x.inputs[0]);t.links.new(x.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.7;b.inputs['Specular IOR Level'].default_value=.2
    if alfa:t.links.new(i.outputs[1],b.inputs['Alpha'])
    return m
# ---- casa: um quad por face, UV de textura e UV de luz empacotada em prateleiras
faces=[([p,p+u,p+u+v,p+v],np.linalg.norm(u),np.linalg.norm(v),mt,d) for p,u,v,mt,d in pl.Q]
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
    x,y,r,W,H=E[i];tile=pl.TILE.get(mt,2.);u=(q[1]-q[0]);u=u/np.linalg.norm(u);n=np.cross(q[1]-q[0],q[2]-q[0]);n/=np.linalg.norm(n);v=np.cross(n,u)
    lado_=(h>w and mt=='ripa') or mt=='teto'
    tu=[((p@v)/tile,(p@u)/tile) if lado_ else((p@u)/tile,(p@v)/tile) for p in q]
    m0=np.floor(np.min(tu,0));o=[(0,0),(1,0),(1,1),(0,1)] if len(q)==4 else [(0,0),(1,0),(.5,1)]
    if i in pl.UVX:tu=pl.UVX[i];m0=(0,0)
    for p,t,(a,b) in zip(q,tu,o):
        V.append(p);UV.append((t[0]-m0[0],t[1]-m0[1]));a,b=(b,a) if r else(a,b);UL.append(((x+a*W)/LM,(y+b*H)/LM));NF.append(n)
    MI.append((len(q),NM.index(mt)))
V=np.array(V);me=bpy.data.meshes.new('casa');ix=[];k0=0
for c,_ in MI:ix.append(list(range(k0,k0+c)));k0+=c
me.from_pydata([tuple(p) for p in B(V)],[],ix)
for n,a in(('uv',UV),('lm',UL)):me.uv_layers.new(name=n).data.foreach_set('uv',np.array(a,np.float32).ravel())
img={}
def abre(f,cor=True):
    if f not in img:img[f]=bpy.data.images.load(f'{D}/tx/{f}' if os.path.exists(f'{D}/tx/{f}') else f'{D}/ph/tex/{f}');img[f].colorspace_settings.name='sRGB' if cor else 'Non-Color'
    return img[f]
for n in NM:me.materials.append(mat(n,abre(MAT[n][0]+('-d.png' if os.path.exists(f'{D}/tx/{MAT[n][0]}-d.png') else '-d.jpg')),MAT[n][1],'uv'))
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
    q=q@R.T+[x,y,z];poe(q,u,nn@R.T)
    if c:
        a,b=q.min(0),q.max(0)
        if c=='mesa':pl.col(a[0]+.04,b[0]-.04,.3,b[1]-.06,a[2]+.04,b[2]-.04,'vazado');pl.col(a[0],b[0],b[1]-.06,b[1],a[2],b[2],'madeira')
        elif n=='GothicBed_01':pl.col(a[0]+.05,b[0]-.05,0,.62,a[2]+.05,b[2]-.05,c)
        elif c=='pilha':pl.col(a[0],b[0],0,.8,a[2],b[2],'espuma')
        else:pl.col(a[0]+.02,b[0]-.02,max(0,a[1]),b[1]-.04,a[2]+.02,b[2]-.02,c)
# pecas proprias: grades, cortinas, vaso sanitario, box, varao
FERRO=lisa('ferro',(.16,.16,.16),.6);ACO=lisa('aco',(.24,.60,.61),.55);AMA=lisa('ama',(.90,.70,.10),.5);PRE=lisa('pre',(.05,.05,.05),.7);INOX=lisa('inox',(.62,.61,.58),.45)
def malha(p,f,u):                                                          # normais suaves
    p=np.array(p,float);f=np.array(f);n=np.zeros_like(p);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    for i in range(3):np.add.at(n,f[:,i],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;poe(p[f.ravel()],np.tile(u,(f.size,1)),n[f.ravel()])
def tubo(a,b,r,u,l=5):
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);s=np.cross(d,[.3,.9,.2]);s/=np.linalg.norm(s);t=np.cross(d,s);c=[a*(1-k)+b*k+r*(cos(j*2*pi/l)*s+sin(j*2*pi/l)*t) for k in(0,.5,1) for j in range(l)];f=[]
    for k in(0,1):
        for j in range(l):q=(j+1)%l;f+=[(k*l+j,k*l+q,k*l+l+q),(k*l+j,k*l+l+q,k*l+l+j)]
    malha(c,f,u)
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

def barra(a,b,w,h,u):                                                          # perfil retangular de a ate b
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);s=np.cross(d,[0,1,0]) if abs(d[1])<.95 else np.array([1.,0,0]);s/=np.linalg.norm(s);t=np.cross(s,d);c=np.array([p+i*s*w/2+j*t*h/2 for p in(a,b) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
    for k in range(4):q=(k+1)%4;malha(c[[k,q,q+4,k+4]],[(0,2,1),(0,3,2)],u)
# tesouras do telhado, tercas e travamento
for x in pl.VIGAS[1:-1]:
    y0=6.72;topo=lambda z:pl.yt(z)-.2
    barra((x,y0,-19.6),(x,y0,19.6),.14,.16,ACO)
    for s_ in(-1,1):
        barra((x,topo(0),0),(x,topo(19.6),s_*19.6),.14,.16,ACO);ns=[0,3.3,6.6,9.9,13.2,16.5]
        for a,b in zip(ns,ns[1:]):barra((x,y0,s_*b),(x,topo(a),s_*a),.07,.07,ACO);barra((x,y0,s_*b),(x,topo(b),s_*b),.07,.07,ACO)
    barra((x,y0,0),(x,topo(0),0),.07,.07,ACO)
for s_ in(-1,1):
    for z in(.35,5.4,10.,14.6,19.):barra((-23.8,pl.yt(z)-.07,s_*z),(23.8,pl.yt(z)-.07,s_*z),.08,.12,ACO)
for s_ in(-1,1):                                                               # trilho e cano junto ao beiral
    barra((-23.7,5.2,s_*19.66),(23.7,5.2,s_*19.66),.10,.16,ACO);tubo((-23.6,4.95,s_*19.7),(23.6,4.95,s_*19.7),.045,INOX,5)
    for z0_,z1_ in((-19.7,19.7),):barra((s_*23.66,5.2,z0_),(s_*23.66,5.2,z1_),.10,.16,ACO)
for x,y,z in pl.PEND:tubo((x,y+.0,z),(x,pl.yt(z)-.15 if z else 6.72,z),.014,FERRO,4)
# varoes das portas dos conteineres
for p_,m_,c_,y in pl.BARRAS:
    f=(lambda yy:(c_,yy,m_)) if p_ in 'NS' else (lambda yy:(m_,yy,c_));tubo(f(y+.10),f(y+2.5),.02,INOX,4);g_=.16
    a=np.array(f(y+1.05));b=a+((g_,0,0) if p_ in 'NS' else (0,0,g_));tubo(a,b,.016,INOX,4)
# cais: cabecos amarelos, pneus de defensa; balizas dos dois lados de cada porta
for k in range(9):
    x=-32+8*k;gira([(.2,.3,0),(.17,.36,0),(.13,.45,0),(.13,.62,0),(.24,.70,0),(.24,.78,0),(.15,.84,0),(.001,.85,0)],x,-30.24,1,1,AMA if k%2==0 else FERRO,10)
def baliza(x,z):
    gira([(.085,0,0),(.085,.95,0),(.05,1.02,0),(.001,1.03,0)],x,z,1,1,AMA,8)
    for y in(.25,.55,.85):gira([(.0875,y-.07,0),(.0875,y+.07,0)],x,z,1,1,PRE,8)
    pl.col(x-.08,x+.08,0,1.03,z-.08,z+.08,'metal')
for s_ in(-1,1):
    for i_,j_ in pl.POX:[baliza(x,s_*20.62) for x in(i_-.2,j_+.2)]
    for i_,j_ in pl.POZ:[baliza(s_*24.62,z) for z in(i_-.2,j_+.2)]
# guarda-corpo do cais e projetores das fachadas
for k in range(18):tubo((-35.8+4.21*k,.3,-30.1),(-35.8+4.21*k,1.22,-30.1),.03,AMA if k%2 else PRE,5)
for y in(.78,1.2):tubo((-35.8,y,-30.1),(35.8,y,-30.1),.022,AMA,5)
for x,y,z,nx,nz in pl.ARAN:
    ex,ez=x-nx*.42,z-nz*.42;barra((ex,y+.12,ez),(ex+nx*.34,y+.12,ez+nz*.34),.05,.05,FERRO);bloco(*sorted((ex+nx*.22-(.22 if nz else 0),ex+nx*.42+(.22 if nz else 0))),y-.10,y+.10,*sorted((ez+nz*.22-(.22 if nx else 0),ez+nz*.42+(.22 if nx else 0))),INOX)
# calhas de descida, postes de luz nos cantos
for x in(-23.4,23.4,-7.,7.):
    for s_ in(-1,1):tubo((x,.05,s_*20.27),(x,6.9,s_*20.27),.055,INOX,6)
for x,z in pl.POSTES:
    gira([(.10,0,0),(.06,7.8,0),(.001,7.81,0)],x,z,1,1,FERRO,8);tubo((x,7.6,z),(x*.94,7.9,z*.94),.04,FERRO,5);bloco(*sorted((x*.94-.16,x*.94+.16)),7.84,7.96,*sorted((z*.94-.12,z*.94+.12)),INOX);pl.col(x-.1,x+.1,0,7,z-.1,z+.1,'metal')
P3=np.concatenate(P3);U3=np.concatenate(U3);N3=np.concatenate(N3)
fc=np.cross(P3[1::3]-P3[::3],P3[2::3]-P3[::3]);ruim=(fc*(N3[::3]+N3[1::3]+N3[2::3])).sum(1)<0;log('faces viradas',int(ruim.sum()),'de',len(fc))
mm=bpy.data.meshes.new('mob');mm.from_pydata([tuple(p) for p in B(P3)],[],np.arange(len(P3)).reshape(-1,3).tolist());mm.uv_layers.new(name='uv').data.foreach_set('uv',U3.astype(np.float32).ravel());mm.polygons.foreach_set('use_smooth',[True]*len(mm.polygons))
mm.use_auto_smooth=True;mm.normals_split_custom_set([tuple(n) for n in B(N3)])
def guarda(a,n,cs,arq):
    i=bpy.data.images.new(n,AT,AT,alpha=True);i.colorspace_settings.name=cs;i.alpha_mode='CHANNEL_PACKED';i.pixels.foreach_set(a.ravel());i.filepath_raw=f'{D}/out/{arq}.png';i.file_format='PNG';i.save();return i
ia=guarda(cor,'cor','sRGB','atlas-c');guarda(nor,'nor','Non-Color','atlas-n');mm.materials.append(mat('mob',ia,(1,1,1),'uv',True));mob=bpy.data.objects.new('mob',mm);S.collection.objects.link(mob);log('moveis',len(P3)//3,'tri')
np.savez('out/malhas.npz',v=V,uv=np.array(UV),ul=np.array(UL),nf=np.array(NF),mi=np.array(MI),p3=P3,u3=U3,n3=N3);json.dump({'caixas':[[*map(lambda q:round(float(q),3),a+b),t] for a,b,t in pl.COL],'mat':{n:[*MAT[n]] for n in NM},'vidro':pl.VIDRO,'luzes':pl.LUZES,'clara':pl.CLARAB},open('out/dados.json','w'),default=float)
log('caixas',len(pl.COL))
# ---- luz: sol baixo da tarde entrando pela frente e pela esquerda, ceu azulado, lampadas quentes
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');rp=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[2],rp.inputs[0]);nt.links.new(rp.outputs[0],bg.inputs[0]);rp.color_ramp.elements[0].color=(1.,.74,.50,1);rp.color_ramp.elements[1].color=(.46,.53,.68,1);rp.color_ramp.elements[1].position=.55;bg.inputs[1].default_value=2.3
sol=bpy.data.lights.new('sol','SUN');sol.energy=8.5;sol.angle=.012;sol.color=(1,.68,.40);so=bpy.data.objects.new('sol',sol);SOL=np.array([.70,-.50,.34]);SOL/=np.linalg.norm(SOL);so.rotation_euler=Vector(B(SOL)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(so)
for k,(x,y,z) in enumerate(pl.LUZES):
    l=bpy.data.lights.new('l','POINT');l.energy=480 if k<9 else 80;l.color=(1,.70,.38);l.shadow_soft_size=.12;o=bpy.data.objects.new('l',l)
    if k>=9:a=pl.ARAN[k-9];x,z=x+a[3]*.25,z+a[4]*.25
    o.location=B(np.array([x,y-.35,z]));S.collection.objects.link(o)
# telha translucida: deixa passar parte do sol e espalha o resto
tr=bpy.data.materials.new('tr');tr.use_nodes=True;n_=tr.node_tree;n_.nodes.clear();t_=n_.nodes.new('ShaderNodeBsdfTransparent');t_.inputs[0].default_value=(.36,.31,.24,1);o_=n_.nodes.new('ShaderNodeOutputMaterial');n_.links.new(t_.outputs[0],o_.inputs[0])
for x0,x1,a,b,s_ in pl.CLARAB:
    q=np.array([(x0,pl.yt(a)+.01,s_*a),(x1,pl.yt(a)+.01,s_*a),(x1,pl.yt(b)+.01,s_*b),(x0,pl.yt(b)+.01,s_*b)]);m=bpy.data.meshes.new('cl');m.from_pydata([tuple(p) for p in B(q)],[],[(0,1,2,3)]);m.materials.append(tr);S.collection.objects.link(bpy.data.objects.new('cl',m))
    l=bpy.data.lights.new('c','AREA');l.shape='RECTANGLE';l.size=x1-x0;l.size_y=b-a;l.energy=900;l.color=(1,.86,.66);o=bpy.data.objects.new('c',l);zc=(a+b)/2;o.location=B(np.array([(x0+x1)/2,pl.yt(zc)-.06,s_*zc]));S.collection.objects.link(o)
S.render.engine='CYCLES';S.cycles.use_denoising=False;S.cycles.max_bounces=7;S.cycles.diffuse_bounces=6;S.cycles.caustics_reflective=S.cycles.caustics_refractive=False;S.cycles.sample_clamp_indirect=6
if ARG[0]=='ver':
    P_=lambda a,b,h=1.6,k=1.5:((a[0]-36,h,a[1]-30),(b[0]-36,k,b[1]-30))
    VIS={'cais':P_((10,7),(45,3)),'fora':P_((7.5,33.5),(20,8),1.6,2.4),'porta':P_((23.5,6),(24,30)),'triagem':P_((26.5,24),(44,32)),'dentro':P_((14,16),(44,34),1.6,2.2),'dentro2':P_((57,43),(24,20),1.6,3.),'patio':P_((62,52),(25,55)),'azul':P_((2,30),(12,27)),'verm':P_((70,30),(60,33)),'oeste':P_((10,42),(10.5,10)),'planta':None}
    for n in ARG[1].split(','):
        cd=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',cd);S.collection.objects.link(o);S.camera=o;S.cycles.samples=24;S.render.resolution_x,S.render.resolution_y=560,340;cd.sensor_width=36;cd.lens=17
        if VIS[n] is None:cd.type='ORTHO';cd.ortho_scale=76;o.location=(0,0,3.2);cd.clip_start=.02;S.render.resolution_x,S.render.resolution_y=1300,1000;S.cycles.samples=8
        else:a,b=[Vector(B(np.array(q))) for q in VIS[n]];o.location=a;o.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler()
        S.view_settings.view_transform='Filmic';S.view_settings.exposure=.6 if n in('porta','triagem','dentro','dentro2') else -.5;S.render.filepath=f'{D}/out/r_{n}.png';bpy.ops.render.render(write_still=True);log(n)
else:
    exec(open(os.environ.get('FER','.')+'/assa.py').read())
