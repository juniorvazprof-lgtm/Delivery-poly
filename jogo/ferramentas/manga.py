import numpy as np
from PIL import Image
src=open('ass.py').read();exec(src[src.index('def ruido'):src.index('def verts')])
W,Hh=512,512;th,t=np.meshgrid(np.arange(W)/W*2*np.pi,np.arange(Hh)/Hh);t=t.ravel();th=th.ravel()
b=np.stack([t*9+np.sin(th*2)*.9+np.cos(th+1)*1.1,np.cos(th)*1.3,np.sin(th)*1.3],1);c=np.clip(1-np.abs(fbm(b,2,3)-.5)*4,0,1)**2;b2=b*[1.9,1.6,1.6]+7;c2=np.clip(1-np.abs(fbm(b2,2,9)-.5)*4,0,1)**2
h=(c*1.0+c2*.45)*.9;h+=.12*np.exp(-((t-.03)/.006)**2)-.2*np.exp(-((t-.045)/.004)**2);tr=(np.sin(th*150)*np.sin(t*900))*.012;H=(h).reshape(Hh,W);D=H+tr.reshape(Hh,W)+(fbm(np.stack([np.cos(th)*40,np.sin(th)*40,t*150],1),2,5).reshape(Hh,W)-.5)*.06
gx=(np.roll(D,-1,1)-np.roll(D,1,1))*W/2;gy=np.gradient(D,axis=0)*Hh;k=.014;n=np.dstack([-gx*k*1.0,-gy*k*.9,np.ones_like(D)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
Image.fromarray(((n*.5+.5)*255).astype(np.uint8)[::-1]).save('sold/manga-n.webp',quality=88,method=6)
s=(.50+.42*np.clip(H,0,1.2)/1.2)*(.85+.3*fbm(b*3,3,20).reshape(Hh,W));Image.fromarray((np.clip(s,0,1)*255).astype(np.uint8)[::-1]).convert('RGB').save('sold/manga-c.webp',quality=82,method=6)
json=__import__('json');json.dump([[round(float(x),3) for x in H[int(i*(Hh-1)/40)][(np.arange(24)*W//24)]] for i in range(41)],open('sold/manga.json','w'))
