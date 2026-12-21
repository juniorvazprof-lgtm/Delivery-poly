// Abre os GLB feitos no Blender. Eles vêm em base64 para não depender de fetch.
import * as THREE from "./vendor/three.module.min.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import dados from "./modelos-dados.js";

export const MAT = {
  base: new THREE.MeshLambertMaterial({ vertexColors: true }),
  brilho: new THREE.MeshBasicMaterial({ vertexColors: true }),
};

/** Devolve {modelo: {parte: {pivo, malhas: [{geo, mat}]}}}. */
export async function carrega(progresso) {
  const loader = new GLTFLoader(), nomes = Object.keys(dados), saida = {};
  let n = 0;
  await Promise.all(nomes.map(async (nome) => {
    const bytes = Uint8Array.from(atob(dados[nome]), (c) => c.charCodeAt(0));
    const { scene } = await loader.parseAsync(bytes.buffer, "");
    const partes = saida[nome] = {};
    for (const no of scene.children[0].children) {
      const malhas = [];
      no.traverse((o) => { if (o.isMesh) malhas.push({ geo: o.geometry, mat: o.material.name.startsWith("brilho") ? MAT.brilho : MAT.base }); });
      partes[no.name] = { pivo: no.position.clone(), malhas };
    }
    progresso(++n / nomes.length);
  }));
  return saida;
}

/** Monta um personagem com um Group por membro. */
export function monta(partes) {
  const g = new THREE.Group(), nos = {};
  for (const [nome, { pivo, malhas }] of Object.entries(partes)) {
    const no = nos[nome] = new THREE.Group();
    no.position.copy(pivo);
    for (const { geo, mat } of malhas) no.add(new THREE.Mesh(geo, mat));
    g.add(no);
  }
  return { g, nos };
}
