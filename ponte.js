// Ponte ES modules → scripts clássicos: expõe THREE e os addons como globais.
// Usado por inicio.js (importmap) e, pré-empacotado, por vendor/pacote-classico.js.
import * as THREE_NS from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';


// O namespace do módulo é congelado; os scripts antigos recebem uma cópia comum.
const THREE = Object.assign({}, THREE_NS);
window.THREE = THREE;
window.BufferGeometryUtils = BufferGeometryUtils;
// EZ-Tree (4 MB, texturas embutidas) só é baixada quando pedida.
window.carregarEZTree = () => import('@dgreenheck/ez-tree');
window.GLTFLoader = GLTFLoader;

// Carregador GLB único, já com Draco e meshopt configurados (decodificadores locais).
const draco = new DRACOLoader().setDecoderPath('vendor/addons/libs/draco/gltf/');
const gltf = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
window.carregadorGLB = gltf;
window.carregarGLB = url => gltf.loadAsync(url);

