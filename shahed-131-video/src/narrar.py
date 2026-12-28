"""python narrar.py <voz> <saida.wav> [velocidade] : narracao pt com Supertonic 3 + tratamento leve"""
import sys, os, subprocess, numpy as np, soundfile as sf
from supertonic import TTS
H = os.path.dirname(os.path.abspath(__file__)); v, out = sys.argv[1:3]; sp = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
t = TTS(intra_op_num_threads=int(os.environ.get('THR', '4'))); st = t.get_voice_style(v); sr = t.sample_rate; A = []
for l in [x.strip().replace('Shahed', 'Xarréd') for x in open(os.path.join(H, 'narracao.txt'), encoding='utf8') if x.strip()]:
    w = np.asarray(t.synthesize(l, st, total_steps=16, speed=sp, lang='pt', silence_duration=.28)[0]).squeeze()
    i = np.where(abs(w) > .01)[0]; w = w[max(0, i[0]-900):i[-1]+3500].copy(); w[-900:] *= np.linspace(1, 0, 900); A += [w, np.zeros(int(.42*sr))]
sf.write(out+'.raw.wav', np.concatenate([np.zeros(sr//5)]+A), sr)
subprocess.run(['ffmpeg','-v','error','-y','-i',out+'.raw.wav','-af','highpass=f=70,deesser=i=0.25,acompressor=threshold=-20dB:ratio=2.5:attack=12:release=160,equalizer=f=3200:t=q:w=1.2:g=1.5,loudnorm=I=-16:TP=-1.5:LRA=7','-ar','48000','-ac','1',out], check=True); os.remove(out+'.raw.wav')
