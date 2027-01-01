# blender -b -P modela.py -- m16|ak47 pasta   -> grava o .blend e as fotos da malha
import bpy,sys,os,math,importlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from mathutils import Vector
n,D=sys.argv[sys.argv.index('--')+1:][:2];bpy.ops.wm.read_factory_settings(use_empty=True)
R=importlib.import_module(n).faz();T=0
for k,o in R.items():
    o.data.calc_loop_triangles();t=len(o.data.loop_triangles);T+=t;print('@@',n,k,t,'tri',[round(c*1000) for c in o.location])
print('@@',n,'total',T);bpy.ops.wm.save_as_mainfile(filepath=f'{D}/{n}-malha.blend')
