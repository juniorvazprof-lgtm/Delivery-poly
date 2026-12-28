import json,struct,numpy as np
CT={np.dtype('f4'):5126,np.dtype('u2'):5123,np.dtype('u1'):5121,np.dtype('u4'):5125}
class G:
    def __init__(s,base=None):
        s.j={'asset':{'version':'2.0'},'buffers':[{}],'bufferViews':[],'accessors':[],'meshes':[],'nodes':[],'materials':[],'textures':[],'images':[],'samplers':[{'wrapS':10497,'wrapT':10497,'minFilter':9987,'magFilter':9729}]};s.b=b''
        if base:
            d=open(base,'rb').read();n=struct.unpack('<I',d[12:16])[0];s.src=json.loads(d[20:20+n]);s.sb=d[28+n:]
    def bv(s,by,alvo=None):
        s.b+=b'\0'*(-len(s.b)%4);v={'buffer':0,'byteOffset':len(s.b),'byteLength':len(by)};
        if alvo:v['target']=alvo
        s.b+=by;s.j['bufferViews'].append(v);return len(s.j['bufferViews'])-1
    def ac(s,a,t,alvo=None,lim=False,norm=False):
        a=np.ascontiguousarray(a);d={'bufferView':s.bv(a.tobytes(),alvo),'componentType':CT[a.dtype],'count':len(a),'type':t}
        if lim:d['min']=np.atleast_1d(a.min(0)).tolist();d['max']=np.atleast_1d(a.max(0)).tolist()
        if norm:d['normalized']=True
        s.j['accessors'].append(d);return len(s.j['accessors'])-1
    def img(s,f):
        s.j['images'].append({'bufferView':s.bv(open(f,'rb').read()),'mimeType':'image/webp' if f.endswith('webp') else 'image/jpeg'});t={'sampler':0}
        if f.endswith('webp'):t['extensions']={'EXT_texture_webp':{'source':len(s.j['images'])-1}};s.j['extensionsUsed']=s.j['extensionsRequired']=['EXT_texture_webp']
        else:t['source']=len(s.j['images'])-1
        s.j['textures'].append(t);return len(s.j['textures'])-1
    def copia(s,i):                                   # acessor do arquivo de origem
        a=dict(s.src['accessors'][i]);v=s.src['bufferViews'][a['bufferView']];o=v.get('byteOffset',0);c=s.__dict__.setdefault('cc',{});k=a['bufferView'];c[k]=c[k] if k in c else s.bv(s.sb[o:o+v['byteLength']]);a['bufferView']=c[k];s.j['accessors'].append(a);return len(s.j['accessors'])-1
    def grava(s,f):
        s.b+=b'\0'*(-len(s.b)%4);s.j['buffers'][0]['byteLength']=len(s.b);s.j={k:v for k,v in s.j.items() if v!=[]};q=json.dumps(s.j,separators=(',',':')).encode();q+=b' '*(-len(q)%4)
        open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(q)+len(s.b))+struct.pack('<I4s',len(q),b'JSON')+q+struct.pack('<I4s',len(s.b),b'BIN\0')+s.b)
