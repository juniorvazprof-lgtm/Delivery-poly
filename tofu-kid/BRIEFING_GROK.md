# TOFU KID — briefing completo (para continuar com outra IA)

## Contexto
Jogo de plataforma 2.5D para celular Android (paisagem), feito em Three.js puro com ES modules e sem build. O personagem é o Tofu Kid, num Japão anos 80 visto por Hollywood. O GDD completo está abaixo.

**Estado atual:** o visualizador de modelos está pronto e tem três cenas (Vila, Cidade e Personagens), todas feitas com primitivas low-poly. O jogo em si (física e controles) é o próximo passo: Marco 1 do GDD.

**Referências visuais** (estão em `refs/` no zip):
- `refs/vila.jpg`: vila japonesa low-poly com terraços, cerejeiras, torii, casa de madeira, ponte e Fuji ao fundo, em tons pastel de entardecer.
- `refs/cidade.jpg`: rua japonesa ao pôr do sol roxo/laranja, com loja "MART" em neon, máquina de bebidas, postes com fios e telhados com ar-condicionado.
- Nas duas, o Tofu Kid é um cubo creme com faixa vermelha, tênis turquesa e moedas douradas. O HUD mostra "COINS" e as vidas em cubinhos de tofu.

**Pipeline de IA para os modelos** (pasta `ia/`): as imagens de `ia/entradas/` passam pelo Colab (Hunyuan3D-2 ou TripoSR) e viram `.glb`. Depois `ia/otimizar_glb.py` (Blender headless) otimiza o arquivo e grava em `assets/modelos/<nome>.glb`. Lá, ele substitui sozinho o modelo procedural.

**Como rodar:** sirva a pasta com `python3 -m http.server` e abra `index.html` (`?cena=vila|cidade|personagens`).

## Pedido sugerido para a IA
1. Melhorar os modelos para ficarem mais próximos das referências, mantendo a API das fábricas (`createTofuKid()` etc.).
2. Implementar o Marco 1 do GDD (seção 13) usando esses módulos.

---
## GDD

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

---
## Código-fonte

### `index.html`

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Tofu Kid — Modelos</title>
<style>
  html,body{margin:0;height:100%;overflow:hidden;background:#000;touch-action:none;font-family:system-ui,sans-serif}
  canvas{display:block}
  #ui{position:fixed;top:10px;left:50%;transform:translateX(-50%);display:flex;gap:6px}
  #ui button{font:700 14px system-ui;padding:8px 14px;border:0;border-radius:20px;background:#0008;color:#fff}
  #ui button.on{background:#FF3FA4}
</style>
<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
} }
</script>
</head>
<body>
<div id="ui">
  <button data-s="vila">Vila</button>
  <button data-s="cidade">Cidade</button>
  <button data-s="personagens">Personagens</button>
</div>
<script type="module" src="js/main.js"></script>
</body>
</html>
```

### `js/main.js`

```js
// Visualizador de modelos/cenários (fase de modelagem). O jogo em si entra no Marco 1.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as village from './scenes/village.js';
import * as city from './scenes/city.js';
import * as lineup from './scenes/lineup.js';
import { canvasTex } from './models/util.js';

const SCENES = {
  vila: [village.buildVillage, village.sky],
  cidade: [city.buildCity, city.sky],
  personagens: [lineup.buildLineup, lineup.sky],
};

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight('#FFE8F0', '#6A5A7A', 1.6));
const sun = new THREE.DirectionalLight('#FFF2DD', 1.6); sun.position.set(5, 10, 8); scene.add(sun);

let current;
function load(name) {
  if (current) scene.remove(current.group);
  const [build, sky] = SCENES[name];
  current = build();
  scene.add(current.group);
  scene.background = canvasTex(4, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    sky.forEach((c, i) => grd.addColorStop(i / (sky.length - 1), c));
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.Fog(sky.at(-1), 30, 70);
  const [fx, fy, fz] = current.focus;
  controls.target.set(fx, fy, fz);
  camera.position.set(fx, fy + 2.5, fz + 14);
  document.querySelectorAll('#ui button').forEach((b) => b.classList.toggle('on', b.dataset.s === name));
}

document.querySelectorAll('#ui button').forEach((b) => (b.onclick = () => load(b.dataset.s)));
load(new URLSearchParams(location.search).get('cena') ?? 'vila');

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  for (const o of current.anim) o.userData.update(t, dt);
  controls.update();
  renderer.render(scene, camera);
});
```

### `js/models/characters.js`

```js
// Personagens: Tofu Kid e os 4 inimigos do MVP. Cada fábrica devolve um THREE.Group
// com `userData.update(t, dt)` para animação procedural de vitrine.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PAL, mat, mesh, box, cyl, sphere, group, canvasTex, blobShadow } from './util.js';

