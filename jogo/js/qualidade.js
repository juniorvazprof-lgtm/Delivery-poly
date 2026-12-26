// Os 3 niveis graficos. Tudo pode ser trocado durante o jogo.
export const NIVEIS = {
  baixo: { nome: 'Baixo', desc: 'Celular simples ou bateria fraca', escala: 1, reflexo: 0, env: false, normais: false, chuva: 350, vapor: 10, pos: false, texMax: 1024 },
  medio: { nome: 'Médio', desc: 'Reflexos no piso e na rua', escala: 1.5, reflexo: 0.35, env: true, normais: true, chuva: 1000, vapor: 18, pos: false, texMax: 2048 },
  alto: { nome: 'Alto', desc: 'Reflexos nítidos e brilho dos letreiros', escala: 2, reflexo: 0.6, env: true, normais: true, chuva: 2200, vapor: 28, pos: true, texMax: 2048 }
};
export const movel = matchMedia('(pointer:coarse)').matches;
const ler = k => { try { return localStorage.getItem('luar.' + k); } catch { return null; } };
export const salvar = (k, v) => { try { localStorage.setItem('luar.' + k, v); } catch { /* sem armazenamento */ } };
export const pref = { nivel: NIVEIS[ler('nivel')] ? ler('nivel') : movel ? ((navigator.deviceMemory || 4) < 4 ? 'baixo' : 'medio') : 'alto', som: ler('som') !== '0', sens: +ler('sens') || 1, fps: ler('fps') === '1', nome: ler('nome') || '' };
