# Prompt para o agente – Lumi v3 (totem no notebook com câmera)

Copie tudo abaixo da linha e cole no agente de IA aberto no repositório `Delivery-poly`.

---

Atualize a Lumi publicada no Cloudflare Pages para a **v3**, que já está pronta e testada no branch `ccr-c4b3d58a-mxl7dm`, pasta `avatar-mvp/app/`.

1. Traga do branch `ccr-c4b3d58a-mxl7dm` toda a pasta `avatar-mvp/app/` para o branch que o Cloudflare publica (merge ou cherry-pick, sem perder nada). Arquivos novos: `functions/_lib/kb.js`, `functions/_lib/persona.js`, `public/falas.js`, `public/vendor/mediapipe/**`, `public/models/blaze_face_short_range.tflite`; alterados: `functions/api/chat.js`, `public/index.html`, `README.md`. `functions/api/tts.js` da v2 continua.
2. Rode localmente (`npx wrangler pages dev` com `.dev.vars`, que não deve ir para o git) num navegador de notebook (1366×768) e confirme:
   - tela inicial "Iniciar a Lumi" → pede câmera e microfone;
   - mini-tela da câmera espelhada com caixa e porcentagem em cada rosto e contagem;
   - com um rosto parado ~1,5 s ela saúda com uma fala de `falas.js` (grupo usa o número de pessoas);
   - botões da direita fazem a Lumi responder; após cada resposta aparecem 3 sugestões e a linha `##SUGESTOES` **não** é falada nem aparece na legenda;
   - barra de espaço liga o microfone; tocar durante a fala interrompe;
   - sem ninguém por 15 s após conversar, ela se despede e limpa as sugestões.
3. Confira que o Cloudflare serve `.mjs` como JavaScript e `.wasm` como `application/wasm` (padrão do Pages) e que `/models/*.tflite` carrega.
4. Publique e me passe a URL. Não mexa em secrets; não me peça chaves no chat.
5. Não altere personalidade, falas ou layout sem me perguntar. Ao final, liste o que testou e o que não testou (ex.: câmera real, voz em nuvem).

Se não puder usar o branch, implemente seguindo o `avatar-mvp/app/README.md` (seção v3) e os comentários dos arquivos citados.
