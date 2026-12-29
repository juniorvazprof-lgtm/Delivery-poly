# morros do Rio em volta da favela: Corcovado com o Cristo ao norte, Dois Irmaos a oeste, Pao de Acucar e baia ao sul
import bpy,numpy as np,sys,math
from mathutils import noise,Vector
AM=int(sys.argv[sys.argv.index('--')+1]);bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=AM;S.cycles.use_denoising=False;S.cycles.max_bounces=3
rad=math.radians;R=np.random.RandomState(3)
# x leste, y norte, z cima; 1 unidade = 100 m; camera na origem
def pt(lon,d):return d*math.sin(rad(lon)),d*math.cos(rad(lon))
def noi(x,y,s,o=5):
    f=np.vectorize(lambda a,b:noise.fractal(Vector((a*s,b*s,3.1)),1.,2.,o));return f(x,y)
nl,nr=1100,150;L=np.linspace(-180,180,nl,endpoint=False);D=np.geomspace(9,95,nr);LL,DD=np.meshgrid(np.radians(L),D);X=DD*np.sin(LL);Y=DD*np.cos(LL);n1=noi(X,Y,.16,6);n2=noi(X,Y,.75,5)
def pico(lon,d,h,rx,ry,g=0,p=2.,q=1.):                                            # p: dureza do ombro (alto = domo de granito)
    cx,cy=pt(lon,d);a=rad(g);u=(X-cx)*math.cos(a)+(Y-cy)*math.sin(a);v=-(X-cx)*math.sin(a)+(Y-cy)*math.cos(a);r=np.sqrt((u/rx)**2+(v/ry)**2)*(1+.16*n1);return h*np.exp(-r**p*q)
E=-2.2+.35*n1
def sobe(*a,**k):
    global E;E=np.maximum(E,pico(*a,**k)-2.2+0*E)
def soma(*a,**k):
    global E;E=E+pico(*a,**k)
# serra da Tijuca por tras, baixa e comprida
for lon,d,h,rx,ry in((-38,34,7.2,9,5),(-20,40,8.6,10,6),(14,42,7.6,11,6),(36,36,6.4,8,5),(58,40,5.4,10,6),(-62,38,6.,9,5),(82,44,4.2,9,6),(-84,40,4.6,8,5)):sobe(lon,d,h,rx,ry,p=1.7)
# Corcovado: ombro comprido a oeste, face de pedra caindo reta a leste
cl,cd=-2.0,16.6;sobe(cl-9,cd+1.5,6.4,4.6,3.2,p=1.8);sobe(cl-4,cd+.4,7.9,3.,2.4,p=1.8);sobe(cl,cd,9.05,2.2,2.1,p=1.75);sobe(cl+2.2,cd+.3,6.6,2.4,2.2,p=1.9);sobe(cl+6,cd+2,5.4,3.,2.6,p=2.2)
sobe(-112,30,6.6,3.1,2.6,p=2.3);sobe(-105,31,4.9,2.8,2.3,p=2.3);sobe(-124,34,5.,5,3,p=2.)                      # Dois Irmaos
sobe(-150,42,7.4,5.6,4.,p=3.);sobe(-141,40,4.4,5,3,p=1.9)                                                                                 # Pedra da Gavea, topo chato
sobe(152,30,5.8,2.5,2.1,p=2.5);sobe(144,28.8,3.5,2.6,1.8,p=2.2);sobe(133,33,2.6,3,2,p=2.2)                        # Pao de Acucar e Urca
for lon,d,h,r in((170,80,3.2,9),(186,86,3.8,11),(200,82,3.,9),(158,84,2.8,8),(112,70,4.,10)):sobe(lon,d,h,r,r*.6,p=1.8)   # Niteroi, do outro lado da baia
alto=np.clip((E+2.)/2.5,0,1);E+=.22*n2*alto;sul=np.cos(LL)<-.1;E=np.where((E<-1.85)&sul&(DD>26.5),-3.,E);E=np.where(sul&(DD<=26.5),np.maximum(E,-1.92),E)
V=np.stack([X,Y,E],-1).reshape(-1,3);i=np.arange(nl*(nr-1)).reshape(nr-1,nl);j=np.roll(i,-1,1);F=np.stack([i,i+nl,j+nl,j],-1).reshape(-1,4)
m=bpy.data.meshes.new('t');m.from_pydata(V.tolist(),[],F.tolist());m.polygons.foreach_set('use_smooth',[True]*len(F));t=bpy.data.objects.new('t',m);S.collection.objects.link(t)
def no(nt,tp,**k):
    n=nt.nodes.new(tp)
    for a,b in k.items():setattr(n,a,b)
    return n
