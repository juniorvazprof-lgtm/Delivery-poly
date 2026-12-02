# TOFU KID — Documento de design para o Claude Code

> Cole este arquivo na raiz do projeto (pode chamar de `CLAUDE.md` ou `GDD.md`) e peça ao Claude Code:
> **"Leia o GDD.md e implemente o Marco 1. Pare ao final de cada marco para eu testar no celular."**

---

## 1. Pitch

Um cubinho de tofu ninja, com braços e pernas curtinhos e uma faixa vermelha na cabeça, corre e pula por um **Japão do jeito que Hollywood o imaginava nos anos 80**. O cenário mistura neon, pôr do sol synthwave, dojôs, cerejeiras e fliperamas.

É um plataforma **2.5D** (o mundo é 3D e a jogabilidade é lateral), na linha dos Marios de SNES/N64 com o ritmo de Super Meat Boy. É family friendly e tem foco em *game feel*.

**Gancho da história:** o rabugento **Lorde Wasabi**, uma bolota verde de mau humor, roubou os 4 Pergaminhos Sagrados do Dojô do Mestre Shoyu. O Tofu Kid é o aluno mais baixinho do dojô e parte para recuperá-los.

---

## 2. Restrições técnicas (obrigatórias)

- **Um único arquivo `index.html`**, com JS puro e **Three.js via CDN** usando importmap: `three` e `three/addons/` (versão r160 ou mais nova).
- O jogo roda no **navegador do Android** em **modo paisagem** e deve manter **60 fps** em celular intermediário.
- Não usa build, bundler nem assets externos. Os modelos são feitos com primitivas do Three.js, as texturas em `CanvasTexture` e o áudio em **WebAudio** procedural.
- Entradas suportadas: **toque** (principal), **teclado** e **gamepad** (Gamepad API).
- Desempenho:
  - `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`.
  - Materiais `MeshToonMaterial` ou `MeshLambertMaterial`.
  - Nada de sombras em tempo real. Use um **blob de sombra** (círculo escuro) sob os personagens.
  - Tiles repetidos com `InstancedMesh`.
- **Lógica em passo fixo de 60 Hz**, com acumulador, separada do render.
- Colisão em **AABB contra um grid de tiles**. O movimento é só em X e Y; o Z é usado apenas para a troca de plano (ver 4.3).

---

## 3. O personagem: Tofu Kid

### Visual
- **Corpo:** um cubo arredondado (`RoundedBoxGeometry`) cor **creme-marfim** `#FFF4DC`, com **bochechas rosadas** `#FF8FA3`.
- **Rosto:** desenhado num `CanvasTexture` na face frontal. Os **olhos são grandes e pretos, no estilo anime**, com 2 pontos de brilho. A boca é pequena.
- **Faixa na cabeça (hachimaki):** vermelha `#E8262B`, com um círculo branco na testa. As **duas pontas atrás esvoaçam** com física simples de corrente de 3 a 4 segmentos que segue a velocidade.
- **Braços e pernas:** cápsulas curtinhas cor creme. Ele usa **luvinhas e tênis turquesa** `#19C3C3` com sola branca.
- **Faixa da cintura:** preta, para lembrar a faixa de karatê.
- **Silhueta:** cerca de 0,9 unidade de altura. Deve ser reconhecível só pela sombra: um cubo com duas fitas voando.

### Expressões
Ficam no canvas do rosto e trocam por estado:
- `normal`;
- `determinado`, com sobrancelhas inclinadas, ao correr rápido;
- `surpreso`, com olhos redondos, em queda longa;
- `feliz ^^`, ao coletar algo ou vencer;
- `tonto @@`, ao levar dano;
- `piscando`, de forma aleatória a cada 2 a 5 s.

### Animação
É toda procedural, sem esqueleto.
- **Squash & stretch:**
  - estica (1,2 Y / 0,85 XZ) no impulso do pulo;
  - achata (0,7 Y / 1,25 XZ) ao aterrissar, com retorno elástico em cerca de 0,15 s.
