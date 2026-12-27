# Noite em Seul (달빛편의점)

Primeiro cenário de um simulador de vida na Coreia: uma loja de conveniência sem atendente, de madrugada, com chuva. O jogador escolhe o lámen, paga no caixa automático, cozinha na máquina e come no balcão da janela.

**Episódio 1, "O guarda-chuva que sobrou":** enquanto o jogador come, entra Do-yun, um entregador encharcado. Duas escolhas mudam a conversa, e o final deixa o gancho do Episódio 2. O modo livre continua disponível na tela inicial.

**O terraço (옥탑방):** segundo cenário, aberto pelo botão "Visitar o terraço". Sem história por enquanto, só a vida no lugar: cozinhar lámen no estrado, colher e regar a horta, tirar kimchi do jarro, recolher a roupa, acender as luzes, tomar café e ver a noite cair. Só é baixado quando pedido.

O coreano dos diálogos ainda precisa da revisão de um falante nativo antes de qualquer lançamento.

Roda no navegador (Three.js), no celular e no computador. Todos os nomes e marcas são fictícios.

## Outro jogo: Último sinal (`drone/`)

Simulador de drone FPV de combate, separado da Noite em Seul. Alvos fictícios e sem pessoas à vista. Sete missões (uma noturna, com câmera térmica, uma contra bonecos de treino em trincheiras e prédios destruídos, com opção de neve, e uma emboscada na neblina) e voo livre, três drones (impacto, cargas e interceptador), três modos de voo (assistido, angular e acro), toque, teclado e controle.

    cd drone && python3 -m http.server 8000

| Arquivo | Conteúdo |
|---|---|
| `drone/js/voo.js` | Física do drone e fichas de cada tipo |
| `drone/js/mundo.js`, `plantas.js` | Terreno, estrada, vila, colisão, árvores e capim |
| `drone/js/inimigos.js`, `missoes.js` | Alvos, armas e regras das missões |
| `drone/js/tela.js`, `osd.js` | Vídeo analógico do óculos (falha em faixas, perda de cor, borrão de velocidade, corte no impacto), modo digital e letreiro |
| `drone/js/cabine.js` | O que a câmera vê do próprio drone: carga, fios em espiral, hélices e bombas penduradas |
| `drone/js/campo.js` | Crateras (antigas e abertas pelo jogador), fumaça e fogo no horizonte, faróis na neblina |
| `drone/js/noite.js` | Noite, luz do fogo e temperatura de cada material |
| `blender/drone_modelos.py`, `drone_plantas.py` | Veículos, casas, drones e recortes das árvores |
| `blender/compactar_drone.mjs`, `arte/drone_fotos.py` | Compactam os modelos e as texturas |

## Rodar

    cd jogo && python3 -m http.server 8000

Abra `http://localhost:8000`. Não há etapa de build: `jogo/` é a pasta publicada.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `jogo/` | O jogo: página, código (`js/`), modelos e texturas (`assets/`), Three.js r188 (`vendor/`) |
| `blender/loja.py` | Modela a loja e a rua, calcula a luz no Cycles e exporta o GLB e os lightmaps |
| `blender/props.py` | Tigela, macarrão (com amolecimento por shape key), ovo, embalagens e as fotos dos pacotes |
| `blender/compactar.mjs` | Reduz o GLB |
| `blender/doyun.py` | Gera o Do-yun: corpo, roupa com simulação de tecido, cabelo, expressões e texturas (`doyun_foto.py` tira as fotos de conferência) |
| `blender/terraco.py` | Modela o terraço, o bairro e a serra, calcula a luz e exporta (`base.py` guarda as ferramentas de modelagem) |
| `jogo/js/terraco.js` | Carrega o terraço: céu, névoa da cidade, luzes, carros, roupas e folhas ao vento |
| `jogo/js/pano.js` | Física das roupas do varal (vento, peso e quem passa perto) |
| `blender/vizinhos.py` | Prédios vizinhos em detalhe: fachadas, telhados e viela |
| `blender/compactar_terraco.mjs` | Deixa o terraço leve: corta o que nunca aparece, simplifica, divide em blocos e comprime |
| `jogo/js/vida.js` | O que dá para fazer no terraço |
| `jogo/js/pontos.js`, `efeitos.js` | Etiquetas de interação, animações, vapor e fervura, comuns aos dois lugares |
| `jogo/js/episodio.js` | Cenas, falas e escolhas do Episódio 1 |
| `jogo/js/personagem.js` | Movimento do personagem (andar, sentar, mãos, olhar, fala) e o reflexo dele no vidro |
| `jogo/js/hangul.js` | Escreve o nome do jogador em coreano (aproximação pelo som) |
| `arte/` | Rótulos, placas e telas em coreano (`atlas.mjs`) e texturas de superfície (`texturas.py`) |

## Refazer os arquivos

Python 3.11 com `bpy==4.5.18`, `opencv-python-headless` e `pillow`; Node com `three`, `@gltf-transform/{core,functions,extensions}` e as fontes `@fontsource/*` usadas em `arte/atlas.mjs`.

    python blender/props.py fotos && NODE_MODULES=... node arte/atlas.mjs && python arte/texturas.py
    python blender/props.py glb && python blender/loja.py 32 2048
    NODE_MODULES=... node blender/compactar.mjs jogo/assets/loja.glb jogo/assets/loja.glb

    MH=<pasta anny/data> TMP_DY=<saída> python blender/doyun.py final   # depois, copie doyun.glb para jogo/assets/

`MH` é a pasta `data` do pacote PyPI `anny` 0.6.2, que traz os dados do MakeHuman.

    # terraço: <arte> e <cache> são pastas temporárias
    python arte/terraco_fotos.py <cache> && NODE_MODULES=... node arte/terraco.mjs <arte>
    python blender/terraco.py <arte> <cache> 16 2048 jogo
    NODE_MODULES=... node blender/compactar_terraco.mjs <arte>/terraco.glb jogo/assets/terraco.glb

`loja.py 8 1024` faz um rascunho em cerca de 2 minutos; a versão final leva bem mais.

## Como fica realista e leve

- **Luz gravada:** o Cycles calcula a luz com rebatimentos e grava em lightmaps (loja, móveis, rua) e na cor dos vértices (produtos). O celular não calcula luz em tempo real.
- **Brilhos:** sondas de ambiente capturadas dentro da própria cena.
- **Reflexos:** um único reflexo plano serve ao piso e à rua molhada, desfocado conforme a rugosidade.
- **Poucos desenhos:** malhas unidas por material e rótulos em três atlas.

| Nível | Resolução | Reflexo plano | Brilho dos letreiros |
|---|---|---|---|
| Baixo | 1x | não | não |
| Médio | até 1,5x | 35% da tela | não |
| Alto | até 2x | 60% da tela | sim |

Abaixo de 38 quadros por segundo por três segundos, a resolução cai sozinha.

## Créditos

Madeira, asfalto e calçada: [Poly Haven](https://polyhaven.com) (CC0), por Jenelle van Heerden, Rob Tuytel e Amal Kumar (`arte/fotograficas.py`, a rodar depois de `texturas.py`). Terraço, também Poly Haven (CC0): céu `belfast_sunset_puresky`, por Greg Zaal, Dimitrios Savva e Jarod Guest; piso, tábuas, tijolo, reboco e cimento, por Dario Barresi, Dimitrios Savva e Rob Tuytel. Corpo, esqueleto e expressões do personagem: dados do MakeHuman (CC0). Three.js: licença MIT. Fontes: SIL OFL.
