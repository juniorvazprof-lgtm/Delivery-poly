"""python reel_audio.py <narracao.wav 48k> <saida.wav> : corta a voz e soma trilha discreta"""
import numpy as np, soundfile as sf, sys
v, sr = sf.read(sys.argv[1]); n = 20*sr; t = np.arange(n)/sr; rng = np.random.default_rng(5); vo = np.zeros(n)
for a, b, o in ((.2, 5.62, 0), (22.7, 36.15, 5.5)):
    x = v[int(a*sr):int(b*sr)].copy(); f = sr//50; x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); vo[int(o*sr):int(o*sr)+len(x)] += x
m = np.zeros(n)
def note(t0, fr, g, d=1.6):     # piano eletrico suave
    global m; u = t-t0; on = u >= 0; u = np.clip(u, 0, 30); m += g*on*np.exp(-u/d)*(1-np.exp(-u*220))*(np.sin(2*np.pi*fr*u)+.35*np.sin(4*np.pi*fr*u)*np.exp(-u*3)+.12*np.sin(6*np.pi*fr*u)*np.exp(-u*6))
b = 60/96
for i in range(int(18.6/b*2)):  # arpejo menor
    ch = [(146.8, 220, 293.7, 349.2), (116.5, 174.6, 233.1, 293.7), (98, 146.8, 196, 293.7), (110, 164.8, 220, 277.2)][int(i//8) % 4]; note(i*b/2, ch[[0, 1, 2, 3, 2, 1, 3, 2][i % 8]], .030, .8)
    if i % 8 == 0: note(i*b/2, ch[0]/2, .085, 2.4)
def soft(t0, fr=880, g=.05, k=30): global m; u = np.clip(t-t0, 0, 30); m += g*(t >= t0)*np.exp(-u*k)*np.sin(2*np.pi*fr*u)
def swish(a, d, g):
    global m; w = rng.normal(size=n); c = np.cumsum(np.insert(w, 0, 0)); w = np.pad((c[14:]-c[:-14])/14, (0, 13)); e = np.clip((t-a)/d, 0, 1); m += g*w*np.sin(np.pi*e)**2
swish(4.8, 1.2, .16); swish(6.55, .8, .12); swish(7.55, .8, .12); swish(9.6, 1.6, .07); swish(16.2, 1.4, .07)
for a in (10.14, 10.76, 11.5, 11.9, 14.16): soft(a, 1175); soft(a, 587, .05, 14)
for a in (16.5, 17.18): soft(a, 392, .06, 18)
soft(18.35, 130, .22, 7)
e = np.convolve(abs(vo), np.ones(sr//5)/(sr//5), 'same'); m *= 1-.5*np.clip(e/.05, 0, 1); m *= np.interp(t, [0, .2, 18.9, 20], [0, 1, 1, 0])
x = vo*1.1+m*1.5; x = np.tanh(x*1.05)/1.05; x *= min(1, .88/abs(x).max()); sf.write(sys.argv[2], np.stack([x, x], 1), sr)