// ---------- Rosto do Tofu (CanvasTexture com expressões) ----------
export function drawTofuFace(g, w, h, expr = 'normal') {
  g.clearRect(0, 0, w, h);
  const ex = [w * 0.33, w * 0.67], ey = h * 0.52;
  // bochechas
  g.fillStyle = 'rgba(255,143,163,0.75)';
  for (const x of ex) { g.beginPath(); g.ellipse(x + (x < w / 2 ? -22 : 22), ey + 34, 18, 10, 0, 0, 7); g.fill(); }
  g.strokeStyle = PAL.black; g.fillStyle = PAL.black; g.lineCap = 'round'; g.lineWidth = 8;
  if (expr === 'feliz') {
    for (const x of ex) { g.beginPath(); g.arc(x, ey + 8, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  } else if (expr === 'tonto') {
    for (const x of ex) { g.beginPath(); for (let a = 0; a < 12; a += 0.3) g.lineTo(x + Math.cos(a) * a * 1.5, ey + Math.sin(a) * a * 1.5); g.lineWidth = 4; g.stroke(); }
  } else if (expr === 'piscando') {
    for (const x of ex) { g.beginPath(); g.moveTo(x - 14, ey); g.lineTo(x + 14, ey); g.stroke(); }
  } else {
    const r = expr === 'surpreso' ? 20 : 17, ry = expr === 'surpreso' ? 20 : 24;
    for (const x of ex) {
      g.fillStyle = PAL.black; g.beginPath(); g.ellipse(x, ey, r, ry, 0, 0, 7); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x + 6, ey - 9, 6, 0, 7); g.fill();
      g.beginPath(); g.arc(x - 6, ey + 8, 3, 0, 7); g.fill();
    }
    if (expr === 'determinado') {
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(ex[0] - 20, ey - 40); g.lineTo(ex[0] + 18, ey - 28); g.stroke();
      g.beginPath(); g.moveTo(ex[1] + 20, ey - 40); g.lineTo(ex[1] - 18, ey - 28); g.stroke();
    }
  }
  // boca
  g.lineWidth = 5; g.beginPath();
  if (expr === 'surpreso') g.arc(w / 2, ey + 40, 7, 0, 7);
  else g.arc(w / 2, ey + 30, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
}

export function createTofuKid() {
  const root = new THREE.Group();
  const body = new THREE.Group(); // pivot nos pés -> squash & stretch
  root.add(body, blobShadow(0.55));
  const S = 0.62; // lado do cubo

  const torso = mesh(new RoundedBoxGeometry(S, S, S, 3, 0.1), mat(PAL.cream), 0, 0.28 + S / 2, 0);
  body.add(torso);

  // rosto
  let faceCanvas;
  const faceTex = canvasTex(256, 256, (g, w, h) => { faceCanvas = g; drawTofuFace(g, w, h); });
  const face = mesh(new THREE.PlaneGeometry(S * 0.9, S * 0.9),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true }), 0, 0, S / 2 + 0.002);
  torso.add(face);

  // hachimaki
  torso.add(box(S + 0.03, 0.09, S + 0.03, PAL.red, 0, S * 0.3, 0));
  const dot = mesh(new THREE.CircleGeometry(0.045, 16), mat(PAL.white), 0, S * 0.3, S / 2 + 0.017);
  torso.add(dot);
  const tails = [];
  for (const s of [-1, 1]) {
    const chain = new THREE.Group();
    chain.position.set(0.06 * s, S * 0.3, -S / 2 - 0.02);
    let parent = chain;
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Group();
      seg.add(box(0.07, 0.035, 0.13, PAL.red, 0, 0, -0.065));
      seg.position.z = i === 0 ? 0 : -0.13;
      parent.add(seg); parent = seg;
      tails.push({ seg, s, i });
    }
    torso.add(chain);
  }
  // faixa da cintura
  torso.add(box(S + 0.02, 0.06, S + 0.02, PAL.black, 0, -S * 0.36, 0));

  // braços e pernas (cápsulas) com luvas e tênis turquesa
  const limb = (len) => new THREE.CapsuleGeometry(0.07, len, 3, 8);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * (S / 2 + 0.03), 0.28 + S * 0.45, 0);
    arm.add(mesh(limb(0.12), mat(PAL.cream), 0, -0.1, 0), sphere(0.085, PAL.teal, 0, -0.22, 0, 1, {}));
    body.add(arm); arms.push(arm);
    const leg = new THREE.Group(); leg.position.set(s * 0.15, 0.3, 0);
    leg.add(mesh(limb(0.1), mat(PAL.cream), 0, -0.1, 0));
    const shoe = group(box(0.13, 0.08, 0.2, PAL.teal, 0, 0.02, 0.03), box(0.14, 0.03, 0.21, PAL.white, 0, -0.03, 0.03));
    shoe.position.y = -0.24; leg.add(shoe);
    body.add(leg); legs.push(leg);
  }

  let expr = 'normal', blinkT = 3;
  const setExpression = (e) => { expr = e; drawTofuFace(faceCanvas, 256, 256, e); faceTex.needsUpdate = true; };

  root.userData = {
    setExpression,
    mode: 'idle', // 'idle' | 'run'
    update(t, dt) {
      const run = this.mode === 'run';
      const k = run ? Math.sin(t * 14) : 0;
      legs[0].rotation.x = k * 0.9; legs[1].rotation.x = -k * 0.9;
      arms[0].rotation.x = -k * 1.1; arms[1].rotation.x = k * 1.1;
      arms[0].rotation.z = run ? 0 : -0.15; arms[1].rotation.z = run ? 0 : 0.15;
      body.rotation.x = run ? 0.17 : 0;
      body.position.y = run ? Math.abs(Math.sin(t * 14)) * 0.05 : 0;
      body.scale.y = run ? 1 : 1 + Math.sin(t * 3) * 0.03;
      // fitas esvoaçantes
      for (const { seg, s, i } of tails) {
        seg.rotation.x = (run ? 0.9 : 0.25) + Math.sin(t * (run ? 18 : 4) - i) * 0.25 * (i + 1) * 0.5;
        seg.rotation.y = s * 0.35;
      }
      blinkT -= dt;
      if (blinkT <= 0 && expr === 'normal') { setExpression('piscando'); setTimeout(() => setExpression('normal'), 120); blinkT = 2 + Math.random() * 3; }
    },
  };
  return root;
}

