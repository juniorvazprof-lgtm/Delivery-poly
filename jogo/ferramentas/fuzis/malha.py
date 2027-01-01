# Ferramentas de malha simples para as armas. Medidas em mm no espaço do jogo: +Z cano, +Y cima, -X lado direito de quem atira.
import bpy,bmesh,math
from mathutils import Vector,Matrix
PARTES={}                                   # nó -> lista de objetos
def mundo(x,y,z):return Vector((x,-z,y))/1000
def _novo(nome,bm,no,mat):
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(nome);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(nome,me);bpy.context.collection.objects.link(o)
    me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat));PARTES.setdefault(no,[]).append(o);return o
def cantos(p):                              # (z,y,raio) vira arco
    r=[];n=len(p)
    for i,q in enumerate(p):
        if len(q)<3 or not q[2]:r.append((q[0],q[1]));continue
        a=Vector(p[i-1][:2]);b=Vector(q[:2]);c=Vector(p[(i+1)%n][:2]);u=(a-b);v=(c-b);d=min(q[2],u.length*.49,v.length*.49);k=3
        u.normalize();v.normalize();s=b+u*d;e=b+v*d
        for j in range(k+1):t=j/k;w=(1-t)**2*s+2*t*(1-t)*b+t*t*e;r.append((w.x,w.y))
    return r
def ext(p,w,no='corpo',mat='aco',x=0,b=.7,furos=()):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=max(.01,w/2-b);cu.bevel_depth=b;cu.bevel_resolution=0;cu.offset=-b
    for L in [p,*furos]:
        L=cantos(L);s=cu.splines.new('POLY');s.points.add(len(L)-1);s.use_cyclic_u=True
        for q,c in zip(s.points,L):q.co=(c[0],c[1],0,1)
    o=bpy.data.objects.new('c',cu);bpy.context.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.002)
    for v in bm.verts:z,y,X=v.co;v.co=mundo(X+x,y,z)
    return _novo('ext',bm,no,mat)
def _aneis(R,no,mat,tampa=True):
    bm=bmesh.new();V=[[bm.verts.new(mundo(*q)) for q in r] for r in R]
    for a,b in zip(V,V[1:]):
        n=len(a)
        for i in range(n):
            f=[a[i],a[(i+1)%n],b[(i+1)%n],b[i]]
            try:bm.faces.new(f)
            except ValueError:pass
    if tampa:bm.faces.new(V[0]);bm.faces.new(V[-1])
    return _novo('loft',bm,no,mat)
def torno(pr,no='corpo',mat='aco',x=0,y=0,seg=16,tampa=True):     # pr: (z,raio)
    return _aneis([[(x+r*math.cos(t*2*math.pi/seg+.196),y+r*math.sin(t*2*math.pi/seg+.196),z) for t in range(seg)] for z,r in pr],no,mat,tampa)
def tubo(a,b,r0,r1=None,no='corpo',mat='aco',seg=12,chanfro=0):    # entre dois pontos (x,y,z)
    a=Vector(a);b=Vector(b);r1=r0 if r1 is None else r1;d=(b-a);L=d.length;d/=L;u=d.cross(Vector((0,1,0)));u=u.normalized() if u.length>.1 else Vector((1,0,0));v=d.cross(u)
    P=[(0,r0),(L,r1)] if not chanfro else [(0,r0-chanfro),(chanfro,r0),(L-chanfro,r1),(L,r1-chanfro)]
    return _aneis([[a+d*t+u*r*math.cos(k*2*math.pi/seg)+v*r*math.sin(k*2*math.pi/seg) for k in range(seg)] for t,r in P],no,mat)
def loft(S,no='corpo',mat='aco',seg=20,x=0,tampa=True):            # S: (ponta A (z,y), ponta B (z,y), meia largura, expoente)
    R=[]
    for A,B,w,e in S:
        A=Vector(A);B=Vector(B);c=(A+B)/2;d=(B-A)/2;r=[]
        for k in range(seg):
            t=(k+.5)*2*math.pi/seg;co,si=math.cos(t),math.sin(t);p=c+d*math.copysign(abs(co)**(2/e),co);r.append((x+w*math.copysign(abs(si)**(2/e),si),p.y,p.x))
        R.append(r)
    return _aneis(R,no,mat,tampa)
def frac(S,t0,t1,mais,e=6):                                        # faixa (nervura) ao longo de um loft
    return [((Vector(A).lerp(Vector(B),t0)),(Vector(A).lerp(Vector(B),t1)),w+mais,e) for A,B,w,_ in S]