- **Corrida:** pernas e braços balançam em seno e o corpo inclina 10° para frente.
- **Idle:** respira (escala Y ±3%). Depois de 5 s parado, faz uma pose de karatê com um braço erguido.
- **Pulo duplo:** um giro de 360° no eixo X (cambalhota ninja).
- **Virada de direção:** rotação Y suave, mas rápida (em cerca de 0,08 s).

---

## 4. Mecânicas

### 4.1 Movimento base
Valores iniciais de ajuste. **1 tile = 1 unidade.**

| Parâmetro | Valor |
|---|---|
| Velocidade máxima de corrida | 8 u/s |
| Aceleração no chão / desaceleração | 60 / 70 u/s² |
| Aceleração no ar | 40 u/s² |
| Gravidade (subindo) | 38 u/s² |
| Multiplicador de gravidade caindo | 1,6× |
| Velocidade máxima de queda | 20 u/s |
| Velocidade do pulo | 13 u/s (cerca de 2,2 tiles de altura) |
| **Pulo variável** | soltar o botão subindo faz `vy *= 0.5` |
| **Coyote time** | 0,10 s |
| **Jump buffer** | 0,12 s |
| Correção de quina | empurra até 0,2 u para o lado ao bater a cabeça na quina |

### 4.2 Golpes ninja
1. **Pulo duplo (giro ninja):** `vy = 11`. Recarrega ao tocar o chão ou uma parede.
2. **Deslizar na parede + pulo na parede:**
   - encostado na parede e caindo, a queda fica limitada a 3 u/s;
   - o pulo na parede dá `vx = 8` para longe dela e `vy = 12`;
   - o controle horizontal fica travado por 0,15 s;
   - aparecem partículas de poeira na parede.
3. **Investida (dash):** 16 u/s na direção do direcional por 0,15 s, sem gravidade. Pode ser usada **1 vez por pulo**. Deixa um rastro de afterimages com 3 cópias translúcidas do Tofu.
4. **Chute voador:** é o ataque. Dá um avanço curto com uma hitbox de 0,6 u à frente por 0,2 s. Derrota inimigos pequenos. No ar, dá um pequeno impulso horizontal.
5. **Bunda de Tofu (ground pound):** baixo + pular no ar.
   - Ele congela 0,12 s no ar, gira e cai com `vy = -24`.
   - Quebra **caixas de madeira**, aperta **botões** e atordoa inimigos num raio de 1,5 u.
   - Ao aterrissar: screen shake leve e anel de poeira.
6. **Quique na cabeça:** pular em cima de inimigos os derrota e dá `vy = 12`. Segurar o pulo dá `vy = 15`.

### 4.3 Mecânica-assinatura: os dois planos
- Cada fase tem **dois planos de profundidade**: **frente** (z = 0) e **fundo** (z = -4).
- O Tofu troca de plano ao entrar num **Portal Torii**. Isso é feito com o botão de ação (ou ↑) enquanto ele está sobre um torii marcado no chão.
- A **transição dura 0,4 s**. O Tofu dá um pulo em arco para dentro ou para fora da tela, a câmera ajusta o zoom e o plano inativo fica semitransparente.
- Cada plano tem seu próprio grid de colisão. Assim surgem atalhos, segredos (pergaminhos) e puzzles do tipo "a porta está fechada aqui, mas o botão está no fundo".

### 4.4 Kawarimi (substituição ninja)
- O Tofu pode carregar **1 Tora Kawarimi**, coletada em caixas.
- Se ele levar dano com uma tora, **troca de lugar com um tronco** em vez de perder vida: aparece um "puf" de fumaça, o tronco cai no lugar dele e o Tofu reaparece 1 tile acima, com 1 s de invencibilidade.
- No HUD, um ícone de tronco mostra que ele está protegido.