// ---------- Inimigos ----------
function eyes(parent, y, z, spread = 0.12, r = 0.05) {
  for (const s of [-1, 1]) {
    parent.add(sphere(r, PAL.white, s * spread, y, z, 1, {}));
    parent.add(sphere(r * 0.55, PAL.black, s * spread, y, z + r * 0.6, 1, {}));
  }
}

export function createOni() {
  const g = group(blobShadow(0.45));
  const b = sphere(0.38, '#E5484D', 0, 0.38, 0, 2, {}); g.add(b);
  for (const s of [-1, 1]) {
    const horn = cyl(0, 0.07, 0.2, '#FFE9B8', s * 0.17, 0.32, 0, 8); horn.rotation.z = -s * 0.35; b.add(horn);
    b.add(box(0.05, 0.07, 0.04, PAL.white, s * 0.08, -0.12, 0.34)); // presas
  }
  eyes(b, 0.05, 0.32);
  b.add(box(0.12, 0.03, 0.04, PAL.black, -0.12, 0.17, 0.33), box(0.12, 0.03, 0.04, PAL.black, 0.12, 0.17, 0.33));
  b.children.at(-2).rotation.z = -0.4; b.children.at(-1).rotation.z = 0.4;
  g.userData.update = (t) => { b.position.y = 0.38 + Math.abs(Math.sin(t * 6)) * 0.08; b.rotation.z = Math.sin(t * 6) * 0.1; };
  return g;
}

export function createDaruma() {
  const g = group(blobShadow(0.4));
  const b = sphere(0.36, PAL.red, 0, 0.4, 0, 2, {}); b.scale.set(1, 1.15, 0.95); g.add(b);
  const face = sphere(0.22, '#FFF1E0', 0, 0.06, 0.2, 2, {}); face.scale.set(1, 0.9, 0.55); b.add(face);
  eyes(b, 0.08, 0.32, 0.08, 0.045);
  b.add(box(0.36, 0.04, 0.05, PAL.gold, 0, -0.18, 0.3)); // detalhe dourado
  g.userData.update = (t) => { const j = Math.max(0, Math.sin(t * 4)); b.position.y = 0.4 + j * 0.35; b.scale.y = 1.15 - (1 - j) * 0.08; };
  return g;
}

export function createOrigamiNinja() {
  const g = group(blobShadow(0.4));
  const navy = { flat: true };
  const body = mesh(new THREE.ConeGeometry(0.32, 0.6, 4), mat('#3B4BA8', navy), 0, 0.3, 0); body.rotation.y = Math.PI / 4;
  const head = mesh(new THREE.OctahedronGeometry(0.22), mat('#2E3A86', navy), 0, 0.78, 0);
  head.add(box(0.3, 0.07, 0.05, PAL.cream, 0, 0.02, 0.15));
  head.add(box(0.05, 0.03, 0.02, PAL.black, -0.06, 0.02, 0.18), box(0.05, 0.03, 0.02, PAL.black, 0.06, 0.02, 0.18));
  const star = mesh(new THREE.OctahedronGeometry(0.1, 0), mat('#F4F0E6', navy), 0.35, 0.55, 0.1); star.scale.z = 0.3;
  g.add(body, head, star);
  g.userData.update = (t) => { star.rotation.z = t * 8; head.rotation.y = Math.sin(t * 1.5) * 0.3; };
  return g;
}

export function createLanternGhost() {
  const g = group(blobShadow(0.35));
  const b = new THREE.Group(); g.add(b);
  const paper = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 12), mat('#FF9A4A', { emissive: '#7a2a00' }), 0, 0, 0);
  paper.scale.set(1, 1, 0.95);
  for (const y of [-0.12, 0, 0.12]) paper.add(mesh(new THREE.TorusGeometry(0.285, 0.012, 4, 16), mat('#C2551F'), 0, y, 0)).children.at(-1).rotation.x = Math.PI / 2;
  b.add(paper, cyl(0.2, 0.2, 0.06, PAL.black, 0, 0.3, 0, 12), cyl(0.2, 0.2, 0.06, PAL.black, 0, -0.3, 0, 12));
  eyes(b, 0.06, 0.25, 0.1, 0.05);
  b.add(box(0.08, 0.14, 0.03, PAL.neonPink, 0, -0.14, 0.27)); // língua
  g.userData.update = (t) => { b.position.y = 1.1 + Math.sin(t * 2) * 0.12; b.rotation.z = Math.sin(t * 1.3) * 0.12; };
  return g;
}

// ---------- Coletáveis ----------
export function createCoin() {
  const shape = new THREE.Shape(); shape.absarc(0, 0, 0.25, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.07, 0, Math.PI * 2, true); shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 16 });
  geo.center();
  const c = mesh(geo, mat(PAL.gold, { emissive: '#4a3000' }));
  const g = group(c);
  g.userData.update = (t) => { c.rotation.y = t * 3; };
  return g;
}

export function createKawarimiLog() {
  const g = group(blobShadow(0.35));
  const log = cyl(0.17, 0.17, 0.6, PAL.wood, 0, 0.18, 0, 10); log.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const end = mesh(new THREE.CircleGeometry(0.15, 10), mat('#E2B98A'), 0, 0.301 * s, 0); end.rotation.x = -s * Math.PI / 2; log.add(end); }
  g.add(log);
  return g;
}
```

### `js/models/glb.js`

```js
// Carrega modelos gerados por IA (assets/modelos/<nome>.glb). Se o arquivo não existir,
// mantém o modelo procedural — assim o jogo nunca quebra por falta de asset.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { blobShadow } from './util.js';

