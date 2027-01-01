# Protótipo bodycam

Inspirado no jogo Bodycam: a base que vale para tudo o que for feito aqui está em `../CLAUDE.md`.

FPS no navegador em Three.js, sem etapa de build. Não precisa de internet (a biblioteca Three.js e as fontes estão em `bib/`), só de um servidor local:

    cd jogo && python3 -m http.server 8000

Depois abra http://localhost:8000.

| Arquivo | O que faz |
|---|---|
| `js/bodycam.js` | lente, exposição, ruído e cor. `estilos` guarda os dois ajustes: `jogo` e `real` |
| `js/vila.js` | mapa grande (60 x 46 m): ronda, piso e eco de cada lugar |
| `js/favela.js` | favela Alto do Sol, planta V5 (bases a 67 m uma da outra, 12 m de desnível): ligação do mapa, ecos e pisos; paredes em ângulo, alturas do chão e o que se vê de cada trecho vêm no JSON |
| `js/armazem.js` | Armazém 07 (72 x 60 m): lados leste e oeste, rotas, ecos e pisos |
| `js/porto.js` | piso molhado com reflexo, água do cais, céu em volta e telhas translúcidas |
| `js/desgaste.js` | desgaste no material da favela: limo, umidade, tinta descascada até o tijolo, sujeira, poças e detritos; também faz a luz pronta respeitar o relevo das texturas |
| `js/times.js` | dois times: polícia (base de baixo) e bandidos (base de cima), com o jogador em qualquer um; rodadas, abates e mortes, e câmera do colega para quem morreu |
| `js/medidor.js` | registro de desempenho por minuto, ligado no menu e guardado só no aparelho |
| `js/carga.js` | Porcentagem do carregamento. Os totais em KB de cada mapa são medidos: refazer a conta se os arquivos mudarem de tamanho |
| `js/sinal.js` | a câmera de quem morre: chiado, corte e passagem para a câmera de um colega vivo |
| `js/caderno.js` | caderno aberto com o placar, só nos segundos iniciais; as folhas são desenhadas nítidas por cima da lente |
| `js/casa.js` | carregador dos mapas prontos e o mapa do resgate: materiais com luz assada, pontos dos reféns, ronda e saída |
| `js/refem.js` | reféns (preso, solto, seguindo) e regras da missão |
| `js/mundo.js` | troca de mapa, luz de quem se mexe, galpão com luz calculada no carregamento, colisão por material e caminho do inimigo |
| `js/arma.js` | tabela das 18 armas (medidas em metros), braços, mangas, peças móveis e etapas da recarga; `Anima` toca os clipes que vêm no arquivo das armas próprias (`anima: true`); na mão dos bots elas viram uma malha só, sem clipes |
| `js/mao.js` | mãos com 25 ossos e as poses dos dedos |
| `js/inimigo.js` | esquadra: papéis (avança, flanqueia, segura), níveis de dificuldade, postura e zonas de acerto |
| `js/granada.js` | flash, fumaça e normal: modelos, mão, voo e quique, efeitos e a nuvem que tapa a visão. Uma de cada por rodada; tempos e raios no começo do arquivo |
| `js/queda.js` | sete mortes animadas, escolhidas pelo lugar do tiro |
| `js/passo.js` | movimento dos personagens: mistura ciclos de captura por direção e velocidade e prende os pés no chão e nos degraus; os ciclos (`modelos/passos.json`) saem de `ferramentas/ciclos.py` |
| `js/tropeco.js` | quem leva tiro e não morre perde o equilíbrio (pêndulo sobre os pés); vale para bots e jogador |
| `js/corpo.js` | braços e pernas por geometria e a física que assume no fim da queda |
| `js/som.js` | toca as gravações, o eco de cada cômodo e os sons em volta do jogador; sem o banco, usa sons sintetizados |
| `js/sons.js`, `sons/banco.mp3` | gravações reais em um arquivo só e onde cada uma começa (gerados por `ferramentas/sons/sons.py`) |
| `js/main.js` | jogador, câmera, tiro, controles e ligação do menu |
| `js/menu.js` | telas do menu (início, jogar, configurações, controles, créditos, pausa). Os `<select>` do `index.html` guardam a escolha; os botões são desenhados por cima. Capas dos mapas em `modelos/capas/` |

