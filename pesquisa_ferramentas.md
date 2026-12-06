# Pesquisa — Ferramentas e repositórios para modelar o motor com o Claude

Pesquisa feita em 06/12/2026. Não consegui ler os números de estrelas e a atividade de cada repositório pela API do GitHub nesta sessão (acesso só ao repo do projeto). As informações abaixo vêm dos READMEs e das páginas públicas.

## 1. Como as pessoas estão usando o Claude para modelar

Há dois caminhos principais, e os dois usam o mesmo ciclo:
**o Claude escreve um script → executa → renderiza uma imagem → olha a imagem → corrige.**
Quem relata bons resultados usa esse ciclo visual. Quem só pede "faça um X" sem render relata resultados fracos (ex.: thread do r/LocalLLaMA [9]).

| Caminho | Para quê | Como funciona |
|---|---|---|
| **Blender + Python (bpy)** | Modelo visual: render, vista explodida, animação, materiais | Script `.py` rodado com `blender -b -P script.py`, ou um servidor MCP ligado ao Blender aberto |
| **CAD por código (build123d / CadQuery)** | Peças com medida exata (STEP/STL), sólidos B-rep, furos, chanfros | Script Python com todas as cotas em constantes nomeadas, exporta STEP/STL e uma imagem para conferência |

Boas práticas que aparecem nas fontes [2], [3], [5]:
- **Toda cota numa constante nomeada** no topo do script (diâmetro, curso, entre-centros…). Facilita corrigir e manter a escala.
- **Uma peça por função** (`fazer_pistao()`, `fazer_virabrequim()`…) e uma montagem no final.
- **Render após cada etapa**, em vistas fixas (frente, lado, topo, isométrica), comparando com as fotos de referência.
- O changelog do build123d-mcp [3] chama isso de "*dominant-form correction loop*": tratar o primeiro render como diagnóstico, dar nome à maior diferença de forma e corrigir primeiro o que domina a silhueta.
- Medir o resultado (bounding box, volume) contra a tabela de especificações, em vez de confiar só no olho.

## 2. Repositórios úteis