const loader = new GLTFLoader();
const cache = new Map();

export function loadGLB(nome) {
  if (!cache.has(nome)) {
    cache.set(nome, loader.loadAsync(`assets/modelos/${nome}.glb`).then((g) => g.scene).catch(() => null));
  }
  return cache.get(nome).then((s) => (s ? s.clone(true) : null));
}

/**
 * Troca o conteúdo visual de `alvo` (criado pela fábrica procedural) pelo .glb, se houver.
 * O grupo, a posição e o update continuam os mesmos.
 */
export async function upgradeComGLB(alvo, nome) {
  const modelo = await loadGLB(nome);
  if (!modelo) return false;
  modelo.traverse((m) => {
    if (m.isMesh && m.material && !m.material.map) m.material = new THREE.MeshLambertMaterial({ color: m.material.color });
  });
  alvo.clear();
  alvo.add(modelo, blobShadow(0.45));
  alvo.userData.update = (t) => { modelo.position.y = Math.abs(Math.sin(t * 3)) * 0.05; };
  return true;
}
```

### `js/models/props-city.js`

```js
// Peças modulares do mundo "Rua Neon" (ref: refs/cidade.jpg).
import * as THREE from 'three';
import { PAL, mat, mesh, box, cyl, group, canvasTex } from './util.js';

function signTex(text, color, bg = '#0d1a1a', w = 256, h = 96) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.font = `bold ${h * 0.55}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4);
    g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.6; g.fillText(text, w / 2, h / 2 + 4);
  });
}

function neonPlane(text, color, w, h) {
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, color) }));
}

export function martStore() {
  const g = group();
  g.add(box(3.4, 2.2, 2, PAL.wall, 0, 1.1, 0));
  g.add(box(3.6, 0.35, 2.2, '#5C5566', 0, 2.35, 0));
  // faixa neon
  for (const y of [1.7, 1.95]) g.add(box(3.62, 0.06, 2.22, '#FFE9F4', 0, y, 0, { emissive: PAL.neonPink }));
  const sign = neonPlane('MART', '#7DFFB0', 1.3, 0.45); sign.position.set(0, 1.82, 1.12); g.add(sign);
  // vitrines
  for (const x of [-1.05, 1.05]) g.add(box(1.0, 1.2, 0.05, '#3E4A63', x, 0.8, 1.01, { emissive: '#101828' }));
  g.add(box(0.8, 1.3, 0.05, '#2F3747', 0, 0.65, 1.01));
  const open = neonPlane('OPEN', '#FF4B5C', 0.45, 0.17); open.position.set(1.15, 0.95, 1.05); g.add(open);
  g.add(acUnit().translateX(0.9).translateY(2.52).translateZ(-0.3));
  return g;
}

export function vendingMachine() {
  const tex = canvasTex(64, 128, (g) => {
    g.fillStyle = '#F2F2F2'; g.fillRect(0, 0, 64, 128);
    const cols = ['#E8262B', '#2EF2FF', '#FFC93C', '#4FB06D', '#FF3FA4'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { g.fillStyle = cols[(r + c) % 5]; g.fillRect(6 + c * 11, 8 + r * 16, 7, 12); }
    g.fillStyle = '#C0392B'; g.fillRect(4, 80, 56, 30); g.fillStyle = '#222'; g.fillRect(10, 114, 44, 8);
  });
  const g = group(box(0.75, 1.5, 0.6, '#2C3E70', 0, 0.75, 0));
  const front = mesh(new THREE.PlaneGeometry(0.6, 1.25), mat('#ffffff', { map: tex, emissive: '#333333' }), 0, 0.78, 0.301);
  g.add(front);
  return g;
}

export function acUnit() {
  const g = group(box(0.7, 0.45, 0.35, '#D5D2DA', 0, 0.22, 0));
  const fan = mesh(new THREE.CircleGeometry(0.17, 16), mat('#55515F'), -0.1, 0.22, 0.18); g.add(fan);
  for (let a = 0; a < 4; a++) { const b = box(0.3, 0.04, 0.01, '#8B8794', -0.1, 0.22, 0.185); b.rotation.z = (a * Math.PI) / 4; g.add(b); }
  return g;
}

export function utilityPole(h = 5.5) {
  const g = group(cyl(0.09, 0.12, h, '#6D6470', 0, h / 2, 0, 8));
  g.add(box(1.2, 0.08, 0.1, '#5A525E', 0, h - 0.4, 0), box(0.35, 0.4, 0.25, '#7E7682', -0.25, h - 1.3, 0.12));
  return g;
}

/** Fio em catenária entre dois pontos. */
export function wire(a, b, sag = 0.6) {
  const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  return mesh(new THREE.TubeGeometry(curve, 16, 0.015, 4), mat('#1E1A24'));
}

export function pipe(points, r = 0.07) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05);
  return mesh(new THREE.TubeGeometry(curve, 24, r, 8), mat('#4E6A9A'));
}

export function ladder(h = 2.5) {
  const g = group();
  for (const x of [-0.2, 0.2]) g.add(box(0.05, h, 0.05, '#4E4A58', x, h / 2, 0));
  for (let y = 0.25; y < h; y += 0.3) g.add(box(0.4, 0.04, 0.04, '#4E4A58', 0, y, 0));
  return g;
}

export function rooftopBuilding(w = 4, h = 2, d = 2.2) {
  const g = group(box(w, h, d, '#A57E68', 0, h / 2, 0));
  g.add(box(w + 0.1, 0.15, d + 0.1, '#5C5566', 0, h + 0.05, 0)); // parapeito/laje
  g.add(box(0.6, 0.7, 0.05, '#5E5868', w * 0.15, 0.6, d / 2 + 0.01));
  return g;
}

export function sidewalk(len = 20) {
  const g = group(box(len, 0.2, 2.5, '#7A7386', 0, 0.1, 0));
  g.add(box(len, 0.22, 0.2, '#9B94A6', 0, 0.11, 1.25));
  return g;
}

export function street(len = 20) {
  const g = group(box(len, 0.05, 4, PAL.asphalt, 0, 0, 0));
  for (let i = 0; i < 5; i++) g.add(box(1.8, 0.02, 0.28, '#EDEDED', -6, 0.035, -1.4 + i * 0.6));
  for (let x = -len / 2 + 1; x < len / 2; x += 4) g.add(box(1.0, 0.12, 0.25, '#4A4554', x, 0.06, 1.8));
  return g;
}

/** Silhueta de skyline com janelas neon esparsas. */
export function skyline(len = 40, seed = 1) {
  const g = group();
  let x = -len / 2, s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  while (x < len / 2) {
    const w = 1.5 + rnd() * 2.5, h = 3 + rnd() * 6;
    g.add(box(w, h, 1, '#2E2A5E', x + w / 2, h / 2, 0));
    if (rnd() < 0.35) g.add(box(0.15, 0.6, 0.02, rnd() < 0.5 ? PAL.neonPink : PAL.neonCyan, x + w * 0.3, h * 0.7, 0.51, { emissive: '#ffffff' }));
    x += w + rnd() * 0.3;
  }
  return g;
}
```