Modelos em `modelos/` (fontes em `modelos/LICENCAS.txt`):

- Personagens (`modelos/gente/`): quatro policiais corpulentos e quatro bandidos magros, feitos por `ferramentas/pessoas/`. Corpos do MakeHuman (CC0); roupa, equipamento, cabelo e tatuagem próprios. Fotos serviram só para porte e vestimenta: nada de rosto real, brasão, marca ou símbolo de facção. Animações de "Infantry Soldier", vinish.dev, CC BY 4.0. O crédito é obrigatório e está no menu do jogo; não remova.
- Calibre 12: "Remington 870 (PBR|GR)", tris.blend, CC BY 4.0, feita por `ferramentas/calibre12.py`. Crédito obrigatório, no menu.
- M16, AK-47, M4, FAL, AR-10 e pistola 9 mm: modelos próprios, feitos por `ferramentas/fuzis/`; fotos de perfil serviram só para medir.
- Demais armas: Mega Weapon Pack, 3DAssets.dev, CC0, com retopologia e texturas assadas.
- Mãos: WebXR Input Profiles, MIT; mantenha o aviso em `modelos/LICENCAS.txt`.
- Casa, vila, favela e armazém: móveis e texturas da Poly Haven, CC0; reféns do MakeHuman, CC0.

Som do tiro: `js/som.js` leva a gravação limpa e soma o eco do lugar; ao ar livre são reflexões separadas (fachadas, depois o morro). `ferramentas/sons/mede.py` compara o que sai do jogo com a gravação original.

Galpão e mangas são gerados por código. As gravações de som são CC0 (fontes em `modelos/LICENCAS.txt`).

`ferramentas/` tem os scripts do Blender 4.0 que geraram os modelos. Eles usam caminhos relativos à pasta de trabalho e ao pacote original em `../pacote/`. Ordem: `mao.py` (luva e pele), `sol1.py`, `sol2.py`, `sol3.py`, `mao3.py`, `manga.py`, `arma.py <nome>`, `normais.py`.

`ferramentas/fuzis/` faz do zero no Blender o M16, o AK-47, o M4, o FAL, o AR-10 e a pistola 9 mm, nesta ordem (`D` é a pasta de trabalho):

1. `blender -b -P modela.py -- m16 D`: malha por código (um arquivo por arma; `m4.py` e `ar10.py` aproveitam peças de `m16.py`; `malha.py` tem as formas), com ferrolho, gatilho, carregador, seletor e tampa separados. A peça `fita` é o remendo de fita isolante, que só aparece com os bandidos.
2. `python marcas.py D`: gravações no metal, com números inventados.
3. `blender -b D/m16-malha.blend -P textura.py -- m16 D 2048`: cor, relevo e brilho calculados e gravados em imagem.
4. `blender -b D/m16-cor.blend -P anima.py -- m16 D modelos/armas/m16.glb`: clipes `tiro`, `gatilho`, `recarga`, `rapida` e `vazia`, o caminho da mão esquerda (`mao`), o balanço da arma (`inclina`) e a hora de cada som e dedo (`marcas`). Os pontos de mão de cada arma estão em `CFG`. O jogo só toca o que está no arquivo.

`foto.py` tira retratos da malha ou da textura.

Armas dos bots: `DOS_BOTS`, em `js/main.js`, com o peso de cada uma no sorteio. Valem para os dois lados: M4, FAL, AR-10 e, mais rara, a pistola 9 mm.

`ferramentas/pessoas/` faz os oito personagens (`D` é a pasta de trabalho, `A` a pasta `assets` do pacote npm `ara3d-data`, `N` o nome):

    python corpo.py <pasta casa do MakeHuman> D/corpo [nomes] # gente.py: altura, peso, músculo, idade, pele, cabelo e tatuagens de cada um
    python pele.py A D/corpo [nomes]                        # pele com tom, barba, cabelo raspado e tatuagem; sem nomes, as estampas
    blender -b -P monta.py -- D/corpo A D/fino/N.blend N    # roupa com simulação de pano (pecas.py, roupa.py, materiais.py)
    blender -b D/fino/N.blend -P assa.py -- N D/leve 12000  # tira o que não aparece, reduz, empacota e assa cor, relevo e sombra
    python exporta.py D/leve <pasta jogo> [nomes]           # esqueleto de 17 ossos do jogo, animações e .glb

