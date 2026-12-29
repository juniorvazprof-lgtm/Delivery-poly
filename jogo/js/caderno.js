// Caderno de anotações: o placar de abates e mortes escrito à mão, que o personagem levanta com a mão esquerda.
import * as T from 'three';
const L = 768, A = 1024, FONTE = 'Caveat, "Segoe Print", "Bradley Hand", cursive';
export class Caderno {
  constructor(pai, preparar) {
    const tela = document.createElement('canvas'); tela.width = L; tela.height = A; this.c = tela.getContext('2d'); this.tex = new T.CanvasTexture(tela); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 4;
    const mat = (o) => { const m = new T.MeshStandardMaterial({ roughness: .95, ...o }); preparar(m); m.envMapIntensity = .7; return m; }, g = this.g = new T.Group(), w = .195, h = .26;
    const capa = new T.Mesh(new T.BoxGeometry(w + .008, h + .008, .004), mat({ color: 0x1d2b3f })), miolo = new T.Mesh(new T.BoxGeometry(w, h, .008), mat({ color: 0xd9d3c0 })), folha = new T.Mesh(new T.PlaneGeometry(w, h), mat({ map: this.tex })); capa.position.z = -.007; folha.position.z = .0045; g.add(capa, miolo, folha);
    const arame = mat({ color: 0x55585c, roughness: .35, metalness: .7 }); for (let i = 0; i < 13; i++) { const a = new T.Mesh(new T.TorusGeometry(.0075, .0011, 5, 12), arame); a.position.set((i - 6) * w / 13.4, h / 2, -.001); a.rotation.y = Math.PI / 2; g.add(a); }
    const caneta = new T.Mesh(new T.CylinderGeometry(.0035, .0035, .13, 8), mat({ color: 0x16357a, roughness: .4 })); caneta.position.set(w / 2 + .004, .03, .003); g.add(caneta);
    g.rotation.order = 'YXZ'; g.visible = false; pai.add(g); this.on = false; this.k = 0; document.fonts?.load(`600 60px Caveat`).catch(() => { });
  }
  // d: { titulo, sub, grupos: [{ nome, cor, linhas: [[nome, abates, mortes, sou]] }], notas: [] }
  escrever(d) {
    const c = this.c; c.fillStyle = '#ece6d3'; c.fillRect(0, 0, L, A); c.strokeStyle = 'rgba(70,110,160,.28)'; c.lineWidth = 2; for (let y = 143; y < A; y += 57) { c.beginPath(); c.moveTo(0, y); c.lineTo(L, y); c.stroke(); } c.strokeStyle = 'rgba(190,60,60,.4)'; c.beginPath(); c.moveTo(70, 0); c.lineTo(70, A); c.stroke();
    const txt = (s, x, y, t, cor = '#1c2c55', al = 'left', gira = 0) => { c.save(); c.translate(x, y); c.rotate(gira); c.font = `600 ${t}px ${FONTE}`; c.fillStyle = cor; c.textAlign = al; c.fillText(s, 0, 0); c.restore(); }, risco = (x0, y0, x1, y1, cor) => { c.strokeStyle = cor; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 + 7, x1, y1); c.stroke(); };
    txt(d.titulo, 92, 104, 78, '#1c2c55', 'left', -.012); if (d.sub) txt(d.sub, L - 34, 100, 66, '#1c2c55', 'right'); let y = 188;
    for (const g of d.grupos || []) {
      txt(g.nome, 92, y, 58, g.cor); txt('abates', 548, y, 42, '#666a72', 'center'); txt('mortes', 690, y, 42, '#666a72', 'center'); risco(92, y + 12, L - 30, y + 9, g.cor); y += 57;
      for (const [n, a, m, sou] of g.linhas) { txt(n, 100, y, sou ? 62 : 54, sou ? '#0c1838' : '#2b3a63'); txt(a, 548, y, 60, '#1c2c55', 'center'); txt(m, 690, y, 60, '#1c2c55', 'center'); if (sou) risco(98, y + 9, 98 + Math.min(300, n.length * 26), y + 7, '#1c2c55'); y += 57; } y += 22;
    }
    for (const n of d.notas || []) { txt(n, 92, y, 60); y += 57; } this.tex.needsUpdate = true;
  }
  passo(dt) {
    this.k += ((this.on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (this.on ? 7 : 9))); this.g.visible = this.k > .02; const k = this.k, b = 1 - k;
    this.g.position.set(-.006 - b * .1, .004 - b * .42, -.312 + b * .04); this.g.rotation.set(-.16 - b * .9, .06 + b * .4, .035 + b * .5); return k;
  }
  // onde a mão esquerda segura: canto de baixo, polegar por cima da folha
  mao() { this.g.updateMatrix(); return { p: this.pega.clone().applyMatrix4(this.g.matrix), q: this.g.quaternion.clone().multiply(this.giro) }; }
  pega = new T.Vector3(-.104, -.142, -.02); giro = new T.Quaternion().setFromEuler(new T.Euler(1.1, .1, -.5));
}
