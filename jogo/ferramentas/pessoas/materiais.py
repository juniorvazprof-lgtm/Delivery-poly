# Materiais do modelo fino: tecido com trama, desbote e poeira, couro, plástico, metal, pele com tatuagem.
import bpy,numpy as np
def lin(c):c=np.array(c,float)/255;return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def novo(nome,cor,rug=.85,trama=0,desbote=.25,poeira=.25,mancha=.25,metal=0,img=None,esc=1.,terra=(128,112,92),relevo=.0,seed=0,listra=None,sola=None):
    m=bpy.data.materials.new(nome);m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=0
    g=N.new('ShaderNodeNewGeometry');gp=N.new('ShaderNodeTexCoord');pos=gp.outputs['Object'];rgb=N.new('ShaderNodeRGB');rgb.outputs[0].default_value=(*lin(cor),1);s=rgb.outputs[0]
    def mix(f,a,c,tipo='MIX'):x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=tipo;L.new(f,x.inputs[0]) if not isinstance(f,(int,float)) else setattr(x.inputs[0],'default_value',f);L.new(a,x.inputs[6]);L.new(c,x.inputs[7]) if hasattr(c,'links') else setattr(x.inputs[7],'default_value',(*c,1));return x.outputs[2]
    def ruido(e,d=4,r=.55):x=N.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=e;x.inputs['Detail'].default_value=d;x.inputs['Roughness'].default_value=r;mp=N.new('ShaderNodeMapping');mp.inputs['Location'].default_value=(seed*3.1,seed*1.7,0);L.new(pos,mp.inputs[0]);L.new(mp.outputs[0],x.inputs['Vector']);return x.outputs['Fac']
    def faixa(x,a,c,va=0,vb=1):r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=a;r.inputs[2].default_value=c;r.inputs[3].default_value=va;r.inputs[4].default_value=vb;L.new(x,r.inputs[0]);return r.outputs[0]
    def conta(op,a,c):
        x=N.new('ShaderNodeMath');x.operation=op
        for i,q in enumerate((a,c)):L.new(q,x.inputs[i]) if hasattr(q,'links') else setattr(x.inputs[i],'default_value',q)
        return x.outputs[0]
    if img:
        x=N.new('ShaderNodeTexImage');x.image=bpy.data.images.load(img) if isinstance(img,str) else img;x.interpolation='Closest' if esc!=1 else 'Cubic';u=N.new('ShaderNodeUVMap');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(esc,esc,1);L.new(u.outputs[0],mp.inputs[0]);L.new(mp.outputs[0],x.inputs[0]);s=x.outputs[0]
    sp=N.new('ShaderNodeSeparateXYZ');L.new(pos,sp.inputs[0])
    if listra:                                        # (y0,y1,cor) faixas horizontais, ou ('x',largura,cor) listras verticais
        for l in listra:
            if l[0]=='x':q=conta('GREATER_THAN',conta('SINE',conta('MULTIPLY',sp.outputs[0],6.2832/l[1]),0),0)
            else:q=conta('MULTIPLY',conta('GREATER_THAN',sp.outputs[2],l[0]),conta('LESS_THAN',sp.outputs[2],l[1]))
            s=mix(q,s,tuple(lin(l[2])))
    if sola:s=mix(conta('LESS_THAN',sp.outputs[2],.026),s,tuple(lin(sola)))
    if mancha:s=mix(faixa(ruido(5,6,.65),.35,.7,0,mancha),s,(.0,.0,.0)) if 0 else mix(faixa(ruido(6,6,.65),.3,.75,0,1),mix(1.,s,(1-mancha,)*3,'MULTIPLY'),mix(1.,s,(1+mancha*.5,)*3,'MULTIPLY'))
    if desbote:                                       # quina gasta clareia, dobra funda escurece
        p=g.outputs['Pointiness'];cl=mix(.22,s,(.42,.40,.37));s=mix(conta('MULTIPLY',faixa(p,.51,.60),desbote),s,cl);s=mix(faixa(p,.495,.44,0,.45),s,(.0,.0,.0))
    ao=N.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.05;ao.samples=6;s=mix(faixa(ao.outputs['AO'],1,.15,0,.55),s,(.004,.004,.004))
    if poeira:s=mix(conta('MULTIPLY',faixa(sp.outputs[2],.55,.0,.12,1),conta('MULTIPLY',faixa(ruido(11,8,.7),.35,.7),poeira)),s,tuple(lin(terra)))
    if trama:
        w=N.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=trama;w.bands_direction='DIAGONAL';L.new(pos,w.inputs['Vector']);s=mix(faixa(w.outputs['Fac'],0,1,0,.14),s,(0,0,0))
    L.new(s,b.inputs['Base Color'])
    if relevo:bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.6;bu.inputs['Distance'].default_value=relevo;L.new(ruido(420 if relevo<.0008 else 90,3),bu.inputs['Height']);L.new(bu.outputs[0],b.inputs['Normal'])
    m['rug']=rug;return m
