// O que um só arrasto constrói, do canto a até o canto b (mesma altura). Devolve a lista de casas.
export const FORMAS = [['bloco', 'Bloco'], ['linha', 'Linha'], ['parede', 'Parede'], ['piso', 'Piso'], ['telhado', 'Telhado']];
export const LADO = 14;
const corta = (a, b) => a + Math.max(1 - LADO, Math.min(LADO - 1, b - a));

export function casas(forma, a, b, altura = 3) {
  const [x0, y, z0] = a; let x1 = corta(x0, b[0]), z1 = corta(z0, b[2]);
  const dx = Math.abs(x1 - x0), dz = Math.abs(z1 - z0), L = [];
  // linha é sempre reta; parede vira cômodo quando o arrasto abre para os dois lados
  if (forma === 'linha' || (forma === 'parede' && Math.min(dx, dz) < 2)) { if (dx >= dz) z1 = z0; else x1 = x0; }
  const xa = Math.min(x0, x1), xb = Math.max(x0, x1), za = Math.min(z0, z1), zb = Math.max(z0, z1), w = xb - xa + 1, d = zb - za + 1;
  const poe = (x, y, z) => L.push([x, y, z]);
  if (forma === 'telhado') {
    // duas águas em degraus, cumeeira no lado mais comprido, pontas fechadas
    const deitado = w >= d, s = deitado ? d : w, c = deitado ? w : d;
    for (let i = 0; i < Math.ceil(s / 2); i++) for (let k = 0; k < c; k++) for (let j = i; j <= s - 1 - i; j++)
      if (j === i || j === s - 1 - i || k === 0 || k === c - 1) deitado ? poe(xa + k, y + i, za + j) : poe(xa + j, y + i, za + k);
    return { L, w, d };
  }
  for (let h = 0; h < (forma === 'parede' ? altura : 1); h++) for (let z = za; z <= zb; z++) for (let x = xa; x <= xb; x++)
    if (forma !== 'parede' || x === xa || x === xb || z === za || z === zb) poe(x, y + h, z);
  return { L, w, d };
}
