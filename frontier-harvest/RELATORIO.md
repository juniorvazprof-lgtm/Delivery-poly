# Relatório de testes

Ambiente: contêiner Linux, 4 núcleos, **sem GPU** (SwiftShader), Chromium 159 sem janela. Nenhum teste foi feito em celular real.

## Decisões

- Câmera em perspectiva longa (32°), inclinada 48°, sem girar. Abre no meca e na invasão e se desloca para a ameaça.
- A pé, cada toque trabalha um quadrado com a ferramenta escolhida. Só o regador continua ao segurar. O Ferrugem ainda trabalha fileiras.
- A colheita é vendida pelo foguete de carga. O celeiro guarda para o foguete da madrugada, que paga 20% a mais.
- O gerador gasta combustível durante o dia. Sem ele, as plantas param e a brecha abre maior. Um cristal dá 25% de energia; com o campo ferido dá 8% e o resto recupera o gerador e fecha a brecha (2 ou 3 cristais). Sem moedas nem cristais à noite, o pedido de socorro é grátis.
- A comporta só abre com exotraje e perfuratriz comprados. A pé há 45 s de ar (80 s com o tanque extra).
- Materiais: metal (Bolt, jazidas, encomenda) e quitina (insetos). O meca tem 7 linhas e 20 melhorias, de Mk 1 a Mk 5, com peças visíveis.
- Menu único com cinco abas, grade e detalhe, no lugar de oficina, celeiro e encomendas separados.
- Armas a pé: escopeta pump e laser. As marcações de onde caem os ataques dos insetos foram retiradas; o rumo da brecha continua indicado.
- Plantas pedem água ao plantar e na metade do ciclo.
- O gigante tem armadura (30% do dano). Depois da investida, o núcleo fica exposto por 4 s (220%).
- Se o Ferrugem quebrar, o fazendeiro desce e pode consertá-lo no campo.
- O círculo interno de `mapa.png` foi ignorado, porque o texto proíbe essa linha.
- Os atlas de textura serviram só como referência. Os modelos usam cor e oclusão gravadas nos vértices.

## Testes que passaram

- Regras (33): diagonal, parada, cerca e portão, destino inválido, Bolt preso, ciclo de cultivo, meca, calor, 4 primeiros dias em 3 sementes, derrota e repetição, expansão, 120 insetos.
- Nas campanhas, nenhum inseto entrou fora da brecha e houve um só gigante, no dia 4.
- Chromium: 780×360, 915×412 e 1280×720; dois polegares mais impulso; pausa; derrota e repetição; três dias; melhoria; expansão; recarga com progresso mantido. Sem erros no console.
- No teste de navegador dos três dias, as invasões são encurtadas por comando. As batalhas completas são jogadas por bots em `npm test`.

## Medições (sem GPU, 780×360, modo Equilibrado)

- Cultivo com 64 plantas, 12 s: mediana 33,3 ms, p95 33,5 ms, resolução 0,6, 43 chamadas de desenho, 108 mil triângulos, memória de 28 MB.
- Invasão com 80 a 100 insetos, 15 s: mediana 49,9 ms, p95 50,1 ms, (segunda versão: mediana 50 ms, p95 66,7 ms, 64 chamadas, 230 mil triângulos, memória de 29 para 38 MB), resolução reduzida a 0,6 pelo ajuste automático, 53 chamadas de desenho, 172 mil triângulos, memória de 28 para 32 MB.
- Processador no pico: cerca de 1 ms por quadro, mais 0,2 ms por passo da simulação.

Esses tempos refletem desenho por software e **não indicam o FPS de um celular**.

## Pendente

- Galaxy A55: 60 FPS e mínimo de 30 FPS. Em Opções, "Mostrar desempenho" exibe os números e "Copiar medições" copia mediana e p95.
- Sessão longa (memória e aquecimento), Safari e Firefox, recorte de tela real, vibração, pinça para zoom e som ouvido por uma pessoa.
- Balanceamento com jogadores. Os bots miram melhor que uma pessoa no toque.
- Níveis de detalhe por distância e descarte por setor: não implementados. O modo Leve só reduz vegetação, sombras e resolução.

## Economia, tarefas e dificuldade (terceira versão)

- Tudo é pago em créditos. A semente custa de 42% a 44% do preço de venda; o cultivo lento paga mais por quadrado. Há um cultivo em alta por dia (+30%) e uma cota diária; o excedente vale 60% e ainda cobre a semente.
- Cada recurso tem sua fonte: cristal nas jazidas, sucata nos satélites e naves, quitina nos insetos. As melhorias custam cerca de 2,4 vezes mais a cada nível.
- A campanha fecha na noite 10, com gigantes nas noites 4, 7 e 10.
- Revisão com um jogador automático de mira imprecisa, que paga tudo do próprio bolso, 18 partidas de 10 dias por dificuldade: Tranquilo 18 vitórias, Normal 18, Difícil 15. Receita média no Normal: cerca de 250 no dia 1, 680 no dia 2 e de 900 a 2.100 do dia 3 em diante.
- Defeitos achados na revisão e corrigidos: o meca podia ser mandado para fora da redoma durante o ataque, e vários insetos na mesma planta se empurravam sem nunca comê-la, o que deixava o ataque sem fim.

## Sementes, níveis, guia e ciclo de dia e noite (quarta versão)

