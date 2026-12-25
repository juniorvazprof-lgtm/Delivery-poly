// Reduz o GLB da loja (KHR_mesh_quantization: nao exige decodificador). uso: NODE_MODULES=<pasta> node blender/compactar.mjs entrada.glb saida.glb
import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import fs from 'fs';
const req = createRequire(process.env.NODE_MODULES + '/x.js'); const imp = n => import(pathToFileURL(req.resolve(n)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { KHRMeshQuantization, KHRMaterialsSpecular, KHRMaterialsEmissiveStrength } = await imp('@gltf-transform/extensions'), { quantize, weld, prune } = await imp('@gltf-transform/functions');
const io = new NodeIO().registerExtensions([KHRMeshQuantization, KHRMaterialsSpecular, KHRMaterialsEmissiveStrength]); const [, , a, b] = process.argv; const d = await io.read(a);
await d.transform(weld(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16, quantizeColor: 16, quantizationVolume: 'mesh' }), prune({ keepAttributes: true })); await io.write(b, d); console.log((fs.statSync(a).size / 1e6).toFixed(1), '->', (fs.statSync(b).size / 1e6).toFixed(1), 'MB');
