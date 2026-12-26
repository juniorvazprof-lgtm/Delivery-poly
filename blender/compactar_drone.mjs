// Reduz o GLB do drone: junta vertices, grava em 8/16 bits e fecha com gzip (o jogo abre com DecompressionStream).
// uso: NODE_MODULES=... node blender/compactar_drone.mjs entrada.glb saida.glb
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import zlib from 'zlib';
const req = createRequire(path.resolve(process.env.NODE_MODULES, 'x.js')); const { NodeIO } = await import(req.resolve('@gltf-transform/core')); const { ALL_EXTENSIONS } = await import(req.resolve('@gltf-transform/extensions')); const F = await import(req.resolve('@gltf-transform/functions'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.argv[2]); console.warn = () => {};
await d.transform(F.weld(), F.dedup({ propertyTypes: ['Accessor'] }), F.quantize({ pattern: /^(NORMAL|COLOR)/, quantizeNormal: 8, quantizeColor: 8, quantizationVolume: 'mesh' }), F.prune({ keepAttributes: true }));
const b = Buffer.from(await io.writeBinary(d)), z = zlib.gzipSync(b, { level: 9 }); fs.writeFileSync(process.argv[3], z); console.log((b.length / 1e6).toFixed(2), '->', (z.length / 1e6).toFixed(2), 'MB');
