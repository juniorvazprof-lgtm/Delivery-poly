// Roupas do varal com fisica: uma malha de poucos pontos por peca (Verlet, na CPU) desloca a malha detalhada na placa de video.
// So calcula quando o varal esta na tela. 11 pecas x 7 x 8 pontos.
import * as T from '../vendor/three.js';
export const NX = 7, NY = 8, NP = 11; const N = NX * NY * NP, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), R = new Float32Array(N * 3), dados = new Float32Array(N * 4), DT = 1 / 60;
export const uPano = { tex: { value: null }, dim: { value: Array.from({ length: NP }, () => new T.Vector3(1, 1, 0)) } };
const lig = [], caixa = new T.Box3(), tronco = new T.Frustum(), mt = new T.Matrix4(), ant = new T.Vector3(), vel = new T.Vector3(); let sobra = 0, LI, LF; // ligacoes: pontas e quem pode mexer; comprimento e rigidez
export function criar(d) { // d: x, topo, z0, largura, altura, reta
  lig.length = 0; caixa.makeEmpty();
  for (let p = 0; p < NP; p++) { const [x, y, z, w, h, r] = d.slice(p * 6, p * 6 + 6), b = p * NX * NY; uPano.dim.value[p].set(w, h, r); caixa.expandByPoint(new T.Vector3(x - .6, y - h - .1, z)).expandByPoint(new T.Vector3(x + .6, y, z + w));
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = b + j * NX + i; R.set([x, y - j / (NY - 1) * h, z + i / (NX - 1) * w], k * 3); const a = w / (NX - 1), c = h / (NY - 1); if (i) lig.push([k - 1, k, a, .9]); if (j) lig.push([k - NX, k, c, 1]); if (i && j) { lig.push([k - NX - 1, k, Math.hypot(a, c), .7], [k - NX, k - 1, Math.hypot(a, c), .7]); } } }
  const L = lig.filter(([a, b]) => !(presa(a) && presa(b))); LI = new Int32Array(L.length * 4); LF = new Float64Array(L.length * 2); L.forEach(([a, b, l, r], i) => { LI.set([a * 3, b * 3, +!presa(a), +!presa(b)], i * 4); LF.set([l, r], i * 2); });
  P.set(R); Q.set(R); for (let i = 0; i < 300; i++) passo(0, null, 0); R.set(P); Q.set(P); // repouso ja com o peso
  uPano.tex.value = new T.DataTexture(dados, NX, NY * NP, T.RGBAFormat, T.FloatType); envia();
}
const presa = k => k % (NX * NY) < NX;
function passo(t, cam, forca) {
  const sopro = forca * Math.max(.12, .62 + .42 * Math.sin(t * .37) + .32 * Math.sin(t * .83 + 1.3) + .16 * Math.sin(t * 2.3));
  for (let k = 0; k < N; k++) { if (presa(k)) continue; const i = k % NX, a = k * 3, e = (i ? k - 1 : k) * 3, d = (i < NX - 1 ? k + 1 : k) * 3, c = a - NX * 3;
    const ux = P[d] - P[e], uy = P[d + 1] - P[e + 1], uz = P[d + 2] - P[e + 2], vx = P[a] - P[c], vy = P[a + 1] - P[c + 1], vz = P[a + 2] - P[c + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    const x = P[a], y = P[a + 1], z = P[a + 2], sx = x - Q[a], sy = y - Q[a + 1], sz = z - Q[a + 2], o = Math.sin(t * 1.7 + z * 1.6 + x * 2.) + .6 * Math.sin(t * 3.1 - z * 2.7 + y * 1.3);
    const rx = sopro * (.95 + .55 * o) - sx / DT, ry = sopro * .12 - sy / DT, rz = sopro * .10 * Math.sin(t * .6 + z) - sz / DT, vn = nx * rx + ny * ry + nz * rz, f = Math.max(-40, Math.min(40, 3 * vn * Math.abs(vn) + .8 * vn)); let ax = nx * f, ay = ny * f - 9.81, az = nz * f;
    if (cam) { const dx = x - cam.x, dz = z - cam.z, q = Math.exp(-(dx * dx + dz * dz) * 1.6) * 5; ax += vel.x * q; az += vel.z * q; } // vento de quem passa perto
    Q[a] = x; Q[a + 1] = y; Q[a + 2] = z; P[a] = x + sx * .988 + ax * DT * DT; P[a + 1] = y + sy * .988 + ay * DT * DT; P[a + 2] = z + sz * .988 + az * DT * DT; }
  for (let v = 0; v < 4; v++) for (let n = 0; n < LI.length; n += 4) { const i = LI[n], j = LI[n + 1], fa = LI[n + 2], fb = LI[n + 3], l = LF[n >> 1], r = LF[(n >> 1) + 1], x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, q = (d - l) / d * (d > l ? r : r * .25) / (fa + fb), a = q * fa, b = q * fb; P[i] += x * a; P[i + 1] += y * a; P[i + 2] += z * a; P[j] -= x * b; P[j + 1] -= y * b; P[j + 2] -= z * b; }
  if (cam) for (let k = 0; k < N; k++) { if (presa(k)) continue; const a = k * 3, dx = P[a] - cam.x, dz = P[a + 2] - cam.z, d = Math.hypot(dx, dz), y = P[a + 1]; if (d < .40 && y < 1.75 && d > 1e-4) { P[a] += dx / d * (.40 - d); P[a + 2] += dz / d * (.40 - d); } } // corpo da pessoa empurra o tecido
}
function envia() { for (let k = 0; k < N; k++) for (let c = 0; c < 3; c++) dados[k * 4 + c] = P[k * 3 + c] - R[k * 3 + c]; uPano.tex.value.needsUpdate = true; }
export function atualizar(dt, t, cam) {
  if (!uPano.tex.value) return; vel.copy(cam.position).sub(ant).divideScalar(Math.max(dt, .004)).clampLength(0, 3); ant.copy(cam.position);
  tronco.setFromProjectionMatrix(mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!tronco.intersectsBox(caixa)) return;
  sobra = Math.min(sobra + dt, DT * 3); if (sobra < DT) return; for (; sobra >= DT; sobra -= DT) passo(t, cam.position, 1.02); envia();
}
// vertices: deslocamento suave (B-spline cubica) lido da malha, com a normal corrigida
export const cabecalho = `uniform highp sampler2D uPanoT; uniform vec3 uDim[${NP}]; attribute vec2 pp; varying vec4 vBarra; varying float vLz; varying vec3 vPm;
vec4 pB(float f){ float g=1.-f; return vec4(g*g*g, 3.*f*f*f-6.*f*f+4., 3.*g*g*g-6.*g*g+4., f*f*f)/6.; } vec4 pD(float f){ float g=1.-f; return vec4(-g*g, 3.*f*f-4.*f, -3.*g*g+4.*g, f*f)*.5; }
void pano(vec2 q, int id, out vec3 d, out vec3 du, out vec3 dv){ vec2 g=q*vec2(${NX - 1}.,${NY - 1}.), i=min(floor(g), vec2(${NX - 2}.,${NY - 2}.)), f=g-i; vec4 bx=pB(f.x), by=pB(f.y), dx=pD(f.x), dy=pD(f.y); d=du=dv=vec3(0.);
  for(int j=0;j<4;j++) for(int k=0;k<4;k++){ ivec2 c=clamp(ivec2(i)+ivec2(k-1,j-1), ivec2(0), ivec2(${NX - 1},${NY - 1})); vec3 s=texelFetch(uPanoT, ivec2(c.x, c.y+id*${NY}), 0).xyz; d+=s*bx[k]*by[j]; du+=s*dx[k]*by[j]; dv+=s*bx[k]*dy[j]; } }
const vec3 POR = vec3(.24,.14,.96);`;
export const normal = `{ vec2 pq=vec2(pp.x,1.-pp.y); int id=int(clamp(floor(sw.y*${NP}.),0.,${NP - 1}.)); vec3 dm=uDim[id], du, dv; pano(pq,id,pD_,du,dv); pD_*=smoothstep(0.,.10,pq.y);
  vec3 n1=normalize(cross(vec3(0.,-1.,0.)*dm.y+dv*${NY - 1}., vec3(0.,0.,1.)*dm.x+du*${NX - 1}.)), n0=vec3(-1.,0.,0.); float s=dot(objectNormal,n0); vec3 nv=normalize(objectNormal+(n1-n0)*s); vLz=pow((1.6+dot(nv,POR))/(1.6+dot(objectNormal,POR)),1.5); objectNormal=nv; vBarra=vec4(pq*dm.xy,(1.-pq)*dm.xy)+(1.-dm.z)*9.;
  #ifdef USE_NORMALMAP
    vNormalMapUv=pq*dm.xy/.62+float(id)*.37;
  #endif
}`;
export const posicao = 'transformed += pD_/length(modelMatrix[0].xyz); vPm = (modelMatrix*vec4(transformed,1.)).xyz;';
export const cabFrag = 'varying vec4 vBarra; varying float vLz; varying vec3 vPm; const vec3 POR = vec3(.24,.14,.96);\n';
// barra costurada nas pecas retas; o por do sol atravessa o tecido
export const luzPano = '\n#ifdef USE_NORMALMAP\n luzFixa *= clamp(1.+1.5*dot(normal-normalize(vNormal)*(gl_FrontFacing?1.:-1.), (viewMatrix*vec4(.30,.72,.62,0.)).xyz), .55, 1.5);\n#endif\n luzFixa *= vLz; { float m = min(min(vBarra.x,vBarra.y),min(vBarra.z,vBarra.w)); luzFixa *= 1.-.30*smoothstep(.0035,.0,abs(m-.017)); luzFixa += uCeuL*vec3(1.,.70,.46)*.85*pow(max(dot(normalize(vPm-cameraPosition),POR),0.),4.)*(m<.017?.55:1.); }';