### Blender
| Repositório | O que é | Uso aqui |
|---|---|---|
| [ahujasid/blender-mcp](https://github.com/ahujasid/blender-mcp) / [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | O MCP de Blender mais conhecido: o Claude controla um Blender aberto (`claude mcp add blender uvx mcp-for-blender`) | Bom no seu PC com Blender aberto. Precisa da interface gráfica |
| [blender.org/lab/mcp-server](https://www.blender.org/lab/mcp-server/) | MCP experimental do próprio Blender Lab | Alternativa "oficial" a acompanhar |
| [HoldMyBeer-gg/blenderwright](https://github.com/HoldMyBeer-gg/blenderwright) | MCP com ~280 ferramentas e testes. Exige Blender 5.2+ | Poderoso, mas exige versão nova |
| [sandraschi/blender-mcp](https://github.com/sandraschi/blender-mcp) | Automação **headless** (sem tela) | Serve para servidor/nuvem |
| [kevinbadi/blender-skills](https://github.com/kevinbadi/blender-skills) | Skills do Claude Code para produto 3D e animação de câmera | Ideias para render e turntable do motor |
| [hyper3dp/hyperrealistic3d](https://github.com/hyper3dp/hyperrealistic3d) | Skill do Claude para modelos realistas via Blender MCP | Referência de materiais e iluminação |

### CAD por código
| Repositório | O que é | Uso aqui |
|---|---|---|
| [gumyr/build123d](https://github.com/gumyr/build123d) | CAD paramétrico em Python (OCCT), sucessor moderno do CadQuery | Peças com cota exata: pistão, biela, virabrequim, bloco |
| [build123d/bd_warehouse](https://github.com/gumyr/bd_warehouse) | Biblioteca de peças prontas: **engrenagens, polias, rolamentos, parafusos, roscas** | Engrenagens/polias da correia, parafusos do cabeçote, rolamentos |
| [pzfreo/build123d-mcp](https://github.com/pzfreo/build123d-mcp) | MCP + skill `b123d-modeling` com o ciclo de correção por render | O melhor guia de **fluxo de trabalho** encontrado |
| [Casys-AI/mcp-build123d](https://github.com/Casys-AI/mcp-build123d) | MCP build123d que devolve massa/volume exatos e exporta STEP/STL/GLB | Conferir massa estimada (~80–90 kg) |
| [CadQuery/cadquery](https://github.com/CadQuery/cadquery) | O framework clássico de CAD em Python | Alternativa ao build123d |
| [daobataotie/CAD-MCP](https://github.com/daobataotie/CAD-MCP) | MCP para AutoCAD/ZWCAD (desenho 2D) | Pouco útil para este projeto |
| [ishandutta2007/Awesome-Parametric-3D-CAD](https://github.com/ishandutta2007/Awesome-Parametric-3D-CAD) | Lista curada de CAD por código | Para explorar mais |

## 3. O que já existe neste ambiente

- **Blender 4.0.2 instalado** (`/usr/bin/blender`). Dá para rodar scripts headless e renderizar PNG aqui mesmo, sem MCP: `blender -b -P motor.py`.
- O Python do sistema não tem `bpy` (normal). O script roda **dentro** do Blender.
- build123d não está instalado. Pode ser instalado com `pip install build123d` (repositório PyPI liberado).

## 4. Recomendação para o motor do Onix

1. **Script Blender/bpy** (`motor_onix.py`) como ferramenta principal. O objetivo é visual (forma, proporção, periféricos das fotos, vista explodida), e o Blender já está aqui. Dá para ver o resultado por render sem instalar nada.
2. **Cotas da `pesquisa_motor.md` como constantes** no topo do script (74 × 77,49 mm, 3 cilindros a ~83 mm etc.), em escala 1 unidade = 1 m.
3. **Ciclo de render**: a cada grupo de peças, gerar PNGs em 4 vistas, comparar com `referencias/*.jpg` e corrigir.
4. **Opcional**: usar build123d + bd_warehouse só para peças mecânicas difíceis (engrenagens dentadas, polias) e importar no Blender como STL.
5. **No seu PC**: se quiser editar interativamente, instale o blender-mcp e use o mesmo script como ponto de partida.

## 5. Fontes

1. Busca GitHub/Blender MCP: https://github.com/ahujasid/mcp-for-blender
2. Reddit r/ClaudeAI — "I built a CAD app on top of Claude Code" (build123d, cotas nomeadas, verificação): https://www.reddit.com/r/ClaudeAI/comments/1x1wmf4/i_built_a_cad_app_on_top_of_claude_code_it_writes/
3. build123d-mcp CHANGELOG (ciclo de correção pela forma dominante): https://github.com/pzfreo/build123d-mcp/blob/main/CHANGELOG.md
4. CyberChitta — Tools for Vibe CADing (lista de ferramentas): https://www.cyberchitta.cc/articles/cad-llm-tools.html
5. Inteliscience — Claude Code CAD: scripts, MCP servers, skills and limits: https://inteliscience.net/claude-code-cad/
6. Forgent3D — Qual código CAD a IA deve escrever (build123d vs CadQuery vs OpenSCAD): https://www.forgent3d.com/en/blog/ai-cad-languages
7. Datarootlabs — AI in CAD Software 2026: https://datarootlabs.com/blog/ai-in-cad-software-2026
8. YouTube — OpenSCAD MCP Server: deixar o Claude renderizar e checar o modelo: https://www.youtube.com/watch?v=ZQSWE0r3z64
9. Reddit r/LocalLLaMA — Blender MCP, alguém consegue bons resultados?: https://www.reddit.com/r/LocalLLaMA/comments/1k2ilye/blender_mcp_can_anyone_actually_get_good_results/