### `js/models/props-village.js`

```js
// Peças modulares do mundo "Vila das Cerejeiras" (ref: refs/vila.jpg).
import * as THREE from 'three';
import { PAL, mat, mesh, box, cyl, sphere, group } from './util.js';

/** Bloco de terreno: topo de grama + lateral de terra. 1 unidade = 1 tile. */
export function terrainBlock(w, h, d, top = PAL.grass) {
  return group(
    box(w, h, d, PAL.dirt, 0, h / 2, 0),
    box(w + 0.06, 0.18, d + 0.06, top, 0, h, 0),
  );
}

export function cherryTree(scale = 1) {
  const g = group();
  const trunk = cyl(0.08, 0.13, 1.1, '#6B4630', 0, 0.55, 0, 6, { flat: true });
  const branch = cyl(0.04, 0.06, 0.5, '#6B4630', 0.15, 1.0, 0, 5, { flat: true }); branch.rotation.z = -0.7;
  g.add(trunk, branch);
  const puffs = [[0, 1.45, 0, 0.55], [-0.45, 1.25, 0.1, 0.4], [0.45, 1.3, -0.05, 0.42], [0.1, 1.2, 0.35, 0.38], [-0.1, 1.75, -0.1, 0.35]];
  for (const [x, y, z, r] of puffs) g.add(sphere(r, Math.random() < 0.5 ? PAL.sakura : PAL.sakuraDark, x, y, z, 1));
  g.scale.setScalar(scale);
  return g;
}

export function torii() {
  const g = group();
  for (const s of [-1, 1]) {
    g.add(cyl(0.07, 0.08, 1.4, PAL.red, s * 0.55, 0.7, 0, 8));
    g.add(cyl(0.1, 0.1, 0.1, PAL.black, s * 0.55, 0.05, 0, 8));
  }
  g.add(box(1.4, 0.08, 0.14, PAL.red, 0, 1.15, 0));
  const kasagi = box(1.7, 0.1, 0.2, PAL.black, 0, 1.42, 0);
  g.add(box(1.6, 0.1, 0.18, PAL.red, 0, 1.34, 0), kasagi);
  g.add(box(0.08, 0.2, 0.08, PAL.red, 0, 1.24, 0));
  return g;
}

export function stoneLantern() {
  const c = PAL.stone;
  return group(
    box(0.3, 0.08, 0.3, c, 0, 0.04, 0, { flat: true }),
    cyl(0.06, 0.07, 0.35, c, 0, 0.25, 0, 6, { flat: true }),
    box(0.26, 0.06, 0.26, c, 0, 0.45, 0),
    box(0.2, 0.18, 0.2, '#FFE7A8', 0, 0.57, 0, { emissive: '#8a6a20' }),
    mesh(new THREE.ConeGeometry(0.24, 0.16, 4), mat(c, { flat: true }), 0, 0.74, 0),
    sphere(0.04, c, 0, 0.84, 0, 0),
  );
}

export function house() {
  const g = group();
  g.add(box(2.2, 1.2, 1.6, PAL.wood, 0, 0.6, 0));
  // tábuas verticais
  for (let x = -1; x <= 1; x += 0.25) g.add(box(0.03, 1.2, 0.02, PAL.woodDark, x, 0.6, 0.81));
  g.add(box(0.5, 0.8, 0.04, PAL.woodDark, 0.4, 0.4, 0.82), box(0.45, 0.3, 0.04, '#3A2A20', -0.5, 0.75, 0.82));
  // telhado em prisma
  const shape = new THREE.Shape([new THREE.Vector2(-1.45, 0), new THREE.Vector2(1.45, 0), new THREE.Vector2(0, 0.85)]);
  const roof = mesh(new THREE.ExtrudeGeometry(shape, { depth: 2.1, bevelEnabled: false }), mat(PAL.roof, { flat: true }), 0, 1.2, -1.05);
  g.add(roof, box(3.0, 0.08, 0.1, '#33333F', 0, 2.05, 0));
  g.add(box(2.4, 0.15, 1.8, PAL.woodDark, 0, 0.07, 0));
  return g;
}

export function fence(len = 3) {
  const g = group();
  for (let x = 0; x <= len; x += 0.25) g.add(cyl(0.025, 0.025, 0.45, '#C9A15F', x, 0.22, 0, 5));
  g.add(box(len, 0.04, 0.04, '#B88F4F', len / 2, 0.35, 0), box(len, 0.04, 0.04, '#B88F4F', len / 2, 0.15, 0));
  return g;
}

/** Campo de arroz com brotos em InstancedMesh. */
export function riceField(w = 4, d = 3) {
  const g = group(box(w, 0.1, d, '#7FAE5C', 0, 0.05, 0));
  const blade = new THREE.ConeGeometry(0.03, 0.3, 3);
  const n = Math.floor(w * 4) * Math.floor(d * 3);
  const inst = new THREE.InstancedMesh(blade, mat(PAL.bamboo, { flat: true }), n);
  const m = new THREE.Matrix4(); let i = 0;
  for (let x = 0; x < Math.floor(w * 4); x++) for (let z = 0; z < Math.floor(d * 3); z++) {
    m.makeRotationZ((Math.random() - 0.5) * 0.4);
    m.setPosition(-w / 2 + 0.12 + x / 4, 0.25, -d / 2 + 0.15 + z / 3);
    inst.setMatrixAt(i++, m);
  }
  g.add(inst);
  return g;
}

export function bridge(len = 2.4) {
  const g = group();
  const arch = (x) => Math.sin((x / len) * Math.PI) * 0.35;
  for (let x = 0; x < len; x += 0.2) {
    const p = box(0.18, 0.06, 1.0, PAL.wood, x - len / 2 + 0.1, 0.4 + arch(x + 0.1), 0);
    g.add(p);
  }
  for (const z of [-0.48, 0.48]) {
    for (let x = 0; x <= len; x += len / 4) g.add(box(0.1, 0.5, 0.1, PAL.woodDark, x - len / 2, 0.55 + arch(x), z));
    const rail = box(len, 0.06, 0.06, PAL.woodDark, 0, 0.85 + 0.2, z); g.add(rail);
  }
  return g;
}

export function rock(s = 0.3) {
  const r = sphere(s, PAL.stone, 0, s * 0.4, 0, 0); r.scale.y = 0.6; r.rotation.y = Math.random() * 3; return r;
}

export function water(w, d) {
  const m = box(w, 0.1, d, PAL.water, 0, 0, 0, { flat: true, opacity: 0.9 });
  return m;
}

// ---------- Fundo ----------
export function fujiMountain() {
  return group(
    mesh(new THREE.ConeGeometry(9, 6, 7), mat('#6E6A8E', { flat: true }), 0, 3, 0),
    mesh(new THREE.ConeGeometry(3.2, 2.2, 7), mat('#F5F3FA', { flat: true }), 0, 4.95, 0),
  );
}

export function hill(r = 4, color = PAL.grassDark) {
  const h = sphere(r, color, 0, 0, 0, 2, {}); h.scale.y = 0.55; return h;
}

export function cloud() {
  const g = group();
  for (const [x, y, s] of [[0, 0, 1], [0.9, -0.1, 0.7], [-0.9, -0.15, 0.65], [0.3, 0.3, 0.6]]) {
    const p = sphere(s, '#F7D4DE', x, y, 0, 0, { flat: true, emissive: '#5a3040' }); p.scale.set(1.6, 0.45, 0.8); g.add(p);
  }
  return g;
}
```

