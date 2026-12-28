import numpy as np,soundfile as sf,sys
from scipy.signal import butter,sosfiltfilt
SR=48000
def le(n):return sf.read(f'wav/{n}.wav',dtype='float32')[0]
def hp(x,f):return sosfiltfilt(butter(2,f,'high',fs=SR,output='sos'),x).astype(np.float32)
def env(x,ms=8):k=int(SR*ms/1000);return np.sqrt(np.convolve(x*x,np.ones(k)/k,'same')+1e-12)
# acha golpes: subida rapida acima do piso de ruido, com intervalo minimo
def golpes(x,gap=.25,db=14):
    e=20*np.log10(env(hp(x,120)));h=SR//100;e=e[::h];ruido=np.percentile(e,20);r=[];i=2
    while i<len(e)-3:
        if e[i]>ruido+db and e[i]>=e[max(0,i-3):i+6].max()-1e-6:
            j=i
            while j>0 and e[j]>e[i]-18 and i-j<8:j-=1
            r.append((j*h,e[i]-ruido));i+=int(gap*100)
        else:i+=1
    return r,ruido
if __name__=='__main__':
    for n in sys.argv[1:]:
        x=le(n);g,ru=golpes(x);d=np.diff([a for a,_ in g])/SR
        print(n,'dur %.1f'%(len(x)/SR),'golpes',len(g),'intervalo %.2f'%(np.median(d) if len(d) else 0),'ruido %.0f'%ru,'pico %.2f'%abs(x).max(),'snr',np.round([b for _,b in g[:8]]).astype(int))
