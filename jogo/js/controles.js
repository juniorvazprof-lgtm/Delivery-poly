// Analógico flutuante na metade esquerda, botão de esquiva e teclado.
export function criaControles(area, base, pino, botao) {
  const c = { x: 0, z: 0, esquiva: false, mexeu: false };
  const teclas = new Set();
  let dedo = null, ox = 0, oy = 0, jx = 0, jy = 0;
  const RAIO = 52;

  const solta = () => { dedo = null; jx = jy = 0; base.classList.remove("ativo"); pino.style.transform = ""; };
  area.addEventListener("pointerdown", (e) => {
    if (dedo !== null || e.clientX > area.clientWidth / 2) return;
    dedo = e.pointerId; ox = e.clientX; oy = e.clientY;
    try { area.setPointerCapture(dedo); } catch { /* ponteiro já solto */ }
    base.style.left = ox + "px"; base.style.top = oy + "px";
    base.classList.add("ativo");
  });
  area.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > RAIO) { // a base acompanha o polegar
      ox += dx * (1 - RAIO / d); oy += dy * (1 - RAIO / d);
      dx *= RAIO / d; dy *= RAIO / d;
      base.style.left = ox + "px"; base.style.top = oy + "px";
    }
    pino.style.transform = `translate(${dx}px,${dy}px)`;
    const f = d < 7 ? 0 : 1; // zona morta curta, depois velocidade proporcional
    jx = dx / RAIO * f; jy = dy / RAIO * f;
    if (f) c.mexeu = true;
  });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"])
    area.addEventListener(t, (e) => { if (e.pointerId === dedo) solta(); });

  botao.addEventListener("pointerdown", (e) => { e.preventDefault(); c.esquiva = true; });

  addEventListener("keydown", (e) => {
    if (e.code === "Space" && !e.repeat && !e.target.closest?.("button,input")) { c.esquiva = true; e.preventDefault(); }
    teclas.add(e.code);
  });
  addEventListener("keyup", (e) => teclas.delete(e.code));

  c.le = () => {
    const k = (...n) => n.some((t) => teclas.has(t)) ? 1 : 0;
    const kx = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"), kz = k("KeyS", "ArrowDown") - k("KeyW", "ArrowUp");
    if (kx || kz) c.mexeu = true;
    const r = { x: jx + kx, z: jy + kz, esquiva: c.esquiva };
    c.esquiva = false;
    return r;
  };
  c.zera = () => { teclas.clear(); c.esquiva = false; solta(); };
  return c;
}