### `js/models/util.js`

```js
// Helpers de modelagem low-poly: materiais em cache e primitivas posicionadas.
import * as THREE from 'three';

export const PAL = {
  cream: '#FFF4DC', cheek: '#FF8FA3', red: '#E8262B', teal: '#19C3C3', white: '#FFFFFF',
  black: '#1B1B22', gold: '#FFC93C', wood: '#8A5A3B', woodDark: '#5E3B25', bamboo: '#4FB06D',
  grass: '#8DBF6A', grassDark: '#6FA357', dirt: '#8C6448', path: '#D9BE96', stone: '#9C9A94',
  sakura: '#F4B6C8', sakuraDark: '#E79AB2', roof: '#4A4A5C', water: '#4C8FD6',
  neonPink: '#FF3FA4', neonCyan: '#2EF2FF', concrete: '#8E8597', asphalt: '#5E5868', wall: '#C9A27E',
};

const cache = new Map();
/** Material Lambert reaproveitado por cor/opções. */
export function mat(color, { flat = false, emissive = null, opacity = 1, map = null } = {}) {
  const key = `${color}|${flat}|${emissive}|${opacity}|${map ? map.uuid : ''}`;
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshLambertMaterial({
      color, flatShading: flat, map,
      emissive: emissive ?? '#000000',
      transparent: opacity < 1, opacity,
    }));
  }
  return cache.get(key);
}

export function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  return m;
}

export const box = (w, h, d, color, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat(color, o), x, y, z);
export const cyl = (rt, rb, h, color, x, y, z, seg = 8, o) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o), x, y, z);
export const sphere = (r, color, x, y, z, detail = 1, o = { flat: true }) =>
  mesh(new THREE.IcosahedronGeometry(r, detail), mat(color, o), x, y, z);

export function group(...children) {
  const g = new THREE.Group();
  children.forEach((c) => c && g.add(c));
  return g;
}

/** Textura desenhada num canvas (rostos, letreiros). */
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Sombra "blob" (círculo escuro) — o GDD proíbe sombras em tempo real. */
let blobTex;
export function blobShadow(radius = 0.5) {
  blobTex ??= canvasTex(64, 64, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, 'rgba(0,0,0,0.45)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.01;
  return m;
}
```

