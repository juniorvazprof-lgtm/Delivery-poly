"""Trilha sintetizada: motor, varredura e impactos. python audio.py saida.wav"""
import numpy as np, sys, wave
sr = 48000; n = 5*sr; t = np.arange(n)/sr; rng = np.random.default_rng(3); C1, C2 = 1.5, 74/24
def lp(x, k): c = np.cumsum(np.insert(x, 0, 0)); y = (c[k:]-c[:-k])/k; return np.pad(y, (0, len(x)-len(y)))
f = 92-10*np.clip(t/1.5, 0, 1); ph = 2*np.pi*np.cumsum(f)/sr
eng = sum(np.sin(ph*k+k*k*.7)/k**.8 for k in range(1, 12))*(1+.35*np.sin(ph/2)); eng += lp(rng.normal(size=n), 24)*3
env = np.interp(t, [0, .15, 1.45, 1.55, 3.0, 5], [0, .9, 1, .22, .12, .0]); mix = eng*env*.085
pad = sum(np.sin(2*np.pi*a*t+p) for a, p in ((55, 0), (82.4, 1), (110.3, 2), (164.8, .5)))*np.interp(t, [0, 1.4, 1.8, 4.6, 5], [.15, .3, 1, 1, 0])*.045; mix += pad
def hit(t0, g=1):
    global mix; u = t-t0; m = u >= 0; e = np.where(m, np.exp(-np.clip(u, 0, 9)*5), 0)
    mix = mix+g*e*np.sin(2*np.pi*(48*np.clip(u, 0, 9)+9*(1-np.exp(-np.clip(u, 0, 9)*22))))*.5+g*np.where(m, np.exp(-np.clip(u, 0, 9)*28), 0)*lp(rng.normal(size=n), 6)*.35
def whoosh(a, b, g):
    global mix; e = np.clip((t-a)/(b-a), 0, 1); mix = mix+g*lp(rng.normal(size=n), 10)*np.where((t > a) & (t < b), e**2.5, 0)
def tick(t0, fr=1400, g=.07):
    global mix; u = t-t0; mix = mix+g*np.where(u >= 0, np.exp(-np.clip(u, 0, 9)*38), 0)*np.sin(2*np.pi*fr*u)
hit(C1); hit(C2, 1.1); whoosh(1.1, C1, .7); whoosh(2.65, C2, .8)
for i, d in enumerate((3, 7, 11, 16)): tick(C1+d/24, 1100+140*i)
for i, d in enumerate((19, 22, 24, 28)): tick(C2+(d-3)/24, 900+110*i, .10)
hit(C2+25/24, .45)
mix = np.tanh(mix*1.25); mix *= .85/abs(mix).max(); mix[-2400:] *= np.linspace(1, 0, 2400)
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix*32767).astype('<i2').tobytes())
