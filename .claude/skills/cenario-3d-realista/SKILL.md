---
name: cenario-3d-realista
description: Criar ou alterar cenários 3D realistas deste jogo com Blender (bpy) e Three.js mantendo bom desempenho no celular. Use ao adicionar lojas, ruas, móveis, produtos, iluminação ou materiais.
---

# Cenário 3D realista e leve

## Regras que dão realismo
1. Medidas reais em metros (gôndola 1,46 m, balcão 0,90 m, porta 2,2 m, olhos a 1,60 m).
2. Todo canto visível tem chanfro (`caixa(..., bev)`): é o chanfro que pega o brilho.
3. Luz só de fontes que existem na cena (painel LED, geladeira, letreiro). Nada de luz ambiente inventada.
4. Rugosidade variada por textura; nenhum material totalmente liso ou uniforme.
5. Repetição com pequenas variações: giro, falhas na prateleira, alturas.
6. Detalhes do lugar: etiquetas de preço, lixeiras seletivas, fios no poste, cartazes.
7. Marcas e nomes sempre fictícios. Texto coreano revisado.

## Fluxo
1. Modele em `blender/loja.py` (ou no arquivo do lugar), no grupo certo: `room`, `fix`, `ext` (lightmap) ou `prod` (cor de vértice).
2. Material novo: cor média em `CORES` ou `EMIT` no Blender e aparência final em `def` ou `emis` de `jogo/js/mundo.js`, com o mesmo nome.
3. Rascunho: `loja.py 8 1024`. Confira capturas de tela antes da versão final `loja.py 32 2048`.
4. Compacte com `compactar.mjs`.
5. Mudou a disposição? Atualize `OBS` em `jogador.js` (colisão) e os pontos em `roteiro.js`.

## Orçamento
- Até cerca de 130 desenhos e 300 mil triângulos no nível Médio, sem contar o reflexo.
- Nenhuma luz dinâmica. Objetos de mão usam as sondas (`ambiente(obj, 'estacao')`).
- Atlas de no máximo 2048 px; download total abaixo de 15 MB.
- Teste os três níveis e o celular em pé e deitado.

## Armadilhas
- Blender é Z para cima; no jogo `(x, y, z)` vira `(x, z, -y)`.
- O lightmap guarda a raiz quadrada da luz dividida por 6. Mudou `ALC`? Mude `LUZ`.
- `compactar.mjs` põe escala nos nós: não sobrescreva `position` ou `scale` de um nó vindo de `loja.glb`; envolva em um grupo.

- Peça fina ou pequena não cabe no lightmap: use luz por vértice (`fino` em `terraco.py`). Tubo longo precisa de anéis no meio, senão a ponta enterrada escurece tudo.
- Chanfro fino copia a luz da face vizinha mais clara; a maior pode estar escondida e sair preta.
- Lightmap com muitas ilhas: sem mipmap.

## Lugar novo

- Cena própria em um módulo como `jogo/js/terraco.js` (`palco`, `area`, `carregar`, `aplicarNivel`), baixada só quando pedida. Ao trocar de lugar, `esvaziar` libera a memória de vídeo do outro.
- Peso do terraço: `compactar_terraco.mjs` tira faces que nunca são vistas (`OLHO`), simplifica até um erro em metros (`ERRO`), divide em blocos para descartar o que está fora da tela e comprime (meshopt + gzip, abertos em `bruto()`). Fios finos ficam travados, senão somem. Bloco grande demais perde precisão: perto e longe separados.
- Prédio visto de perto: `vizinhos.py`. Parede com foto repetida e cor por prédio (`tom`), janela funda com o atlas `viz` (cor) e `viz_l` (luz). O que fica preso na parede vai no grupo `tri`, gravado à parte, senão suja a luz da parede. A luz dos postes vai no alfa da cor de vértice, para continuar à noite.
- Tecido: `pano.js` calcula poucos pontos na CPU e o shader espalha o movimento pela malha detalhada.
- Medir antes e depois sempre no mesmo ângulo, com o tempo parado: desenhos, triângulos, MB e foto.
- Interações: um módulo como `jogo/js/vida.js`, com `criarPontos()`. Ao sair, `arrumar` tem de desfazer tudo, em qualquer momento.
- Objeto que se mexe: `din(nome, matriz, some=True)` em `terraco.py`. Fica fora da gravação de luz (senão a sombra permanece quando ele sai) e recebe a luz da sonda.
- Acender, apagar e anoitecer: duas gravações, com e sem lâmpadas (`te_lm_*` e `te_lc_*`, cores `Col` e `Ceu`), somadas no shader por `hora(noite, lampada)`.
- Ao ar livre: céu fotográfico, cidade com luz por vértice e névoa que usa a cor do céu no horizonte.

## Personagens

- Asse a oclusão da pele por vértice, com raios curtos: o AO do Cycles vaza da boca e das órbitas e mancha o rosto.
- O cotovelo segue o vetor de polo do IK. Para mão perto da boca, aponte o polo para baixo, senão o braço sobe por trás da cabeça.
- Devolva cópias de vetores guardados em cache (`localToWorld` altera o próprio vetor).
- Reflexo no vidro: câmera espelhada só com a camada 1, misturada no shader do vidro. Suba a força até o rosto ser lido à noite.
- Fotografe de perto cada pose dentro do jogo; no render do Blender o erro pode não aparecer.

## Campo aberto e voo (`drone/`)

- Teste com piloto automático: `window.__drone.auto` devolve os manches e `__drone.passo(dt)` avança sem esperar o tempo real. Jogue cada missão até o fim depois de mexer na física.
- No gltf-transform use `dedup` só em `Accessor`: juntar materiais iguais apaga os nomes que `vestir` procura.
- Objeto rápido (carga, projétil) precisa de passos menores que 10 cm no teste de colisão, senão entra no alvo.
- Teste de toque: espere um quadro real depois de cada gesto, porque o navegador atrasa o `pointermove`.
