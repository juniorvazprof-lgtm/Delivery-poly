// Preferencias guardadas so neste navegador.
const K = 'sinal.pref', tocavel = matchMedia('(pointer:coarse)').matches;
export const pref = { nivel: tocavel ? 'baixo' : 'medio', modo: 'assistido', camera: 12, sens: 1, som: true, imagem: 'analogica', paleta: 'branco', formato: 'cheia', neve: false, borrao: 'normal', melhores: {} };
try { Object.assign(pref, JSON.parse(localStorage.getItem(K) || '{}')); } catch { /* sem armazenamento: usa o padrao */ }
export const guardar = () => { try { localStorage.setItem(K, JSON.stringify(pref)); } catch { /* idem */ } };
export const NIVEIS = {
  baixo: { nome: 'Baixo', escala: .75, dpr: 1.25, msaa: 0, sombra: 1024, passoSombra: 3, grama: 0, perto: 60, part: 260, pbr: false },
  medio: { nome: 'Médio', escala: 1, dpr: 1.5, msaa: 2, sombra: 2048, passoSombra: 2, grama: 5000, perto: 95, part: 480, pbr: true },
  alto: { nome: 'Alto', escala: 1, dpr: 2, msaa: 4, sombra: 4096, passoSombra: 1, grama: 14000, perto: 140, part: 800, pbr: true },
};
export const MOVE = { normal: 1, fraco: .4, nenhum: 0 }, move = () => MOVE[pref.borrao] ?? 1;   // borrao e tremor da imagem
export const nivel = () => NIVEIS[pref.nivel] || NIVEIS.medio;
export const toque = tocavel;
