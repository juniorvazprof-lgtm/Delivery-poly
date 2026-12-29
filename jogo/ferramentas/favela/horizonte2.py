import numpy as np
from PIL import Image
for n in 'ns':
    a=np.load(f'out/h{n}.npy');al=a[...,3:];c=np.where(al>1e-3,a[...,:3]/np.maximum(al,1e-3),[.62,.70,.80]);s=np.clip(c,0,1);s=np.where(s<=.0031308,s*12.92,1.055*s**(1/2.4)-.055);Image.fromarray((np.dstack([s,al.clip(0,1)])*255+.5).astype(np.uint8)).save(f'out/horizonte-{n}.webp',quality=86,method=6)
    b=Image.open(f'out/horizonte-{n}.webp').convert('RGBA');f=Image.new('RGBA',b.size,(200,214,232,255));f.alpha_composite(b);f.convert('RGB').save(f'h{n}.png')