def suave(S,n=2):                                                    # curva de Catmull-Rom entre as seções
    from mathutils import Vector as V
    F=[list(V(A))+list(V(B))+[w,e] for A,B,w,e in S];r=[]
    for i in range(len(F)-1):
        p=[F[max(i-1,0)],F[i],F[i+1],F[min(i+2,len(F)-1)]]
        for k in range(n):t=k/n;r.append([.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a,b,c,d in zip(*p)])
    return [((q[0],q[1]),(q[2],q[3]),q[4],q[5]) for q in r+[F[-1]]]
def fita(P,esp,w,no='corpo',mat='aco',x=0,b=.5):
    P=[Vector(p) for p in P];D=[];E=[]
    for i,p in enumerate(P):
        t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();n=Vector((-t.y,t.x))*esp/2;D.append(p+n);E.append(p-n)
    return ext([tuple(q) for q in D+E[::-1]],w,no,mat,x,b)
def corta(o,caixas):                                               # caixas: ((x0,x1),(y0,y1),(z0,z1)[,rot])
    for c in caixas:
        (x0,x1),(y0,y1),(z0,z1)=c[:3];bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts:v.co=mundo(x0+(v.co.x+.5)*(x1-x0),y0+(v.co.y+.5)*(y1-y0),z0+(v.co.z+.5)*(z1-z0))
        if len(c)>3:bmesh.ops.rotate(bm,verts=bm.verts,cent=mundo(0,0,0),matrix=Matrix.Rotation(c[3],3,'Y'))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('k');bm.to_mesh(me);bm.free();[me.materials.append(q) for q in o.data.materials[:1]];k=bpy.data.objects.new('k',me);bpy.context.collection.objects.link(k)
        m=o.modifiers.new('b','BOOLEAN');m.object=k;m.solver='EXACT';bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='b');bpy.data.objects.remove(k)
    return o
def cartucho(z,y,L,r,no,ponta=.42):                                 # bala no topo do carregador
    torno([(z,r*.96),(z+1,r),(z+L*(1-ponta),r*.94),(z+L*(1-ponta)+3,r*.66),(z+L*.72,r*.64)],no,'latao',y=y,seg=10);torno([(z+L*.7,r*.6),(z+L*.86,r*.45),(z+L,r*.12)],no,'cobre',y=y,seg=10)
def vira(o,ang,y=0):                                                # gira a peça em volta do cano (ou de um eixo paralelo, na altura y)
    R=Matrix.Translation(mundo(0,y,0))@Matrix.Rotation(ang,4,'Y')@Matrix.Translation(-mundo(0,y,0));o.data.transform(R);return o
def trilho(z0,z1,y0,y1,w=21,ang=0,no='corpo',mat='aluminio',passo=10.,x=0):  # trilho com dentes; base em y0, topo em y1
    n=max(1,round((z1-z0)/passo));p=(z1-z0)/n;h=(y1-y0)*.5;P=[(z0,y0)]
    for i in range(n):a=z0+p*i;P+=[(a+p*.24,y0+h),(a+p*.24,y1),(a+p*.76,y1),(a+p*.76,y0+h)]
    return vira(ext(P+[(z1,y0)],w,no,mat,x,.35),ang)
def oco(z0,z1,R,r,no='corpo',mat='aluminio',x=0,y=0,seg=20):        # cano aberto nas duas pontas
    return torno([(z0,R-.6),(z0+.6,R),(z1-.6,R),(z1,R-.6),(z1,r),(z0,r),(z0,R-.6)],no,mat,x,y,seg,False)
def deforma(f,nos=None):                                            # muda de lugar tudo o que já foi feito: f(x,y,z) -> (x,y,z), em mm
    for no,L in PARTES.items():
        if nos and no not in nos:continue
        for o in L:
            for v in o.data.vertices:X,Y,Z=v.co*1000;v.co=mundo(*f(X,Z,-Y))
def junta(origens):
    R={}
    for no,L in PARTES.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in L:o.select_set(True)
        bpy.context.view_layer.objects.active=L[0]
        if len(L)>1:bpy.ops.object.join()
        o=bpy.context.view_layer.objects.active;o.name=o.data.name=no;p=mundo(*origens.get(no,(0,0,0)));o.data.transform(Matrix.Translation(-p));o.location=p
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-5);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bm.to_mesh(o.data);bm.free()
        for f in o.data.polygons:f.use_smooth=True
        o.data.use_auto_smooth=True;o.data.auto_smooth_angle=math.radians(38);R[no]=o
    return R
