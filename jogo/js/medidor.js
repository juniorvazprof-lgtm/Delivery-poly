// Registro de desempenho, para comparar aparelhos: um resumo por minuto de jogo, guardado só neste aparelho. Nada é enviado.
const CHAVE = 'bodycam-medida', FAIXAS = 251;
export class Medidor {
  constructor(renderer) { this.r = renderer; this.ligado = false; try { this.d = JSON.parse(localStorage.getItem(CHAVE)); } catch { /* sem armazenamento */ } if (!Array.isArray(this.d?.min)) this.d = { min: [], total: 0 }; this.zera(); }
  zera() { this.a = { h: new Uint32Array(FAIXAS), n: 0, ms: 0, cpu: 0, pior: 0, des: 0, tri: 0, res: '' }; }
  onde(x) { if (this.lugar && this.lugar !== x) this.fecha(); this.lugar = x; }
  quadro(ms, cpu, info, rt) {
    if (ms <= 0 || ms > 2000) return;   // aba escondida ou volta do menu
    const a = this.a; a.h[Math.min(FAIXAS - 1, Math.round(ms))]++; a.n++; a.ms += ms; a.cpu += cpu; a.pior = Math.max(a.pior, ms); a.des = Math.max(a.des, info.calls); a.tri = Math.max(a.tri, info.triangles); a.res = `${rt.width}x${rt.height}`; if (a.ms >= 60000) this.fecha();
  }
  corte(p) { let s = 0; for (let i = 0; i < FAIXAS; i++) if ((s += this.a.h[i]) >= this.a.n * p) return i; return FAIXAS - 1; }
  linha() { const a = this.a, m = performance.memory?.usedJSHeapSize; return { l: this.lugar || '', s: Math.round(a.ms / 1000), q: +(a.n / a.ms * 1000).toFixed(1), p: this.corte(.95), w: Math.round(a.pior), g: +(a.h.reduce((s, v, i) => s + (i > 40 ? v : 0), 0) / a.n * 100).toFixed(1), c: +(a.cpu / a.n).toFixed(1), d: a.des, t: Math.round(a.tri / 1000), r: a.res, m: m ? Math.round(m / 1048576) : null }; }
  fecha() { if (this.a.ms > 3000) { this.d.min.push(this.linha()); if (this.d.min.length > 90) this.d.min.shift(); try { localStorage.setItem(CHAVE, JSON.stringify(this.d)); } catch { /* vale só nesta visita */ } } this.zera(); }
  apagar() { this.d = { min: [], total: 0 }; this.zera(); try { localStorage.removeItem(CHAVE); } catch { /* nada guardado */ } }
  texto() {
    const L = [...this.d.min, ...(this.a.ms > 3000 ? [this.linha()] : [])]; if (!L.length) return ''; const s = L.reduce((k, x) => k + x.s, 0), media = A => { const t = A.reduce((k, x) => k + x.s, 0); return (A.reduce((k, x) => k + x.q * x.s, 0) / t).toFixed(1); };
    const gl = this.r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'), v = x => String(x).replace('.', ','), out = ['REGISTRO DE DESEMPENHO', `Navegador: ${navigator.userAgent}`, `Vídeo: ${e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'não informado'}`, `Tela: ${innerWidth}x${innerHeight}, densidade ${v(devicePixelRatio)}`, `Tempo: ${Math.floor(s / 60)} min ${s % 60} s. Média: ${v(media(L))} quadros por segundo`];
    if (L.length > 5) out.push(`Aquecimento: ${v(media(L.slice(0, 3)))} no começo, ${v(media(L.slice(-3)))} no fim`);
    out.push('', 'min | quadros/s | 95% até ms | pior ms | acima de 40 ms | processador ms | desenhos | mil triângulos | imagem | memória MB'); let onde = null;
    L.forEach((x, i) => { if (x.l !== onde) { onde = x.l; out.push(`[${onde}]`); } out.push([i + 1, v(x.q), x.p, x.w, v(x.g) + '%', v(x.c), x.d, x.t, x.r, x.m ?? '-'].join(' | ')); }); return out.join('\n');
  }
}