### 4.5 Vida, dano e checkpoints
- O Tofu tem **3 corações**. Ao levar dano, sofre recuo, ganha 1,2 s de invencibilidade piscando e faz a expressão `tonto`.
- Cair no buraco tira 1 coração e o faz voltar ao último checkpoint.
- **Checkpoint Daruma:** um boneco daruma vermelho com um olho em branco. Ao ser tocado, **o olho é pintado**, o boneco dá um pulinho e solta confete.
- Perder os 3 corações leva de volta ao último daruma com a vida cheia. O jogo não tem "game over" punitivo, porque é family friendly.

---

## 5. Inimigos (o MVP tem 4)

| Inimigo | Comportamento | Como derrotar |
|---|---|---|
| **Oni-bolinha** | Bola vermelha com chifrinhos. Anda e vira na borda da plataforma. | Pisão, chute ou bunda de Tofu |
| **Daruma saltitante** | Quica no lugar e às vezes avança. | Pisão (o chute só o empurra) |
| **Ninja de origami** | Fica parado e joga 1 estrelinha de papel **lenta** a cada 2 s, quando o jogador está a menos de 8 u. | Chute ou pisão. A estrelinha pode ser rebatida com o chute. |
| **Lanterna-fantasma (chōchin)** | Flutua devagar na direção do jogador e para quando ele está olhando para ela. | Bunda de Tofu perto (onda de choque) ou chute |

Todos piscam em branco ao levar o golpe, viram fumaça com estrelinhas e soltam 1 moeda.

---

## 6. Coletáveis e progressão

- **Moedas de 5 ienes** (douradas e com furo no meio): 100 dão 1 coração extra, até o máximo de 5.
- **3 Pergaminhos secretos por fase**, escondidos (normalmente no plano do fundo ou atrás de caixas).
- **Pergaminho Sagrado** no fim de cada mundo, depois do chefe.
- **Fim da fase:** o Tofu bate num **gongo**, faz pose de vitória e aparece a tela de resultado com moedas, pergaminhos e tempo.

---

## 7. Estética: "Japão dos anos 80, versão americana"

O tom é o de um Japão de fita VHS, de pôster de filme de artes marciais e de fliperama, sempre alegre e colorido.

**Paleta principal:**
- céu `#2B1055` → `#D53A9D` → `#FF9E5E`, num pôr do sol degradê;
- neon rosa `#FF3FA4`;
- neon ciano `#2EF2FF`;
- dourado `#FFC93C`;
- vermelho torii `#E8262B`;
- madeira `#8A5A3B`;
- verde do bambu `#4FB06D`.

**Fundo em camadas com parallax**, feito de planos 3D a distâncias diferentes:
1. Céu degradê com **sol synthwave listrado** e um grid neon no horizonte (opcional).
2. **Monte estilo Fuji** estilizado com pico nevado.
3. Silhuetas de pagodes, cerejeiras e prédios com **letreiros em katakana neon**, só decorativos (por exemplo ニンジャ, トーフ, ゲーム).
4. Primeiro plano com lanternas de papel penduradas, pétalas caindo (partículas) e bambus.

**Pós-processamento leve e opcional**, com um toggle no menu: vinheta e um sutil efeito de scanline VHS.

**Tipografia do HUD e dos menus:** fonte de sistema em negrito com contorno, ou uma Google Font via CDN, como "Press Start 2P" ou "Bungee".

**Tela de título:** logo "TOFU KID" em neon rosa piscando, com o Tofu fazendo pose de karatê em frente ao sol listrado e o texto "TOQUE PARA COMEÇAR".

---

## 8. Áudio (WebAudio procedural)

- **Música:** um sequenciador simples de chiptune/synth com escala pentatônica japonesa (*in* ou *yo*), baixo em onda quadrada, lead com vibrato e bateria sintetizada (kick, caixa de ruído, hi-hat).
  - Loop de 16 compassos para a fase e outro para o título.
