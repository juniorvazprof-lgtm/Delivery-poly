// Quanto já chegou do que é preciso para jogar. O total de cada mapa (em KB) é medido, porque nem todo servidor informa o tamanho dos arquivos.
export const KB = { base: 7630, favela: 13160, vila: 10160, armazem: 5050, casa: 8370, galpao: 1 };
let aviso = null, total = 1, veio = new Map(), maior = 0;
export const soma = () => { let s = 0; for (const v of veio.values()) s += v; return s / 1024; };
export function contar(partes, f) { total = Math.max(1, partes.reduce((s, p) => s + KB[p], 0)); veio = new Map(); maior = 0; aviso = f; f?.(0); }
export function chegou(url, bytes) { veio.set(url, bytes); if (!aviso) return; const p = Math.min(99, Math.floor(soma() / total * 100)); if (p > maior) aviso(maior = p); }
export const chega = () => { aviso = null; };
