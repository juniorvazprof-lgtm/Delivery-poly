// Carrega modelos gerados por IA (assets/modelos/<nome>.glb). Se o arquivo não existir,
// mantém o modelo procedural — assim o jogo nunca quebra por falta de asset.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { blobShadow } from './util.js';

const loader = new GLTFLoader();
const cache = new Map();

export function loadGLB(nome) {
  if (!cache.has(nome)) {
    cache.set(nome, loader.loadAsync(`assets/modelos/${nome}.glb`).then((g) => g.scene).catch(() => null));
  }
  return cache.get(nome).then((s) => (s ? s.clone(true) : null));
}

/**
 * Troca o conteúdo visual de `alvo` (criado pela fábrica procedural) pelo .glb, se houver.
 * O grupo, a posição e o update continuam os mesmos.
 */
export async function upgradeComGLB(alvo, nome) {
  const modelo = await loadGLB(nome);
  if (!modelo) return false;
  modelo.traverse((m) => {
    if (m.isMesh && m.material && !m.material.map) m.material = new THREE.MeshLambertMaterial({ color: m.material.color });
  });
  alvo.clear();
  alvo.add(modelo, blobShadow(0.45));
  alvo.userData.update = (t) => { modelo.position.y = Math.abs(Math.sin(t * 3)) * 0.05; };
  return true;
}