- **Efeitos sonoros**, todos sintetizados:
  - pulo (sweep para cima);
  - pulo duplo (sweep mais agudo com "whoosh");
  - dash (ruído filtrado);
  - moeda ("pling" duplo);
  - pisão ("boing");
  - bunda de Tofu ("thud" grave);
  - dano;
  - checkpoint (arpejo);
  - gongo de fim de fase.
- O áudio só começa após o primeiro toque, por política do navegador. Botão de mudo no HUD.

---

## 9. Controles

### Toque (paisagem)
- **Metade esquerda da tela:** um **direcional virtual** que aparece onde o dedo toca. Ele usa só o eixo horizontal, mais "baixo" para a bunda de Tofu e "cima" para o torii.
- **Metade direita, em três botões grandes e semitransparentes:**
  - **PULAR**, o maior, no canto inferior direito;
  - **CHUTE**, à esquerda do PULAR;
  - **DASH**, acima do PULAR.
- Suporte a multitoque, com `touch-action: none` e sem scroll ou zoom acidental.
- Os botões ficam 15% maiores visualmente quando pressionados e vibram 10 ms (`navigator.vibrate`) se o aparelho suportar.

### Teclado
- Setas ou WASD para mover.
- Espaço ou Z para pular.
- X para o chute.
- C ou Shift para o dash.
- ↓ + pular no ar para a bunda de Tofu.
- ↑ no torii para trocar de plano.

### Gamepad
- A para pular, X para o chute e RB para o dash.
- Analógico ou direcional para mover.

---

## 10. Câmera

- Perspectiva com **FOV de 40°**, posicionada de lado e levemente acima: offset de (0, 2,5, 14) e olhando 1 u acima do Tofu.
- **Lookahead:** desloca até 2,5 u na direção em que ele corre, com suavização.
- **Zona morta vertical:** a câmera só sobe ao aterrissar numa plataforma mais alta e desce rápido em quedas.
- **Screen shake** curto e configurável na bunda de Tofu e no dano.
- **Hitstop** de 50 ms ao acertar inimigos.

---

## 11. Formato das fases (ASCII)

As fases são definidas como **arrays de strings**, uma por plano, para facilitar criar e editar. Cada caractere é um tile; a linha de baixo é o chão.

```
Legenda:
#  bloco sólido (terra/pedra, com grama ou telhado no topo)
=  plataforma de madeira (atravessável por baixo)
B  caixa de madeira (quebrável com bunda de Tofu)
?  caixa de item (moedas ou Tora Kawarimi)
o  moeda
S  pergaminho secreto
T  portal Torii (troca de plano)
D  checkpoint Daruma
P  posição inicial do jogador
G  gongo (fim da fase)
^  espinhos de bambu (dano)
e  Oni-bolinha
d  Daruma saltitante
n  Ninja de origami
l  Lanterna-fantasma
b  botão (ativado por bunda de Tofu) → abre portões 'X'
X  portão fechado (abre com botão)
.  vazio
```

### Fase 1-1: "Vila das Cerejeiras" (tutorial)
Use a estrutura **kishōtenketsu**, típica do design japonês de fases, com 4 trechos:

1. **Ki (introdução):** chão plano com moedas em arco. Aqui o jogador aprende a correr, pular e usar o pulo variável. Aparece o primeiro Oni-bolinha.
2. **Shō (desenvolvimento):** buracos pequenos e plataformas `=`. O pulo duplo é necessário para pegar moedas altas. Primeiro Daruma (checkpoint).
3. **Ten (reviravolta):** um paredão alto que só se sobe com pulo na parede, seguido do **primeiro Torii**. No plano do fundo há um **botão** que abre o **portão X** do plano da frente, e 1 pergaminho secreto.
4. **Ketsu (conclusão):** uma corrida final com Ninja de origami, Lanterna-fantasma e um vão que pede **dash**. Depois vem o gongo.

