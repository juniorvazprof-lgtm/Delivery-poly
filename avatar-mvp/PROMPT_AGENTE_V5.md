# Prompt para o agente – Lumi v3.2 (convite complementar ao se aproximar)

Copie tudo abaixo da linha e cole no agente de IA aberto no repositório `Delivery-poly`.

---

Já está pronto e testado no branch `ccr-c4b3d58a-mxl7dm`. Traga desse branch para o branch que o Cloudflare publica estes 3 arquivos (sem mexer nos outros) e publique:
- `avatar-mvp/app/public/index.html`
- `avatar-mvp/app/public/falas.js`
- `avatar-mvp/app/functions/_lib/kb.js`

O que mudou (para conferir):
- Depois de saudar uma pessoa, se ela continuar na frente por 3 s e o rosto ficar pelo menos 15% maior (chegou mais perto = prestando atenção), a Lumi fala um convite complementar (`conviteUma` ou `conviteGrupo` em `falas.js`): a sala Mundo da IA do 3º ano B tem quatro temas (imagens, vídeos, áudios e jogos, todos gerados por IA); IAs usadas: Claude e Muse nos jogos, Suno nas músicas, Gemini nas imagens e Muse nos vídeos; os visitantes vão adorar a feira; para perguntar, tocar numa pergunta do menu ou no botão do microfone.
- Uma vez por pessoa, no máximo um convite a cada 60 s, só quando a Lumi está em silêncio. Tempos em `AJUSTES` (`atencaoMs`, `aproximacao`, `conviteRepetirMs`).
- As mesmas informações foram para a base de conhecimento (`kb.js`), para ela responder perguntas sobre isso.

Teste no notebook: chegar, ser saudado, dar um passo à frente e esperar o convite; ficar parado sem se aproximar não deve disparar o convite. Liste o que testou.
