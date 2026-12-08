# Prompt para o agente – Lumi v2 (interface limpa + voz realista)

Copie tudo abaixo da linha e cole no agente de IA aberto no repositório `Delivery-poly`.

---

Você vai atualizar a **Lumi**, uma personagem 3D de IA já publicada no Cloudflare Pages (`avatar-mvp/app/`). Hoje ela funciona: o visitante fala, o DeepSeek responde em streaming (`functions/api/chat.js`) e a voz do navegador fala com a boca animada pelas vogais do texto. Leia `avatar-mvp/app/README.md` e `avatar-mvp/app/public/index.html` antes de começar.

Faça **duas mudanças**, sem trocar a arquitetura (página única + three.js 0.160 por import map + Pages Functions) e sem mexer em `chat.js` nem no modelo `lumi.glb`.

## 1. Interface nova (`public/index.html`)
Objetivo: só o robô e um botão, com texto discreto.
- **Canvas 3D em tela cheia** (`position:fixed; inset:0`), fundo em gradiente radial teal (`#1c8a86 → #0d4f50 → #062b2c`). Remova a caixa de conversa e o histórico visível.
- Câmera enquadrando o robô no centro e um pouco acima, deixando espaço embaixo para legenda e botão. Em retrato (largura/altura < 0,75) afaste a câmera (~11,5) e baixe o alvo (~1,25); em paisagem distância ~9 e alvo ~1,55. Desative zoom e pan, permita girar só um pouco.
- **Topo:** "Lumi" (fonte Fredoka) à esquerda e um selo pequeno "inteligência artificial" à direita.
- **Botão de microfone redondo** (~92 px), centralizado embaixo, respeitando `safe-area-inset-bottom`. Um anel em volta (`::before`) mostra o estado via `body[data-s]`:
  - `idle`: sem anel; dica "Toque para falar"
  - `listening`: botão coral `#ff6b4a`, anel pulsando; dica "Ouvindo… toque para enviar"
  - `thinking`: anel girando; dica "Pensando…"
  - `speaking`: anel verde pulsando; dica "Toque para interromper"
  Tocar durante `thinking`/`speaking` interrompe tudo (aborta o fetch, para o áudio, limpa a fila) e começa a ouvir.
- **Legenda única** acima do botão: mostra **uma frase por vez**, centralizada, 19 px, com sombra; troca com fade/slide curto (~0,35 s) a cada frase falada e some ~2,5 s depois do fim. A fala do visitante aparece na legenda em itálico e cor mais apagada.
- **Teclado discreto:** botão pequeno redondo à direita do microfone; ao tocar, sobe um campo de texto fixo embaixo (esconde os controles); ao enviar ou perder foco, fecha.
- Robô reage ao estado: inclina levemente ao ouvir, sorri mais (`smile` ~0,7) ao ouvir, flutua um pouco ao pensar, balança mais ao falar. Respeite `prefers-reduced-motion`.
- Mantenha: sessão máx. 5 min, Wake Lock, encerrar ao sair da página, saudação inicial na legenda, fallback para teclado se o navegador não tiver reconhecimento de voz.

## 2. Voz realista
### Backend: criar `functions/api/tts.js`
`POST /api/tts` com `{ text }` (máx. 400 caracteres) → `audio/mpeg`. Usa o primeiro provedor configurado por **secrets** do Cloudflare:
- **ElevenLabs:** `ELEVENLABS_API_KEY` (+ opcionais `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL`). Endpoint `https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_64`, header `xi-api-key`, modelo padrão `eleven_flash_v2_5`, `language_code: "pt"`, `voice_settings` com stability ~0,45, similarity ~0,8, style ~0,3, speed ~1,05.
- **Azure Speech:** `AZURE_TTS_KEY` + `AZURE_TTS_REGION` (+ opcional `AZURE_TTS_VOICE`, padrão `pt-BR-FranciscaNeural`). Endpoint `https://{region}.tts.speech.microsoft.com/cognitiveservices/v1`, SSML com `mstts:express-as style="cheerful"` e `prosody rate="+5%"`, formato `audio-24khz-48kbitrate-mono-mp3`. Escape o texto no SSML.
- Sem nenhum provedor: responder **501** (a página usa a voz do navegador). Erro do provedor: 502. `GET`: 405.

### Página
- Criar `AudioContext` no primeiro toque (desbloqueio no iOS) com um `AnalyserNode` ligado à saída.
- **Fila por frase:** ao detectar uma frase completa no streaming do chat, já disparar o `fetch('/api/tts')` dela (em paralelo) e enfileirar; tocar em ordem com `decodeAudioData` + `AudioBufferSourceNode`. Cada frase atualiza a legenda quando começa a tocar.
- Se `/api/tts` responder 501, desligar a voz em nuvem para o resto da sessão; se falhar uma frase, falar só aquela com `speechSynthesis` (com o lip-sync por vogais atual).
- **Lip-sync pelo áudio real:** a cada frame, RMS do `getFloatTimeDomainData` → `mouth_open = clamp((rms - 0.015) * 9, 0, 1)`, com uma pitada de `mouth_o` quando bem aberta. Suavizar com interpolação exponencial. `smile` reduz enquanto fala.
- Interromper (`turnId++`) cancela fetches pendentes, para o áudio atual e ignora respostas antigas.

## 3. Documentação
No `README.md`, adicionar a seção "Voz realista" com a tabela de provedores e secrets, e o passo: Cloudflare → projeto → Settings → Variables and Secrets → adicionar como Secret → Retry deployment.

## Regras
- Nunca coloque chaves no código, no HTML, em commits ou logs; não me peça para colar chaves no chat — diga onde colar no painel.
- Mantenha o aviso de que é uma IA na interface.
- Teste localmente (`npx wrangler pages dev` com `.dev.vars`, que deve estar no `.gitignore`) em viewport de celular: estados do botão, legenda frase a frase, interrupção e fallback sem TTS (501). Mostre prints.
- Ao final, liste o que foi testado, o que não foi (ex.: voz em nuvem, se não houver chave) e como eu ativo a voz nova.