- Crescimento: trigo 95 s, repolho 180 s e tomate 300 s, contra 30, 60 e 100. O dia normal dura cerca de 256 s e o sono vale 80 s. As seções anteriores descrevem números antigos.
- Semente é estoque. Cada colheita devolve de 1 a 4: média de 2,1 no trigo, 1,75 no repolho e 1,5 no tomate. Referências: o trigo do Minecraft devolve de 1 a 4 (média 2,7) e o Seed Maker de Stardew Valley, de 1 a 3 (média 2).
- Três áreas de nível, até 10. O Cultivo libera o repolho no nível 2 e o tomate no 4. Salvos antigos recebem sementes e os níveis do que já fizeram.
- Avisos de texto só para perigo (ar, gerador). O resto virou ícone que sobe do lugar, e as explicações foram para a aba Guia.
- Luz: `View.light` interpola a tabela `SKY` pela hora de `Sim.hour`. Postes pintados na máscara do chão, dois focos móveis. Invasão com 100 insetos: 59 chamadas de desenho, mediana de 33 ms sem placa de vídeo.
- Dificuldade Difícil subiu (1,38 vez os insetos, 1,35 vez o dano), para compensar os níveis de combate. Bot impreciso: Normal 6 de 6; Tranquilo e Difícil 3 de 3 com os valores finais. Do dia 6 em diante sobram créditos.
- Defeitos corrigidos: tela em branco por um quadro quando a resolução se ajustava sozinha, e rota a pé que parava no Ferrugem estacionado.

## Fazenda que cresce, contratos e mercado (quinta versão)

- **Campos:** começa com um (16 quadrados) e vai até seis. O nível de Cultivo libera (2, 3, 4, 6 e 8) e o preço sobe: 140, 320, 600, 1.100 e 1.700. O quinto aumenta a redoma. Cada campo soma 8 à cota diária do mercado.
- **Contratos:** 16 fixos, de 15 a 1.000 insetos, por espécie, arma ou noites sem perdas, mais dois por noite feitos sob medida para o ataque. Até três ao mesmo tempo, e cada inseto conta para todos.
- **Objetivos:** todas as tarefas contam juntas. "Colete 60 sementes" passou a usar o total coletado; antes, plantar fazia o número voltar.
- **Habilidades:** 15 em três ramos, 28 graus. Um ponto por nível, 27 no máximo. Nada melhora sozinho.
- **Cotação:** nove produtos, de 55% a 170% do preço normal, com tendência a voltar. Um lançamento por dia. O celeiro guarda 260 itens de um dia para o outro.
- **Culturas novas:** milho, abóbora, lumina (chance de cristal) e vorácea (morde insetos).
- **Galinhas:** três dias para crescer, dois ovos por dia, até oito. **Robô:** 2.800 créditos, Cultivo 7 e quatro campos.
- **Sono:** depois do ataque há 130 s até amanhecer. Quem não dorme anda a 60% no dia seguinte (45% na segunda noite seguida). Redoma aberta ao amanhecer se fecha gastando energia.
- **Equilíbrio com mira imprecisa, 10 dias:** 4 de 4 campanhas no Normal e 4 de 4 no Difícil, com o valor final. No Normal a renda sobe de cerca de 200 no dia 1 para 2.800 no dia 10.
- **Toque:** o toque que abre um painel não aciona mais o botão que aparece embaixo do dedo.
- **Salvos anteriores** abrem com os campos que tinham, os pontos dos níveis já ganhos e a carga do foguete no celeiro.

## Dias de cultivo, animais, água, veículo e ninho (sexta versão)

- **Plantas em dias:** trigo 2, repolho e milho 3, tomate 4, abóbora e lumina 5, vorácea 6. Só avança ao amanhecer, e só a planta regada com o gerador ligado. Uma rega por dia. Adubo adianta um dia; a habilidade Crescer dá 8% de chance por grau. Preços e experiência subiram para compensar. A campanha começa com oito trigos prontos, senão o primeiro dia não teria venda. As seções anteriores descrevem tempos antigos.
- **Redoma aberta:** sem exotraje e fora do Ferrugem, 5 de vida por segundo (100 no total). Ao desmaiar, o Bolt leva a pessoa a um lugar seguro e ela perde 10% dos créditos, no máximo 150. De dentro do Ferrugem dá para abrir a cápsula e alimentar o gerador, então quem não tem o traje não fica preso.
- **Vacas:** 6 de água e 2 de ração por dia no cocho (trigo colhido também serve). Cada dia cuidado soma um de leite por vaca, até 3; cada dia esquecido tira um.
- **Água:** tanque de 240, começa com 160. Carga de 80 por 28 créditos.
- **Aves:** uma porção por ave por dia. Gasta o milho da loja primeiro e depois as sementes comuns, da mais barata para a mais cara. Sem comida, não cresce nem bota.
- **Entrega noturna:** 60% mais cara. Sem créditos e com a redoma aberta, os cristais saem fiado e o valor é descontado da próxima venda (antes eram grátis).
- **Veículo:** 850 créditos, exige traje e perfuratriz. 13,5 m/s lá fora e 240 s de ar, que também servem ao traje a até 10 m. Abre 50 m de dunas ao redor, com seis jazidas de três cristais, uma nave e um cargueiro por dia.
- **Ninho:** dois contratos (1 e 3 ninhos). Acorda a 30 m, solta 32 insetos ou mais por dia e dorme quando a pessoa se afasta ou anoitece. Com bot: cerca de 50 s a pé e de 50 a 85 s no Ferrugem com poucas melhorias.
- **Equilíbrio com mira imprecisa, 10 dias:** 4 de 4 no Normal e 4 de 4 no Difícil. A renda do dia 10 fica entre 1.500 e 2.000, contra 2.800 antes.
- **Defeito corrigido:** fora da redoma, o raio do laser parava na saída da arma.
