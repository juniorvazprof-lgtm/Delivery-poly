import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { chegou } from './carga.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// carrega texturas embutidas por <img>, porque fetch(blob:) pode ser bloqueado pela página
loader.register(p => { p.textureLoader = new T.TextureLoader(p.options.manager); return { name: 'texturas_img' }; });

// cada arquivo é pedido uma vez só; adiantar() pede antes da hora, para o download não esperar pela montagem do mapa
const cedo = new Map(), pedir = url => loader.loadAsync(url, e => chegou(url, e.loaded));
export const adiantar = url => { if (!cedo.has(url)) { const p = pedir(url); p.catch(() => { }); cedo.set(url, p); } };
export const carregar = url => { const p = cedo.get(url); cedo.delete(url); return p || pedir(url); };
export const textura = async (url, kb = 90) => { const t = await new T.TextureLoader().loadAsync(url); chegou(url, kb * 1024); return t; };
export const dados = async (url, kb = 100) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const d = await r.json(); chegou(url, kb * 1024); return d; };
export const lerArquivo = async f => loader.parseAsync(await f.arrayBuffer(), '');
export const sombra = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); return o; };
