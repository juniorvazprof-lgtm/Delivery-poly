# Prepara as trilhas para repetir sem emenda: python3 tools/musica.py PASTA_DOS_WAV   (44,1 kHz, estéreo; precisa de numpy e ffmpeg)
# De "ini" a "fim" é o trecho que repete; antes dele fica a abertura, tocada uma vez. Os pontos caem em compassos quase iguais.
import json, os, subprocess, sys, wave
import numpy as np
SR = 44100; AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ORIG = sys.argv[1]
FAIXAS = {'vila': (2.56, 77.90, -13.7), 'fabrica': (25.39, 69.02, -14.5), 'floresta': (37.71, 175.49, -14.5), 'castelo': (34.72, 110.91, -14.5)}
os.makedirs(f'{AQUI}/musica', exist_ok=True); tab = {}
for nome, (a, b, lufs) in FAIXAS.items():
    w = wave.open(f'{ORIG}/{nome}.wav'); assert w.getframerate() == SR and w.getnchannels() == 2
    x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float64) / 32768; m = x.mean(1)
    A, B, J, D = int(a * SR), int(b * SR), SR * 2, int(.04 * SR)      # ajuste fino: correlação em 2 s, até 40 ms
    ref = m[A - SR // 2:A + J]; c = [float(ref @ m[B + d - SR // 2:B + d + J]) for d in range(-D, D)]; d = int(np.argmax(c)) - D
    n = ref @ ref; q = m[B + d - SR // 2:B + d + J]; B += d
    X = int(.12 * SR); t = np.linspace(0, 1, X)[:, None]; r = max(0, c[d + D] / np.sqrt(n * (q @ q)))
    g = np.sqrt(t ** 2 + (1 - t) ** 2 + 2 * r * t * (1 - t)); y = x[:B + SR // 4].copy()   # fusão com volume constante, terminando na emenda
    y[B - X:B] = (y[B - X:B] * (1 - t) + x[A - X:A] * t) / g; y[B:] = y[A:A + len(y) - B]  # sobra igual ao recomeço: o atraso do MP3 não aparece
    y *= 10 ** ((-16 - lufs) / 20); y = np.clip(y, -1, 1)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', f'{AQUI}/musica/{nome}.mp3'], stdin=subprocess.PIPE)
    p.communicate((y * 32767).astype('<i2').tobytes()); assert p.returncode == 0
    tab[nome] = [round(A / SR, 5), round(B / SR, 5)]
    # a mudança de espectro na emenda comparada com a de cada batida do trecho
    z = np.concatenate([y[B - SR * 2:B], y[A:A + SR * 2]]).mean(1); f = lambda s, i: np.log1p(20 * np.abs(np.fft.rfft(s[i:i + 2048] * np.hanning(2048))))
    fl = lambda s, i: np.maximum(0, f(s, i) - f(s, i - 1024)).sum(); em = max(fl(z, SR * 2 + k) for k in range(-3072, 1025, 512)); mm = y.mean(1); todos = [max(fl(mm, int(i) + k) for k in range(-3072, 1025, 512)) for i in np.arange(A, B - 5000, SR * .25)]
    print(nome, 'ajuste %.1f ms' % (d / SR * 1000), 'correl %.2f' % r, 'emenda no percentil', int(np.mean(np.array(todos) < em) * 100), 'pico %.2f' % abs(y).max(), os.path.getsize(f'{AQUI}/musica/{nome}.mp3') // 1024, 'KB')
open(f'{AQUI}/src/faixas.js', 'w').write('// Gerado por tools/musica.py: [início, fim] do trecho que repete, em segundos.\nexport const FAIXAS = ' + json.dumps(tab) + ';\n')