def mat(nome,faz,neb=.011):
    m=bpy.data.materials.new(nome);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();cor=faz(nt);d=no(nt,'ShaderNodeBsdfDiffuse');nt.links.new(cor,d.inputs[0]) if not isinstance(cor,tuple) else setattr(d.inputs[0],'default_value',(*cor,1))
    g=no(nt,'ShaderNodeCameraData');k=no(nt,'ShaderNodeMath',operation='MULTIPLY');k.inputs[1].default_value=-neb;ex=no(nt,'ShaderNodeMath',operation='EXPONENT');iv=no(nt,'ShaderNodeMath',operation='SUBTRACT');iv.inputs[0].default_value=1
    e=no(nt,'ShaderNodeEmission');e.inputs[0].default_value=(.62,.70,.80,1);e.inputs[1].default_value=.92;x=no(nt,'ShaderNodeMixShader');o=no(nt,'ShaderNodeOutputMaterial')
    nt.links.new(g.outputs['View Distance'],k.inputs[0]);nt.links.new(k.outputs[0],ex.inputs[0]);nt.links.new(ex.outputs[0],iv.inputs[1]);nt.links.new(iv.outputs[0],x.inputs[0]);nt.links.new(d.outputs[0],x.inputs[1]);nt.links.new(e.outputs[0],x.inputs[2]);nt.links.new(x.outputs[0],o.inputs[0]);return m
def morro(nt):                                                                  # mata nas partes deitadas, granito riscado nas paredes
    g=no(nt,'ShaderNodeNewGeometry');s=no(nt,'ShaderNodeSeparateXYZ');nt.links.new(g.outputs['Normal'],s.inputs[0]);tc=no(nt,'ShaderNodeNewGeometry')
    a=no(nt,'ShaderNodeTexNoise');a.inputs['Scale'].default_value=2.2;a.inputs['Detail'].default_value=8;nt.links.new(tc.outputs['Position'],a.inputs[0])
    mp=no(nt,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(5,5,.5);nt.links.new(tc.outputs['Position'],mp.inputs[0]);b=no(nt,'ShaderNodeTexNoise');b.inputs['Scale'].default_value=1.2;b.inputs['Detail'].default_value=6;nt.links.new(mp.outputs[0],b.inputs[0])
    v=no(nt,'ShaderNodeValToRGB');v.color_ramp.elements[0].position=.34;v.color_ramp.elements[0].color=(.018,.040,.014,1);v.color_ramp.elements[1].position=.66;v.color_ramp.elements[1].color=(.085,.125,.040,1);nt.links.new(a.outputs[0],v.inputs[0])
    p=no(nt,'ShaderNodeValToRGB');p.color_ramp.elements[0].position=.36;p.color_ramp.elements[0].color=(.11,.095,.085,1);p.color_ramp.elements[1].position=.62;p.color_ramp.elements[1].color=(.36,.33,.30,1);nt.links.new(b.outputs[0],p.inputs[0])
    q=no(nt,'ShaderNodeMath',operation='MULTIPLY_ADD');q.inputs[1].default_value=.42;nt.links.new(a.outputs[0],q.inputs[0]);nt.links.new(s.outputs[2],q.inputs[2])
    r=no(nt,'ShaderNodeValToRGB');r.color_ramp.elements[0].position=.60;r.color_ramp.elements[1].position=.72;nt.links.new(q.outputs[0],r.inputs[0]);x=no(nt,'ShaderNodeMixRGB');nt.links.new(r.outputs[0],x.inputs[0]);nt.links.new(p.outputs[0],x.inputs[1]);nt.links.new(v.outputs[0],x.inputs[2]);return x.outputs[0]
m.materials.append(mat('morro',morro))
bpy.ops.mesh.primitive_plane_add(size=400,location=(0,0,-2.0));bpy.context.object.data.materials.append(mat('mar',lambda n:(.10,.20,.26),.012))
# predios da zona sul, na beira da agua, e casinhas subindo os morros
def caixas(nome,L_,cor,neb=.018):
    v=[];f=[]
    for x,y,z,w,p,h in L_:
        k=len(v);v+=[(x+a*w/2,y+b*p/2,z+c*h) for c in(0,1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))];f+=[tuple(k+q for q in r) for r in((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7))]
    m=bpy.data.meshes.new(nome);m.from_pydata(v,[],f);m.materials.append(mat(nome,lambda n:cor,neb));o=bpy.data.objects.new(nome,m);S.collection.objects.link(o)
