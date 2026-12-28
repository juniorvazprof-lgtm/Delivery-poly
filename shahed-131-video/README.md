# Shahed 131: modelos 3D e amostra de vídeo (5 s)

- `shahed131_amostra_5s.mp4`: amostra, 1920x1080, 24 qps, com som sintetizado
- `shahed131_amostra_5s_narrada.mp4`: mesma amostra com narração
- `reel_teste_20s.mp4`: teste vertical 1080x1920, 30 qps (`src/reel.*`)
- `narracao/`: roteiro completo em três vozes sintéticas (Supertonic 3, licença OpenRAIL-M); texto em `src/narracao.txt`
- `modelos/`: externo e esquemático (interior ilustrativo), em `.glb` e `.blend`; mapa de alcance em `.blend`
- `previews/`: imagens dos modelos
- `src/`: código que gera tudo (Python com `bpy` 5.3, Node com Playwright, ffmpeg)

## Fontes
- Dimensões, motor, ogiva, navegação, alcance de 900 km: https://en.wikipedia.org/wiki/Shahed_131
- Faixa de 700 a 900 km: https://osmp.ngo/collection/shahed-131-136-uavs-a-visual-guide/
- Forma externa: https://commons.wikimedia.org/wiki/File:Shahed-131-draw.svg (CC BY 4.0)
- Alegação sobre Cuba: https://www.foxnews.com/live-news/trump-announces-us-precision-strike-against-military-facility-naval-shipyard-in-cuba
- Contraponto: https://www.cnn.com/2026/12/28/americas/cubas-drone-missile-programs-what-we-know-intl
- Mapa: world-atlas e us-atlas (Natural Earth, US Census). Distâncias em linha reta a partir de Havana.
