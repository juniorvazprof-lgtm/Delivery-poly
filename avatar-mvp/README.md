# MVP Avatar IA – teste mobile

Página única (`index.html`) para testar o fluxo **ouvir → pensar → falar + rosto** no celular, sem chaves de API.

- STT: reconhecimento de voz do navegador (pt-BR, parciais em streaming)
- "LLM": respostas por palavra-chave (editável na tela, salvo no aparelho)
- TTS: voz do navegador, frase a frase
- Rosto: avatar SVG com boca animada e piscadas
- Interrupção: falar por cima cala a IA
- Métricas: tempo até a 1ª palavra, rede, sessão com limite de 5 min
- Mobile: botão único (destrava áudio no iOS), tela acesa, encerra ao sair da página

## Como abrir no celular
Precisa de HTTPS (microfone). Opções:
1. GitHub Pages: Settings → Pages → branch → pasta raiz; abra `/avatar-mvp/`.
2. Local: `npx serve avatar-mvp` + `npx localtunnel --port 3000` (ou ngrok) e gere um QR do link.

Funciona melhor em Chrome (Android) e Safari (iOS 14.5+).

## Próximo passo (caminho híbrido)
Trocar `answer()` por chamada a um backend (LLM) e o STT/TTS/rosto por LiveKit Agents + Deepgram + Cartesia + Simli.
As chaves ficam no servidor; a página recebe só um token de sala.