def alt(lon,d):a=int(round((lon+180)/360*nl))%nl;b=min(nr-1,int(np.searchsorted(D,d)));return E[b,a]
P={k:[] for k in range(4)}
for k in range(2600):
    lon=R.uniform(60,300);d=R.uniform(11,27);lon=(lon+180)%360-180;z=alt(lon,d)
    if z<-2.6 or z>-1.2:continue
    x,y=pt(lon,d);P[k%4].append((x,y,z-.1,R.uniform(.10,.22),R.uniform(.10,.22),R.uniform(.22,.75)))
for k,c in enumerate(((.62,.60,.56),(.50,.47,.43),(.70,.68,.66),(.42,.40,.40))):caixas('p%d'%k,P[k],c)
C={k:[] for k in range(4)}
for k in range(1500):
    lon=R.choice([R.normal(-34,7),R.normal(30,8),R.normal(-75,8)]);d=R.uniform(13,26);z=alt(lon,d)
    if -1.6<z<2.4:x,y=pt(lon,d);C[k%4].append((x,y,z-.05,.10,.10,R.uniform(.08,.16)))
for k,c in enumerate(((.45,.20,.12),(.52,.30,.20),(.60,.56,.50),(.30,.42,.50))):caixas('c%d'%k,C[k],c)
# Cristo Redentor, de frente para quem olha da favela
cx,cy=pt(cl,cd);cz=E.reshape(nr,nl)[np.argmin(abs(D-cd)),int(round((cl+180)/360*nl))];H=1.8;pele=mat('pedra',lambda n:(.40,.40,.39),.004);print('CRISTO base',cz,math.degrees(math.atan2(cz,cd)))
def sol(perfis,ox=0,rot=None):                                                   # secoes empilhadas: (z, meia largura, meia fundura)
    v=[];f=[];N=14
    for z,w,p in perfis:v+=[(w*math.cos(a*2*math.pi/N),p*math.sin(a*2*math.pi/N),z) for a in range(N)]
    for i in range(len(perfis)-1):f+=[(i*N+a,i*N+(a+1)%N,(i+1)*N+(a+1)%N,(i+1)*N+a) for a in range(N)]
    f.append(tuple(range((len(perfis)-1)*N,len(perfis)*N)));v=np.array(v)
    if rot:v=np.stack([v[:,2]*rot,v[:,1],v[:,0]],-1)
    v=v+[0,0,ox];v=v*H+[cx,cy,cz-.02];m=bpy.data.meshes.new('cr');m.from_pydata(v.tolist(),[],f);m.materials.append(pele);o=bpy.data.objects.new('cr',m);S.collection.objects.link(o);m.polygons.foreach_set('use_smooth',[True]*len(f))
sol([(-.12,.16,.16),(.0,.16,.16),(.01,.125,.125),(.20,.12,.12)]);sol([(.20,.105,.085),(.30,.098,.078),(.55,.085,.066),(.74,.088,.062),(.86,.10,.06),(.93,.085,.05),(.955,.035,.032)])
sol([(.95,.034,.034),(.985,.044,.046),(1.03,.046,.05),(1.07,.032,.036),(1.082,.008,.008)])
for s in(1,-1):sol([(0,.075,.05),(.16,.066,.044),(.32,.050,.034),(.36,.030,.022),(.43,.022,.016),(.45,.008,.008)],.875,s)
l=bpy.data.lights.new('s','SUN');l.energy=4.6;l.color=(1,.88,.72);l.angle=.01;o=bpy.data.objects.new('s',l);S.collection.objects.link(o);o.rotation_euler=Vector((.62,.62,-.86)).to_track_quat('-Z','Y').to_euler()
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.50,.62,.85,1);W.node_tree.nodes['Background'].inputs[1].default_value=.75
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co;c.type='PANO';co.rotation_euler=(math.pi/2,0,0);c.clip_end=1000
CY=c if hasattr(c,'panorama_type') else c.cycles
S.render.film_transparent=True;S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGBA'
CY.panorama_type='EQUIRECTANGULAR';A0,A1=-8,32
import os
for nome,x0,x1,co_ in(('n',-65,65,0),('s',65,295,0)):
    if nome=='s':CY.longitude_min,CY.longitude_max=rad(-115),rad(115);co.rotation_euler=(math.pi/2,0,math.pi)
    else:CY.longitude_min,CY.longitude_max=rad(-65),rad(65)
    CY.latitude_min,CY.latitude_max=rad(A0),rad(A1);S.render.resolution_x=2048;S.render.resolution_y=640 if nome=='n' else 384;S.render.filepath=os.path.abspath(f'out/h{nome}.exr');bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(S.render.filepath);a=np.empty(len(im.pixels),np.float32);im.pixels.foreach_get(a);np.save(f'out/h{nome}.npy',a.reshape(im.size[1],im.size[0],4)[::-1]);print('HOR',nome,a[3::4].mean())