O tamanho deve ficar entre 180 e 220 colunas por 16 linhas. Ele dá cerca de 2 a 3 minutos para um jogador novo.

---

## 12. Estrutura do código (dentro do `index.html`)

Organize em seções comentadas, nesta ordem:

```
1. CONFIG       – constantes de física, cores, controles
2. INPUT        – teclado, toque (direcional virtual + botões), gamepad → objeto único `input`
3. AUDIO        – motor WebAudio: synth, sequenciador, sfx()
4. LEVEL        – parser ASCII → grids de colisão por plano + spawn de entidades
5. RENDER-WORLD – construção dos tiles (InstancedMesh), parallax, decoração
6. PLAYER       – máquina de estados (idle, run, jump, fall, wallslide, dash, pound, hurt, swapPlane, victory)
7. ENEMIES      – classe base + 4 tipos
8. PICKUPS      – moedas, pergaminhos, troncos, caixas
9. PHYSICS      – colisão AABB vs grid, resolução em X depois Y
10. CAMERA      – follow com lookahead, shake
11. FX          – partículas (pool), afterimages, squash/stretch, hitstop
12. UI / HUD    – corações, moedas, pergaminhos, mudo, pausa, tela de título, resultado
13. GAME LOOP   – fixed timestep 60Hz + render com interpolação
```

---

## 13. Marcos de construção

Peça um marco por vez e teste no celular entre eles.

**Marco 1 — Sentir o pulo**
- Fase de teste simples em ASCII (chão, plataformas, paredes) com o Tofu como um cubo creme com faixa.
- Movimento completo da seção 4.1 e 4.2: pulo variável, coyote, buffer, pulo duplo, parede, dash e bunda de Tofu.
- Câmera da seção 10.
- Controles de toque, teclado e gamepad.
- ✅ **Aceite:** o pulo parece bom no celular, sem travadas, e todos os golpes funcionam.

**Marco 2 — Carisma**
- Modelo completo do Tofu (braços, pernas, luvas, tênis e fitas esvoaçantes).
- Rosto em canvas com todas as expressões.
- Squash & stretch, afterimages e partículas de poeira.
- ✅ **Aceite:** só de correr e pular já dá vontade de sorrir.

**Marco 3 — Mundo vivo**
- Os 4 inimigos, moedas, caixas, Tora Kawarimi, checkpoints Daruma, vida e dano.
- Sistema de **dois planos com Torii**.

**Marco 4 — Fase 1-1 completa**
- Fase "Vila das Cerejeiras" seguindo a seção 11, com parallax, paleta anos 80, pétalas e lanternas.
- HUD, tela de título, pausa e tela de resultado.
- Música e efeitos sonoros procedurais.

**Marco 5 — Polimento**
- Hitstop, screen shake, vibração, toggle de scanlines e transições de tela (wipe circular).
- Ajuste fino da física.
- Medidor de FPS opcional (`?debug=1`), que também desenha as hitboxes.

---

## 14. Depois do MVP (não implementar agora)

- **Mundo 2 — Rua Neon:** cidade à noite com letreiros, vending machines, plataformas em toldos e um fliperama como fase bônus.
- **Mundo 3 — Templo da Montanha:** neve, vento empurrando o Tofu e pontes de corda.
- **Mundo 4 — Fortaleza do Lorde Wasabi:** fábrica de sushi com esteiras, facas gigantes (de forma cartunesca) e o chefe final.
- **Chefes:** 1 por mundo, com padrões claros e 3 fases de dificuldade.
- **Mapa-múndi** estilo SNES, com caminho pontilhado entre as fases.
- **Roupas desbloqueáveis** com os pergaminhos secretos, por exemplo faixa dourada, tofu frito (dourado) ou tofu de matchá (verde).
