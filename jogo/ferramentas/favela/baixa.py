import json,urllib.request as u,os,sys
from concurrent.futures import ThreadPoolExecutor as P
def g(x):
    return u.urlopen(u.Request(x,headers={'User-Agent':'asset-fetch/1.0'}),timeout=50).read()
T='clay_block_wall large_red_bricks red_brick_03 red_laterite_soil_stones brown_mud_dry concrete_wall_008 dry_mud_field_001 rusty_corrugated_iron'.split()
M='boombox dirty_football wooden_ladder small_lpg_tank shrub_03 potted_plant_01 weed_plant_02 plastic_jerrycan old_bed_frame'.split()
def tex(n):
    try:
        f=json.loads(g(f'https://api.polyhaven.com/files/{n}'))
        for k,s in(('Diffuse','d'),('nor_gl','n'),('Rough','r')):
            if k in f:open(f'ph/tex/{n}-{s}.jpg','wb').write(g(f[k]['1k']['jpg']['url']))
        return n+' ok'
    except Exception as e:return n+' '+repr(e)
def mod(n):
    try:
        f=json.loads(g(f'https://api.polyhaven.com/files/{n}'))['gltf']['1k']['gltf'];d=f'ph/mod/{n}/';os.makedirs(d,exist_ok=True);open(d+'m.gltf','wb').write(g(f['url']))
        for k,v in f['include'].items():
            p=os.path.normpath(d+k);assert p.startswith('ph/mod/'+n);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(g(v['url']))
        j=json.load(open(d+'m.gltf'));A=j['accessors'];return f"{n}: tri {sum(A[p['indices']]['count'] for m in j['meshes'] for p in m['primitives'])//3} mats {len(j['materials'])} malhas {len(j['meshes'])}"
    except Exception as e:return n+' '+repr(e)
with P(12) as p:
    for r in list(p.map(tex,T))+list(p.map(mod,M)):print(r)
