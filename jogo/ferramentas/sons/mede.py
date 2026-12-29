import sys,numpy as np,soundfile as sf
def m(n,x):
    e=np.sqrt(np.convolve(x*x,np.ones(240)/240,'same'));p=e.max();a=max(0,int(np.argmax(abs(x)>abs(x).max()*.3))-50);y=x[a:]
    def b(s0,s1):
        z=y[int(s0*48000):int(s1*48000)];S=abs(np.fft.rfft(z*np.hanning(len(z))))**2;f=np.fft.rfftfreq(len(z),1/48000);t=S.sum()+1e-20;return ' '.join('%3.0f'%(10*np.log10(S[(f>=l)&(f<h)].sum()/t+1e-9)) for l,h in((30,150),(150,500),(500,2000),(2000,6000),(6000,16000)))
    d=[20*np.log10(np.sqrt((y[int(t*48000):int((t+.05)*48000)]**2).mean()+1e-12)/p) for t in(.05,.15,.3,.6,1.,1.6)];print('%-34s pico %.2f crista %4.1f | ataque %s | cauda %s | cai %s'%(n[:34],abs(x).max(),20*np.log10(abs(x).max()/np.sqrt((y[:4800]**2).mean())),b(0,.06),b(.12,.6),' '.join('%4.0f'%q for q in d)))
for f in sys.argv[1:]:
    if f.endswith('.raw'):x=np.fromfile(f,np.int16).reshape(-1,2).mean(1)/32768
    elif ':' in f:g,a=f.split(':');x=sf.read(g,dtype='float32')[0];x=x[int((float(a)-.02)*48000):int((float(a)+2)*48000)]
    else:x=sf.read(f,dtype='float32')[0]
    if x.ndim>1:x=x.mean(1)
    m(f.split('/')[-1],x)
