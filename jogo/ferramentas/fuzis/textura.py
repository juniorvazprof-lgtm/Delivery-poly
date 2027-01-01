# blender -b X-malha.blend -P textura.py -- arma pasta lado   -> UV, materiais por cálculo e mapas: cor, relevo e (oclusão, aspereza, metal)
import bpy,sys,math
n,D,N=sys.argv[sys.argv.index('--')+1:][:3];N=int(N);s=bpy.context.scene;O=[o for o in bpy.data.objects if o.type=='MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in O:
    o.select_set(True)
    while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
bpy.context.view_layer.objects.active=O[0];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(58),island_margin=.0015,area_weight=.6,correct_aspect=True);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
# anéis ocos (lados das nervuras) gastam muita folha: encolhem
from bpy_extras.mesh_utils import mesh_linked_uv_islands
for o in O:
    uv=o.data.uv_layers[0].data
    for I in mesh_linked_uv_islands(o.data):
        q=[uv[l].uv.copy() for f in I for l in o.data.polygons[f].loop_indices];x=[p.x for p in q];y=[p.y for p in q];cx,cy=(min(x)+max(x))/2,(min(y)+max(y))/2;cob=sum(o.data.polygons[f].area for f in I);bb=(max(x)-min(x))*(max(y)-min(y));A=0
        for f in I:
            u=[uv[l].uv for l in o.data.polygons[f].loop_indices];A+=abs(sum(u[i-1].x*u[i].y-u[i].x*u[i-1].y for i in range(len(u))))/2
        if len(I)>=12 and bb and A/bb<.40:
            for f in I:
                for l in o.data.polygons[f].loop_indices:uv[l].uv=((uv[l].uv.x-cx)*.3+cx,(uv[l].uv.y-cy)*.3+cy)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin=.0022);bpy.ops.object.mode_set(mode='OBJECT')
# cor, cor de variação, cor do gasto, quanto gasta, aspereza, aspereza do gasto, metal, tipo de relevo
AK=n=='ak47'
M={'aluminio':((.046,.048,.050),(.075,.078,.080),(.30,.30,.30),.55,.50,.36,.75,'fosco'),
 'aco':((.060,.066,.078),(.088,.093,.104),(.42,.41,.40),1.1,.40,.25,.95,'escovado') if AK else ((.026,.027,.028),(.046,.046,.046),(.30,.29,.28) if n!='pistola9' else (.10,.10,.10),.6,.50,.30,.85,'fosco'),
 'polimero':((.0125,.0125,.013),(.022,.022,.022),(.06,.06,.06),.35,.56,.42,0,'granulado'),'borracha':((.011,.011,.011),(.02,.02,.02),(.05,.05,.05),.2,.85,.7,0,'granulado'),
 'pente':((.050,.045,.042),(.095,.066,.048),(.32,.29,.26),.95,.50,.32,.8,'escovado') if AK else ((.135,.145,.158),(.185,.195,.205),(.42,.42,.42),.6,.46,.34,.75,'fosco'),
 'cromado':((.20,.20,.205),(.30,.30,.30),(.55,.54,.52),.8,.30,.2,1,'escovado'),'rebite':((.30,.29,.28),(.16,.15,.15),(.55,.53,.5),.6,.36,.25,1,'fosco'),
 'madeira':((.128,.044,.016),(.034,.012,.006),(.27,.14,.070),.55,.36,.56,0,'veio'),'latao':((.55,.33,.10),(.38,.22,.07),(.7,.5,.2),.2,.28,.2,1,'fosco'),'cobre':((.48,.17,.07),(.35,.12,.05),(.6,.3,.15),.2,.3,.2,1,'fosco'),'isolante':((.16,.16,.155),(.24,.235,.22),(.34,.33,.31),.5,.52,.40,0,'fosco'),'baquelite':((.030,.027,.019),(.050,.044,.030),(.13,.115,.09),.6,.50,.38,0,'granulado'),
 'punho':((.0125,.0125,.013),(.021,.021,.021),(.055,.055,.055),.4,.62,.46,0,'pontos'),'branco':((.62,.62,.58),(.5,.5,.47),(.7,.7,.66),.1,.6,.6,0,'fosco'),'furo':((.004,.004,.004),)*3+(0,.9,.9,0,'fosco')}
