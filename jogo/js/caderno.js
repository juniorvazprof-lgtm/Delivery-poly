// Caderno de anotações aberto em duas páginas: o placar escrito à mão, que o personagem levanta com a mão esquerda.
// A capa e a mão passam pela lente da bodycam; as folhas são desenhadas de novo por cima, nítidas, para dar para ler.
import * as T from 'three';
const L = 1600, A = 1000, M = L / 2, FONTE = 'Caveat, "Segoe Print", "Bradley Hand", cursive', w = .32, h = .2;
export class Caderno {
  constructor(pai, preparar) {
    const tela = document.createElement('canvas'); tela.width = L; tela.height = A; this.c = tela.getContext('2d'); this.tex = new T.CanvasTexture(tela); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 8;
    const mat = o => { const m = new T.MeshStandardMaterial({ roughness: .95, ...o }); preparar(m); m.envMapIntensity = .7; return m; }, g = this.g = new T.Group();
    const geo = new T.PlaneGeometry(w, h, 40, 16), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / (w / 2); p.setZ(i, .006 * Math.sin(Math.min(1, x * 1.6) * Math.PI * .5) - .003 * x); } geo.computeVertexNormals();
    const capa = new T.Mesh(new T.BoxGeometry(w + .01, h + .01, .004), mat({ color: 0x1d2b3f })), miolo = new T.Mesh(new T.BoxGeometry(w - .002, h - .001, .006), mat({ color: 0xd9d3c0 })); capa.position.z = -.008; miolo.position.z = -.004;
    this.folha = new T.Mesh(geo, mat({ map: this.tex })); g.add(capa, miolo, this.folha);
    // mesma conta da lente, ao contrário: leva cada vértice para onde a lente o mostraria
    this.sobre = { cena: new T.Scene(), ang: { value: 1 }, olho: { value: 0 }, aspecto: { value: 1 }, op: { value: 0 } };
    this.nitida = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, uniforms: { mapa: { value: this.tex }, ang: this.sobre.ang, olho: this.sobre.olho, aspecto: this.sobre.aspecto, op: this.sobre.op },
      vertexShader: 'varying vec2 u;uniform float ang,olho,aspecto;void main(){u=uv;vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 a=vec2(aspecto,1.),s=c.xy/c.w*a/length(a);float q=max(ang*olho,.01),r=max(length(s),1e-4);c.xy=s/r*atan(r*tan(q))/q*length(a)/a*c.w;gl_Position=c;}',
      fragmentShader: 'varying vec2 u;uniform sampler2D mapa;uniform float op;void main(){vec3 t=texture2D(mapa,u).rgb;gl_FragColor=vec4(pow(t*.86,vec3(1./2.2)),op);}' }));
    this.nitida.matrixAutoUpdate = this.nitida.matrixWorldAutoUpdate = false; this.nitida.frustumCulled = false; this.sobre.cena.add(this.nitida);
    g.rotation.order = 'YXZ'; g.visible = false; pai.add(g); this.on = false; this.k = 0; document.fonts?.load('700 60px Caveat').catch(() => { });
  }
  // d: { titulo, sub, grupos: [{ nome, cor, linhas: [[nome, abates, mortes, sou]] }], notas: [] }; um time em cada página
  escrever(d) {
    const c = this.c; c.fillStyle = '#f3eedd'; c.fillRect(0, 0, L, A); c.strokeStyle = 'rgba(70,110,160,.2)'; c.lineWidth = 2; for (let y = 176; y < A; y += 112) { c.beginPath(); c.moveTo(0, y); c.lineTo(L, y); c.stroke(); }
    const s = c.createLinearGradient(M - 90, 0, M + 90, 0); s.addColorStop(0, 'rgba(60,45,25,0)'); s.addColorStop(.5, 'rgba(60,45,25,.5)'); s.addColorStop(1, 'rgba(60,45,25,0)'); c.fillStyle = s; c.fillRect(M - 90, 0, 180, A);
    const txt = (s, x, y, t, cor = '#10204a', al = 'left', max) => { c.font = `700 ${t}px ${FONTE}`; c.fillStyle = cor; c.textAlign = al; c.fillText(s, x, y, max); }, risco = (x0, x1, y, cor) => { c.strokeStyle = cor; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + 7, x1, y - 2); c.stroke(); };
    txt(d.titulo, 60, 120, 104, '#10204a', 'left', 640); if (d.sub) txt(d.sub, L - 60, 120, 112, '#10204a', 'right');
    (d.grupos || []).forEach((g, i) => {
      const x = i * M + (i ? 70 : 50), a = x + 455, b = x + 620; let y = 250; txt(g.nome, x, y, 92, g.cor, 'left', 330); txt('abates', a, y, 56, '#4a4e57', 'center'); txt('mortes', b, y, 56, '#4a4e57', 'center'); risco(x, x + 690, y + 20, g.cor); y += 112;
      for (const [n, k, m, sou] of g.linhas) { if (sou) { c.fillStyle = 'rgba(255,214,60,.45)'; c.fillRect(x - 14, y - 74, 712, 98); } txt(n, x, y, 88, sou ? '#081235' : '#1f2f5c', 'left', 380); txt(k, a, y, 96, '#10204a', 'center'); txt(m, b, y, 96, '#10204a', 'center'); y += 112; }
    });
    (d.notas || []).forEach((n, i) => txt(n, M + 70, 362 + i * 112, 80, '#1f2f5c', 'left', 680)); this.tex.needsUpdate = true;
  }
  // afasta o quanto for preciso para as duas páginas caberem na tela, em pé ou deitada
  passo(dt, cam) {
    this.k += ((this.on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (this.on ? 7 : 9))); this.g.visible = this.k > .02; const k = this.k, b = 1 - k, t = Math.tan(cam.fov * Math.PI / 360), z = Math.max(h / t / 2 / ALTURA, w / t / cam.aspect / 2 / LARGURA);
    this.g.position.set(-b * .1, -b * .42 * z / .3, -z + b * .04); this.g.rotation.set(-.04 - b * .9, b * .4, .012 + b * .5); return k;
  }
  porCima() { const o = Math.min(1, Math.max(0, (this.k - .55) / .3)); if (!this.g.visible || o <= 0) return null; this.sobre.op.value = o; this.folha.updateWorldMatrix(true, false); this.nitida.matrixWorld.copy(this.folha.matrixWorld); return this.sobre; }
  // onde a mão esquerda segura: canto de baixo da página da esquerda
  mao() { this.g.updateMatrix(); return { p: this.pega.clone().applyMatrix4(this.g.matrix), q: this.g.quaternion.clone().multiply(this.giro) }; }
  pega = new T.Vector3(-.15, -.115, -.02); giro = new T.Quaternion().setFromEuler(new T.Euler(1.1, .1, -.5));
}
const ALTURA = .53, LARGURA = .66;   // parte da tela ocupada, antes de a lente aumentar o meio