### `js/scenes/city.js`

```js
// Diorama "Rua Neon" montado com as peças modulares.
import * as THREE from 'three';
import * as C from '../models/props-city.js';
import { cloud } from '../models/props-village.js';
import { createTofuKid, createDaruma, createCoin } from '../models/characters.js';
import { group } from '../models/util.js';

export const sky = ['#5B3AA8', '#C8509E', '#FF9E5E'];

export function buildCity() {
  const g = group(), anim = [];
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); if (o.userData.update) anim.push(o); return o; };

  put(C.skyline(70, 3), 0, -0.2, -22);
  put(C.skyline(60, 7), 0, -0.2, -14).scale.y = 0.7;
  [[-10, 11, -25], [6, 12, -28], [16, 9, -24]].forEach(([x, y, z]) => put(cloud(), x, y, z).scale.setScalar(1.4));

  put(C.street(30), 0, 0, 3.5);
  put(C.sidewalk(30), 0, 0, 0.3);

  put(C.martStore(), -3, 0.2, -1.2);
  put(C.vendingMachine(), -5.6, 0.2, -0.2);
  put(C.rooftopBuilding(5, 1.6, 2.4), 5, 0.2, -1.3);
  put(C.rooftopBuilding(3, 2.6, 2.4), 9, 0.2, -1.6);
  put(C.acUnit(), 9.2, 2.85, -1.6);
  put(C.ladder(2.6), 10.2, 0.2, -0.38);
  put(C.pipe([[3, 0.3, -0.05], [3, 1.4, -0.05], [3.6, 1.6, -0.05]]), 0, 0, 0);
  put(C.pipe([[7, 1.6, -0.3], [7.4, 1.9, -0.3], [7.4, 2.3, -0.8]], 0.06), 0, 0, 0);

  const poles = [[-8, -2.5], [1.5, -2.5], [12, -2.5]];
  poles.forEach(([x, z]) => put(C.utilityPole(), x, 0.2, z));
  for (let i = 0; i < poles.length - 1; i++) for (const dy of [5.3, 4.9]) {
    g.add(C.wire(new THREE.Vector3(poles[i][0] - 0.5, dy, -2.5), new THREE.Vector3(poles[i + 1][0] - 0.5, dy, -2.5), 0.7));
    g.add(C.wire(new THREE.Vector3(poles[i][0] + 0.5, dy, -2.5), new THREE.Vector3(poles[i + 1][0] + 0.5, dy, -2.5), 0.8));
  }

  const tofu = put(createTofuKid(), -1.8, 2.75, -1); tofu.userData.mode = 'run';
  put(createDaruma(), 4.2, 1.95, -0.8);
  [[0, 3.3], [1, 3.1], [2, 2.7], [3, 2.4]].forEach(([x, y]) => put(createCoin(), x, y, -1));

  return { group: g, anim, focus: [1.5, 1.6, 0] };
}
```

### `js/scenes/lineup.js`

```js
// Vitrine dos personagens lado a lado.
import * as Ch from '../models/characters.js';
import { group, box, PAL } from '../models/util.js';
import { upgradeComGLB } from '../models/glb.js';

export const sky = ['#2B1055', '#D53A9D', '#FF9E5E'];

export function buildLineup() {
  const g = group(box(12, 0.2, 3, PAL.grass, 0, -0.1, 0)), anim = [];
  const items = [Ch.createOni, Ch.createDaruma, Ch.createTofuKid, Ch.createOrigamiNinja, Ch.createLanternGhost, Ch.createKawarimiLog];
  const nomes = ['oni', 'daruma', 'tofu', 'ninja', 'lanterna', 'tora'];
  items.forEach((f, i) => {
    const o = f(); o.position.x = (i - 2.5) * 1.8;
    if (f === Ch.createTofuKid) o.scale.setScalar(1.4);
    g.add(o); if (o.userData.update) anim.push(o);
    upgradeComGLB(o, nomes[i]); // usa o modelo de IA se existir em assets/modelos/
  });
  const coin = Ch.createCoin(); coin.position.set(0, 2.3, 0); g.add(coin); anim.push(coin);
  return { group: g, anim, focus: [0, 0.7, 0] };
}
```

### `js/scenes/village.js`