try:marca=bpy.data.images.load(f'{D}/marcas-{n}.png')
except RuntimeError:marca=None
for nome,(c0,c1,cg,qg,r0,rg,me,tipo) in M.items():
    m=bpy.data.materials.get(nome)
    if not m:continue
    m.use_nodes=True;t=m.node_tree;t.nodes.clear();L=t.links.new
    def no(k,**p):
        q=t.nodes.new('ShaderNode'+k)
        for a,b in p.items():setattr(q,a,b)
        return q
    def mat(op,a,b=None,c=None,lim=False):
        q=no('Math',operation=op,use_clamp=lim)
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if isinstance(v,(int,float)):q.inputs[i].default_value=v
            else:L(v,q.inputs[i])
        return q.outputs[0]
    def faixa(x,a,b):
        q=no('MapRange',interpolation_type='SMOOTHSTEP');L(x,q.inputs[0]);q.inputs[1].default_value=a;q.inputs[2].default_value=b;return q.outputs[0]
    def mix(f,a,b):
        q=no('Mix',data_type='RGBA');L(f,q.inputs[0]) if not isinstance(f,float) else None
        for i,v in((6,a),(7,b)):
            if isinstance(v,tuple):q.inputs[i].default_value=(*v,1)
            else:L(v,q.inputs[i])
        return q.outputs[2]
    g=no('NewGeometry');P=g.outputs['Position']
    def ruido(e,det=4,esc=(1,1,1)):
        mp=no('Mapping');mp.inputs['Scale'].default_value=esc;L(P,mp.inputs['Vector']);q=no('TexNoise');L(mp.outputs[0],q.inputs['Vector']);q.inputs['Scale'].default_value=e;q.inputs['Detail'].default_value=det;return q.outputs['Fac']
    def bolas():
        q=no('TexVoronoi');L(P,q.inputs['Vector']);q.inputs['Scale'].default_value=420;q.inputs['Randomness'].default_value=.12;return mat('SUBTRACT',1,faixa(q.outputs['Distance'],.18,.5))
    grande,medio,fino=ruido(22,5),ruido(110,5),ruido(900,3)
    bv=no('Bevel',samples=8);bv.inputs['Radius'].default_value=.0011;dp=no('VectorMath',operation='DOT_PRODUCT');L(bv.outputs[0],dp.inputs[0]);L(g.outputs['Normal'],dp.inputs[1]);canto=faixa(mat('SUBTRACT',1,dp.outputs['Value']),.004,.10)
    ao=no('AmbientOcclusion',samples=12);ao.inputs['Distance'].default_value=.014;A=ao.outputs['AO'];aberto=faixa(A,.35,.95)
    gasto=mat('MULTIPLY',mat('MULTIPLY',canto,aberto),mat('MULTIPLY',faixa(mat('ADD',mat('MULTIPLY',grande,.55),mat('MULTIPLY',medio,.45)),.38,.66),qg),lim=True)
    risco=mat('MULTIPLY',faixa(ruido(260,2,(1.6,.10,1.)),.70,.78),faixa(grande,.50,.66));gasto=mat('MAXIMUM',gasto,mat('MULTIPLY',risco,.5*qg),lim=True)
    if nome=='aco' and AK:   # caixa do AK: pátina lavada nas áreas de mão
        gasto=mat('MAXIMUM',gasto,mat('MULTIPLY',faixa(mat('ADD',mat('MULTIPLY',ruido(14,3,(1,.45,1)),.75),mat('MULTIPLY',fino,.25)),.40,.72),mat('MULTIPLY',aberto,.30)),lim=True)
    if tipo=='veio':
        w=ruido(34,8,(1,.085,1));w2=ruido(330,4,(1,.035,1));v=mat('ADD',mat('MULTIPLY',w,.7),mat('MULTIPLY',w2,.3));cor=mix(faixa(v,.60,.40),c0,c1);cor=mix(mat('MULTIPLY',faixa(grande,.45,.72),.5),cor,(.175,.066,.024));alt=mat('MULTIPLY',v,1.);forca=.16;dist=.0004
    else:
        cor=mix(faixa(mat('ADD',mat('MULTIPLY',grande,.5),mat('MULTIPLY',medio,.5)),.36,.68),c0,c1);alt={'fosco':fino,'granulado':ruido(1500,2),'pontos':bolas(),'escovado':ruido(420,3,(1,.12,1))}[tipo];forca={'fosco':.10,'granulado':.30,'pontos':.55,'escovado':.07}[tipo];dist=.0006 if tipo=='pontos' else .00025
    sujo=mat('MULTIPLY',mat('SUBTRACT',1,faixa(A,.25,.85)),mat('ADD',.35,mat('MULTIPLY',medio,.7)),lim=True);cor=mix(mat('MULTIPLY',sujo,.8),cor,(.016,.012,.009))
    if nome in('pente','aco') and AK:cor=mix(mat('MULTIPLY',mat('MULTIPLY',faixa(medio,.52,.72),faixa(grande,.45,.62)),.65 if nome=='pente' else .22),cor,(.085,.032,.014))
    cor=mix(gasto,cor,cg);rug=mat('ADD',r0,mat('MULTIPLY',mat('SUBTRACT',medio,.5),.28));rug=mat('ADD',mat('MULTIPLY',rug,mat('SUBTRACT',1,gasto)),mat('MULTIPLY',gasto,rg));rug=mat('ADD',rug,mat('MULTIPLY',sujo,.3),lim=True);met=mat('MULTIPLY',me,mat('SUBTRACT',1,mat('MULTIPLY',sujo,.7)),lim=True)
    if nome=='madeira':met=mat('MULTIPLY',0,met)
    bp=no('Bump');bp.inputs['Strength'].default_value=forca;bp.inputs['Distance'].default_value=dist;L(alt,bp.inputs['Height']);L(bv.outputs[0],bp.inputs['Normal']);normal=bp.outputs[0]
    if marca and nome in('aluminio','aco'):
        sp=no('SeparateXYZ');L(P,sp.inputs[0]);u=mat('DIVIDE',mat('SUBTRACT',sp.outputs[1],-.05),.30);w=mat('DIVIDE',mat('ADD',sp.outputs[2],.09),.12);cb=no('CombineXYZ');L(u,cb.inputs[0]);L(w,cb.inputs[1]);im=no('TexImage',image=marca,extension='CLIP');L(cb.outputs[0],im.inputs[0]);sc=no('SeparateColor');L(im.outputs[0],sc.inputs[0]);sn=no('SeparateXYZ');L(g.outputs['Normal'],sn.inputs[0]);lado=faixa(sn.outputs[0],.8,.95)
        fundo=mat('MULTIPLY',sc.outputs[0],lado);tinta=mat('MULTIPLY',sc.outputs[1],lado);cor=mix(mat('MULTIPLY',fundo,.75),cor,(.006,.006,.006));cor=mix(mat('MULTIPLY',tinta,.8),cor,(.55,.54,.50));b2=no('Bump',invert=True);b2.inputs['Strength'].default_value=.6;b2.inputs['Distance'].default_value=.0003;L(mat('MAXIMUM',fundo,tinta),b2.inputs['Height']);L(normal,b2.inputs['Normal']);normal=b2.outputs[0]
    out=no('OutputMaterial');ec=no('Emission');L(cor,ec.inputs[0]);ec.name='E_cor';cb=no('CombineColor');L(mat('ADD',.25,mat('MULTIPLY',A,.75)),cb.inputs[0]);L(rug,cb.inputs[1]);L(met,cb.inputs[2]);eo=no('Emission');L(cb.outputs[0],eo.inputs[0]);eo.name='E_orm';pb=no('BsdfPrincipled');L(normal,pb.inputs['Normal']);pb.name='E_nor';L(cor,pb.inputs['Base Color']);im=no('TexImage');im.name='ALVO'
