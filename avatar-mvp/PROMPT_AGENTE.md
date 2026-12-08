# Prompt para o agente de IA

Copie tudo abaixo da linha e cole no agente (Claude Code, Cursor, Codex etc.) aberto no repositório `Delivery-poly`.

---

Você vai publicar e terminar um projeto já pronto: a **Lumi**, uma personagem 3D de IA que conversa por voz com visitantes de uma feira escolar pelo celular.

## Contexto
O código está em `avatar-mvp/app/` (leia `avatar-mvp/app/README.md` primeiro):
- `public/index.html` – página única: modelo 3D com three.js 0.160 (CDN jsDelivr), reconhecimento de voz do navegador (pt-BR), chamada em streaming para `/api/chat`, fila de voz `speechSynthesis` frase a frase e lip-sync por vogais usando os morph targets `mouth_open`, `mouth_o`, `smile` e `blink`.
- `public/lumi.glb` – modelo gerado por `avatar-mvp/blender/lumi.py` (Blender headless).
- `functions/api/chat.js` – Cloudflare Pages Function que repassa ao DeepSeek (`https://api.deepseek.com/chat/completions`, modelo `deepseek-flash`, `thinking` desligado, `stream: true`). A persona fica na constante `PERSONA`.
- `wrangler.toml` – config do Pages (`pages_build_output_dir = "public"`).
Já foi testado: a página carrega, o 3D anima, e uma pergunta digitada recebe resposta do DeepSeek em ~1,5 s.

## Tarefas
1. **Rodar localmente** com `npx wrangler pages dev` dentro de `avatar-mvp/app`. A chave vai em `.dev.vars` (`DEEPSEEK_API_KEY=...`); garanta que `.dev.vars` está no `.gitignore`. Confirme que `POST /api/chat` responde em streaming e que a página funciona pelo teclado.
2. **Publicar no Cloudflare Pages** (projeto `lumi-ia`) pela CLI ou guiando-me no painel. A chave deve ser configurada como **secret** `DEEPSEEK_API_KEY` – nunca no código, no HTML, em commits ou nos logs.
3. **Proteger o backend para evento público:**
   - aceitar só requisições cuja `Origin` seja o domínio do projeto (`*.pages.dev` do projeto e domínio próprio, se houver);
   - limite simples por IP (ex.: 20 perguntas a cada 10 min) usando Cloudflare Rate Limiting ou um KV/Durable Object;
   - manter os limites existentes (10 mensagens de histórico, 600 caracteres, 220 tokens).
4. **Testar no celular de verdade** (Android/Chrome e iPhone/Safari) e corrigir o que falhar. Verificar: permissão de microfone, primeira fala no iOS (precisa de toque), interrupção ao tocar em Falar, tela não apagar, comportamento em 4G.
5. **Gerar um QR code** (PNG) apontando para a URL publicada e salvar em `avatar-mvp/app/qrcode.png`.
6. **Atualizar o README** com a URL final e qualquer passo que mudou.

## Regras
- Não troque a arquitetura nem as bibliotecas sem me perguntar. Mudanças pequenas e focadas.
- Não exponha a chave do DeepSeek em lugar nenhum além do secret do Cloudflare. Não me peça para colar a chave no chat: diga onde eu devo colá-la.
- Respostas da Lumi: português do Brasil, curtas, adequadas para crianças, sem markdown/emojis (o texto é falado).
- A página deve continuar avisando que é uma IA. Não afirme que o áudio "não é enviado a ninguém": o reconhecimento de voz do Chrome processa o áudio nos servidores do Google.
- Antes de publicar, rode o app localmente e mostre que funciona. Ao final, liste o que foi testado, o que não foi e a URL.

## Melhorias opcionais (só se eu pedir)
- Voz em nuvem (Cartesia ou ElevenLabs) via outra Function, com lip-sync pelo volume do áudio (Web Audio AnalyserNode) no lugar das vogais.
- Base de conhecimento em arquivo (`public/kb.md`) lida pela Function e anexada à persona.
- Painel simples com contagem de perguntas por dia (Cloudflare Analytics Engine).