```js
// Diorama "Vila das Cerejeiras" montado com as peças modulares.
import * as V from '../models/props-village.js';
import { createTofuKid, createDaruma, createCoin } from '../models/characters.js';
import { group } from '../models/util.js';

export const sky = ['#8C86C9', '#C9A3C8', '#F2C4C4'];

export function buildVillage() {
  const g = group(), anim = [];
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); if (o.userData.update) anim.push(o); return o; };

  // fundo
  put(V.fujiMountain(), 14, -1, -40);
  [[-20, -28, 9], [-8, -30, 8], [4, -32, 9], [18, -26, 8], [-14, -18, 5], [10, -18, 5]]
    .forEach(([x, z, r], i) => put(V.hill(r, i % 2 ? '#7FAF62' : '#6FA357'), x, 0, z));
  [[-12, 14, -30], [0, 16, -34], [16, 15, -30]].forEach(([x, y, z]) => put(V.cloud(), x, y, z).scale.setScalar(1.5));

  // terraços
  put(V.terrainBlock(10, 1.4, 3), -4, 0, -6);
  put(V.terrainBlock(12, 0.9, 3), 6, 0, -5);
  put(V.terrainBlock(10, 0.6, 4), -5, -0.6, -1.5);
  put(V.terrainBlock(8, 0.6, 4), 8.5, -0.6, -1.5);
  put(V.terrainBlock(7, 0.4, 3), -5, -1.4, 2.5);
  put(V.terrainBlock(7, 0.4, 3), 8.5, -1.4, 2.5);

  put(V.house(), -5, 1.6, -6.4);
  put(V.fence(3), -3.6, 1.6, -4.9);
  put(V.torii(), 0.2, 1.6, -4.8);
  put(V.riceField(5, 2.5), -6, 0.05, -1.3);
  put(V.riceField(5, 2.5), 8, 0.05, -1.3);
  put(V.bridge(2.6), 2.2, -1.2, 1.5, 0);
  put(V.water(3, 8), 2.2, -1.3, 0);

  [[-9, 1.6, -6], [-1.5, 1.6, -6.6], [10, 1.1, -5.5], [-10, -0.5, 2.2], [11, -0.5, 2.2]]
    .forEach(([x, y, z], i) => put(V.cherryTree(0.9 + (i % 3) * 0.2), x, y, z));
  [[-0.6, 0, -2.5], [1.4, 1.1, -4.4], [-1.2, -0.9, 1], [5.6, -0.9, 0.9]]
    .forEach(([x, y, z]) => put(V.stoneLantern(), x, y, z));
  put(V.rock(0.3), 7, -0.9, 1.8);

  // personagens e moedas
  const tofu = put(createTofuKid(), -1.5, 1.6, -4.5); tofu.userData.mode = 'run';
  put(createDaruma(), 6.5, -0.9, 1.5);
  [[0.8, 2.9], [1.8, 2.6], [2.8, 2.1], [3.8, 1.6]].forEach(([x, y]) => put(createCoin(), x, y, -4));

  return { group: g, anim, focus: [1, 0.8, 0] };
}
```

### `ia/otimizar_glb.py`

```py
"""Otimiza um .glb gerado por IA para rodar no celular.

Uso (sem abrir a interface do Blender):
  blender -b -P ia/otimizar_glb.py -- entrada.glb saida.glb [altura=0.9] [max_faces=4000]

Faz: importa, junta as malhas, reduz polígonos (Decimate), apoia os pés em y=0,
centraliza em X/Z, ajusta a altura em unidades do jogo (1 tile = 1) e exporta .glb.
Texturas são reduzidas para no máximo 1024 px.
"""
import sys
import bpy

args = sys.argv[sys.argv.index("--") + 1:]
entrada, saida = args[0], args[1]
altura = float(args[2]) if len(args) > 2 else 0.9
max_faces = int(args[3]) if len(args) > 3 else 4000

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=entrada)

malhas = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not malhas:
    sys.exit("Nenhuma malha no arquivo.")

# aplica transformações e junta tudo num objeto só
bpy.ops.object.select_all(action="DESELECT")
for o in malhas:
    o.select_set(True)
bpy.context.view_layer.objects.active = malhas[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(malhas) > 1:
    bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
for o in [o for o in bpy.context.scene.objects if o.type != "MESH"]:
    bpy.data.objects.remove(o)

faces = len(obj.data.polygons)
if faces > max_faces:
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.ratio = max_faces / faces
    bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()

# Blender é Z-up; o exportador glTF converte para Y-up.
xs = [(obj.matrix_world @ v.co) for v in obj.data.vertices]
minz, maxz = min(v.z for v in xs), max(v.z for v in xs)
cx = (min(v.x for v in xs) + max(v.x for v in xs)) / 2
cy = (min(v.y for v in xs) + max(v.y for v in xs)) / 2
escala = altura / (maxz - minz)
for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * escala
    v.co.y = (v.co.y - cy) * escala
    v.co.z = (v.co.z - minz) * escala

for img in bpy.data.images:
    w, h = img.size
    if max(w, h) > 1024:
        f = 1024 / max(w, h)
        img.scale(int(w * f), int(h * f))

bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", use_selection=False)
print(f"OK: {saida}  faces {faces} -> {len(obj.data.polygons)}  altura {altura}")
```

### `ia/README.md`

```md
# Modelos 3D com IA — passo a passo

```
entradas/*.png ──(Colab GPU: Hunyuan3D-2 ou TripoSR)──▶ brutos/*.glb
brutos/*.glb   ──(Blender: otimizar_glb.py)──────────▶ assets/modelos/<nome>.glb ──▶ jogo
```

1. **Imagens de entrada** — `entradas/` já tem tofu, oni, daruma, ninja e lanterna renderizados
   de frente em fundo branco (regere com `render_entradas.html?p=<nome>`). Pode trocar por arte
   sua: 1 personagem, fundo liso, vista 3/4, sem cortar pés.
2. **Gerar no Colab** — abra `gerar_modelos_colab.ipynb` no Google Colab (Arquivo → Fazer upload),
   escolha GPU T4 e rode as células. Baixe o `modelos_gerados.zip`.
3. **Otimizar** — coloque os `.glb` em `brutos/` e rode (o Claude Code pode rodar isso por você):
   ```
   blender -b -P ia/otimizar_glb.py -- ia/brutos/tofu.glb assets/modelos/tofu.glb 0.9 4000
   ```
   Argumentos: entrada, saída, altura em tiles, máximo de faces.
4. **No jogo** — qualquer `assets/modelos/<nome>.glb` substitui o modelo procedural automaticamente
   (`js/models/glb.js`). Nomes: `tofu`, `oni`, `daruma`, `ninja`, `lanterna`, `tora`.
   Sem o arquivo, o modelo procedural continua valendo.
```