s.render.engine='CYCLES';s.cycles.use_denoising=False;s.render.bake.margin=6
for p,am in(('cor',20),('orm',14),('nor',14)):
    img=bpy.data.images.new(p,N,N,float_buffer=False);img.colorspace_settings.name='sRGB' if p=='cor' else 'Non-Color'
    for m in bpy.data.materials:
        if m.use_nodes and 'ALVO' in m.node_tree.nodes:t=m.node_tree;t.links.new(t.nodes['E_'+p].outputs[0],t.nodes['Material Output'].inputs[0]);t.nodes['ALVO'].image=img;t.nodes.active=t.nodes['ALVO']
    s.cycles.samples=am;bpy.ops.object.bake(type='NORMAL' if p=='nor' else 'EMIT',use_clear=True);img.filepath_raw=f'{D}/{n}-{p}.png';img.file_format='PNG';img.save();print('@@',n,p,flush=True)
# material final, só com as imagens
f=bpy.data.materials.new('arma');f.use_nodes=True;t=f.node_tree;b=t.nodes['Principled BSDF'];I={}
for p in('cor','orm','nor'):q=t.nodes.new('ShaderNodeTexImage');q.image=bpy.data.images[p];I[p]=q
t.links.new(I['cor'].outputs[0],b.inputs['Base Color']);sc=t.nodes.new('ShaderNodeSeparateColor');t.links.new(I['orm'].outputs[0],sc.inputs[0]);t.links.new(sc.outputs[1],b.inputs['Roughness']);t.links.new(sc.outputs[2],b.inputs['Metallic']);nm=t.nodes.new('ShaderNodeNormalMap');t.links.new(I['nor'].outputs[0],nm.inputs[1]);t.links.new(nm.outputs[0],b.inputs['Normal'])
for o in O:o.data.materials.clear();o.data.materials.append(f);[setattr(p,'material_index',0) for p in o.data.polygons]
bpy.ops.wm.save_as_mainfile(filepath=f'{D}/{n}-cor.blend')
