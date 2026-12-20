#!/bin/sh
# Gera vendor/pacote-classico.js (IIFE) a partir de ponte.js e dos MESMOS arquivos de vendor/.
# Só precisa rodar de novo quando vendor/ ou ponte.js mudarem. Requer npx (esbuild).
cd "$(dirname "$0")/.."
npx -y esbuild@0.24.2 ponte.js --bundle --format=iife --minify --legal-comments=eof \
  --alias:three=./vendor/three.module.js --alias:three/addons=./vendor/addons \
  --external:@dgreenheck/ez-tree --define:import.meta.url=document.baseURI \
  --outfile=vendor/pacote-classico.js
