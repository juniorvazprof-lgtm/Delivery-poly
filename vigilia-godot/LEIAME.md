# Vigília nas Catacumbas — versão Godot

RPG de ação visto de cima, feito na **Godot 4.3**. As regras são as mesmas da versão web (pasta `../catacumbas`).

## Abrir

1. Baixe a Godot 4.3 (ou mais nova da série 4) em godotengine.org. A versão comum, não a .NET.
2. Na tela de projetos, escolha **Importar** e aponte para o arquivo `project.godot`.
3. Aperte **F5** para jogar.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Vida, dano, velocidade e golpes dos inimigos, poderes, elites, chefe | `jogo/regras.gd` (`TIPOS`, `PODERES`, `ELITES`) |
| Itens, raridades, melhorias de nível | `jogo/itens.gd` |
| Formato e tamanho das catacumbas | `jogo/mapa.gd` |
| Vale aberto: tamanho, lugares, estradas, riacho | `jogo/vale.gd` |
| Vale aberto: grupos de inimigos e patrulhas | `jogo/regras.gd` (`BANDOS`, `_povoa_vale`) |
| Mosteiro: custos, obras, melhorias, bênçãos, santinhos, quem está preso e o mapa do pátio | `jogo/mosteiro.gd` |
| Mosteiro: aparência das casas | `jogo/cena_mosteiro.gd` |
| Vale aberto: aparência | `jogo/cena_vale.gd`; a luz do dia fica em `_ve_clima`, em `jogo/cena.gd` |
| Aparência dos personagens | `jogo/modelos.gd` |
| Animações | `jogo/boneco.gd` |
| Luz, câmera, cores das paredes, efeitos | `jogo/cena.gd` |
| Botões, barras e mapa na tela | `jogo/painel.gd` |
| Menu, bolsa, pausa, textos de ajuda | `jogo/telas.gd` |
| Treino | `jogo/treino.gd` |
| Controles e o que acontece em cada evento | `jogo/principal.gd` |
| Sons | troque os `.wav` em `sons/`, mantendo o nome |

As regras (`regras.gd`) não sabem nada de desenho: avisam o que aconteceu por um sinal, e o resto reage.
O cenário e os personagens são montados por código, por isso a cena `principal.tscn` parece vazia no editor.

## Exportar

**Projeto > Exportar**. O perfil **Web** já vem pronto (baixe os modelos de exportação quando a Godot pedir). Para Windows, Linux ou Android, use **Adicionar**.

Para a página com o motor compactado: `node ferramentas/pagina.mjs <executável da Godot> <pasta de saída>`.

## Testes

- `godot --headless --fixed-fps 60 --path . -s testes/teste.gd` — joga o treino por toque, as telas, o progresso salvo e dois andares com o robô.
- `godot --headless --path . -s testes/vale.gd -- 1` — o robô termina dez vales sorteados.
- `godot --headless --path . -s testes/mosteiro.gd -- 1` — o robô vive três campanhas do mosteiro: sai, colhe, liberta, volta e constrói.
- `godot --headless --path . -s testes/compara.gd -- saida.json` e `node testes/compara.mjs saida.json` — comparam as regras com a versão web.
- `node testes/navegador.mjs <página> <fotos> pc|deitado|pe` — abre a versão web exportada num navegador.
- `godot --path . --resolution 1280x720 -s testes/fotos.gd -- <pasta> pc|toque` — tira fotos das telas. `testes/fotos_vale.gd` faz o mesmo no mosteiro e no vale.
