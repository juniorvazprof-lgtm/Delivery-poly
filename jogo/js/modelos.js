import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// carrega texturas embutidas por <img>, porque fetch(blob:) pode ser bloqueado pela página
loader.register(p => { p.textureLoader = new T.TextureLoader(p.options.manager); return { name: 'texturas_img' }; });

export const carregar = url => loader.loadAsync(url);
export const lerArquivo = async f => loader.parseAsync(await f.arrayBuffer(), '');
export const sombra = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); return o; };
