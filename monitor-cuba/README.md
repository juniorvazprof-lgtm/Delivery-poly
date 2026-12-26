# Monitor Cuba (MVP de design)

Protótipo navegável, desktop e celular. **Todos os dados são fictícios**; nada é coletado da internet.

- Abrir direto: `monitor-cuba.html` (arquivo único, sem servidor).
- Desenvolver: `python3 -m http.server` nesta pasta e abrir `index.html`.
- Depois de editar, gerar o arquivo único: `python3 empacotar.py`.

O conteúdo fica em `data/*.json`, separado da interface (`index.html`, `estilo.css`, `app.js`).
O botão **Simulação** dispara, um a um, os alertas de exemplo.
A explicação guiada do mapa ("Entenda agora") é editada em `data/historia.json`.

Costa: Natural Earth (domínio público). Mapa: Leaflet (BSD-2). Fonte: Noto Sans (OFL).
As fotos e os anúncios foram recortados do mockup de referência e são provisórios.

O "Resumo com IA" é texto de exemplo em `data/resumo.json`; nenhuma IA está ligada.

Aba **Jogos**: cobrinha .io em `jogos.js`, sem servidor (sozinho ou 2 jogadores no mesmo aparelho). O placar é simulado, em `data/placar.json`.