As juntas do quadril, do peito e do tornozelo são postas em `exporta.py` nas alturas que `js/inimigo.js` e `js/passo.js` esperam; mudar ali desloca a arma e os pés.

`ferramentas/casa/` gera o mapa da casa. `planta.py` tem as paredes, portas e janelas e `moveis.py` os móveis; `roda.sh` assa a luz com `monta.py` e `assa.py`, `exporta.py` limpa o ruído (OIDN) e grava `modelos/casa/`, e `nav.py` confere se há caminho até cada refém. Mudou um móvel ou uma parede: refaça os três. `gente.py`, `gente2.py` e `gente3.py` geram os reféns.

`ferramentas/vila/` faz o mesmo para a vila, com `planta.py`, `moveis.py` e `ronda.py`.
`ferramentas/favela/` faz a favela: `traco.py` lê o traço das vias, os lances e as áreas direto do SVG da planta em PDF (`pdftocairo -svg` da página 1, em `../ref/p5.svg`), dá altura a tudo e confere se há passagem; `planta.py` e `recheio.py` levantam as casas, fachadas, objetos, rotas e bases; `texturas.py` e `atlas2.py` desenham placas e murais; `desgaste.py` faz o tijolo velho, o cimento de beco e as camadas de sujeira; `horizonte.py` gera o Cristo e os morros. Ordem: `planta.py`, `roda.sh 80 48 64` (luz, no Blender) e `exporta.py`, que também calcula o que dá para ver de cada trecho de 2,5 m.

`ferramentas/armazem/` faz o Armazém 07: `planta.py` tem o traçado inteiro (contêineres, portas, rotas), `texturas.py` as chapas, pisos e letreiros, `ceu.py` o céu com o porto, e `roda.sh` a luz. Depois, `exporta.py`. Os scripts usam `FER` com o caminho desta pasta, `glb.py` da pasta `ferramentas/casa` e as texturas da Poly Haven em `ph/`.

Dano: segue o Bodycam 0.9.4 (números de callouts.io/bodycam/weapons, lidos dos arquivos do jogo). Vida 100, sem colete; cabeça e pescoço x10, peito x4, barriga x2,5, braços e pernas x1 (`ZONAS` em `js/inimigo.js`). O dano base de cada arma está em `js/arma.js`. A chance de acerto dos inimigos, em `disparar`, é ajuste nosso.

Munição: a arma não mostra quantas balas restam. Vazia, ela para (`trava: true` em `ARMAS`: o ferrolho fica aberto e o gatilho morto; sem isso, um clique seco) e só recarrega quando a pessoa manda. Um toque guarda o carregador usado; dois toques, ou arma vazia, é a recarga rápida, que larga o carregador no chão e faz barulho. A bala da câmara continua nela. A reserva só acaba nas rodadas e no resgate.

Granadas: toque troca o tipo, segurar tira o pino, soltar arremessa (G no computador). O arco é calculado para ela cair onde a pessoa olha, até 23 m (`impulso`); além disso, vai no braço. Quem está segurando não corre, não recarrega e não atira. `enxerga` (em `js/mundo.js`) é a visão de parede mais fumaça e vale para bots e auxílio de mira. A explosão e a flash passam por `exposto`, que mede quanto do corpo está à vista. Fogo amigo só existe nas granadas.

Tensão: correr não cansa. Tiro por perto treme pouco e passa em 3 s (`tenso`, em `js/main.js`); respiração forte só de quem está ferido.

Bots: cada um guarda o que sabe do alvo em `sabe` (`{ p, fonte, t }`). Só a própria visão dá o lugar certo; tiro, corrida, carregador caindo, dor e aviso de colega dão uma área, maior com a distância e com parede no meio. A dificuldade muda reação, pontaria, pausa, aviso e memória, nunca o dano.
