# Lumi – totem do Mundo da IA (3º ano B) · Cloudflare Pages

## v3 – totem no notebook
- Tela deitada: robô à esquerda, lista de perguntas à direita (fixas + 3 sugestões da IA a cada resposta).
- Câmera com detecção de rostos (MediaPipe, roda no notebook; nada é gravado ou enviado) numa mini-tela com caixas e contagem.
- Ao perceber 1 pessoa ou um grupo, a Lumi saúda com uma piada e convida para a sala; despede-se quando saem; chama quem passa de tempos em tempos.
- Personalidade engraçada com jogos rápidos. Botão inicial "Iniciar a Lumi" (libera áudio/câmera), F11 para tela cheia, barra de espaço para falar.

### O que a turma edita (sem mexer no código)
| Arquivo | O quê |
|---|---|
| `functions/_lib/kb.js` | **Base de conhecimento da sala** (onde fica, horário, projetos, perguntas oficiais). Linhas com `[PREENCHER]` são ignoradas. |
| `functions/_lib/persona.js` | Personalidade, jogos e limites da Lumi. |
| `public/falas.js` | Saudações, piadas de chamada, despedidas, botões fixos e tempos da detecção. |

Arquivos de terceiros incluídos: `public/vendor/mediapipe/` (MediaPipe Tasks Vision 0.10.21, Apache-2.0) e `public/models/blaze_face_short_range.tflite` (modelo de detecção de rostos do Google, Apache-2.0).

---


Robô 3D que ouve pelo microfone, responde com o DeepSeek e fala com a boca animada. Feito para abrir no celular via QR code.

```
app/
├── public/
│   ├── index.html        # página: 3D (three.js), microfone, chat em streaming, voz e lip-sync
│   └── lumi.glb          # modelo 3D (Blender) com morphs mouth_open, mouth_o, smile, blink
├── functions/api/chat.js # backend: POST /api/chat -> DeepSeek (streaming SSE). Persona fica aqui.
└── wrangler.toml         # config do Cloudflare Pages
```

## Fluxo
Toque em Falar → reconhecimento de voz do navegador (pt-BR) → `/api/chat` → DeepSeek em streaming →
cada frase concluída entra na fila de voz do navegador → boca segue as vogais da frase falada.
Tocar em Falar enquanto a Lumi fala a interrompe. Teclado ⌨️ como alternativa.

## Publicar (≈10 min)
1. Crie conta gratuita em dash.cloudflare.com.
2. **Workers & Pages → Create → Pages → Connect to Git** → repositório `Delivery-poly`, branch desejado.
   - Framework preset: *None* · Build command: *(vazio)* · Build output directory: `avatar-mvp/app/public`
   - Root directory (advanced): `avatar-mvp/app`  (para a pasta `functions/` ser encontrada)
3. **Settings → Variables and Secrets → Add** → tipo *Secret*, nome `DEEPSEEK_API_KEY`, valor = sua chave. Salve e faça *Retry deployment*.
4. Abra `https://<projeto>.pages.dev`, teste e gere um QR code desse link.

Alternativa por linha de comando (na pasta `app/`):
```
npx wrangler login
npx wrangler pages project create lumi-ia
npx wrangler pages secret put DEEPSEEK_API_KEY --project-name lumi-ia
npx wrangler pages deploy
```

## Testar localmente
```
cd avatar-mvp/app
echo 'DEEPSEEK_API_KEY=sua_chave' > .dev.vars     # não commitar
npx wrangler pages dev
```
Microfone exige HTTPS ou localhost.

## Voz realista (opcional, recomendado)
A página chama `POST /api/tts` (`functions/api/tts.js`). Configure **um** provedor como secret no painel e faça *Retry deployment*.
Sem nenhum, ela continua usando a voz do navegador.

| Provedor | Secrets | Observação |
|---|---|---|
| ElevenLabs (mais realista) | `ELEVENLABS_API_KEY`, opcional `ELEVENLABS_VOICE_ID` | Modelo `eleven_flash_v2_5`. Escolha uma voz feminina na Voice Library e copie o ID. |
| Azure Speech (tem cota gratuita mensal) | `AZURE_TTS_KEY`, `AZURE_TTS_REGION` (ex.: `brazilsouth`), opcional `AZURE_TTS_VOICE` | Padrão `pt-BR-FranciscaNeural`; teste também `pt-BR-ThalitaMultilingualNeural`. |

Com voz em nuvem a boca segue o **volume real do áudio**.

## Ajustes comuns
- **Persona/base de conhecimento:** constante `PERSONA` em `functions/api/chat.js` (ou variável `PERSONA` no painel).
- **Modelo:** variável `DEEPSEEK_MODEL` (padrão `deepseek-flash`). Raciocínio desligado para responder mais rápido.
- **Custo:** respostas limitadas a 220 tokens e 10 mensagens de histórico; sessão de 5 min no navegador.
  Configure um limite de gasto no painel da DeepSeek.

## Limitações conhecidas
- Reconhecimento de voz depende do navegador (Chrome Android, Safari iOS 14.5+). Firefox: só teclado.
- Voz do navegador varia por aparelho. Upgrade: TTS em nuvem (Cartesia/ElevenLabs) com lip-sync pelo áudio.
- Sem limite por IP no backend: para evento público, ative Cloudflare Rate Limiting ou Turnstile.
