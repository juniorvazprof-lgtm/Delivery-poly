# Prompt para o agente – Lumi v3.1 (saudar cada pessoa nova)

Copie tudo abaixo da linha e cole no agente de IA aberto no repositório `Delivery-poly`.

---

Problema: a Lumi saúda só a primeira pessoa; quem chega depois não é saudado. Causa: a "visita" só terminava após 15 s sem nenhum rosto e havia 45 s de espera entre saudações.

A correção já está pronta e testada no branch `ccr-c4b3d58a-mxl7dm`. Traga para o branch que o Cloudflare publica os arquivos `avatar-mvp/app/public/index.html` e `avatar-mvp/app/public/falas.js` desse branch (sem mexer nos outros) e publique.

O que mudou (para conferir):
- Cada rosto vira uma "trilha" seguida pela posição entre quadros (sem identificar a pessoa). Trilha nova parada 1,5 s = pessoa nova → saudação. Rosto que some menos de 2,5 s (virou a cabeça) continua sendo a mesma trilha.
- Anti-chatice: no mínimo 8 s entre saudações; se saudou há menos de 90 s usa frases curtas (`curtaUma`/`curtaGrupo`); se já havia gente na frente usa `chegouMais`; quem esperou mais de 20 s enquanto ela conversava não é saudado atrasado; frases sorteadas sem repetir até esgotar a lista; `{saudacao}` vira bom dia/boa tarde/boa noite.
- Na mini-tela, rosto ainda não saudado aparece em amarelo como "pessoa nova".
- Tempos ajustáveis em `AJUSTES` no `falas.js`.

Teste no notebook: uma pessoa chega (saudação completa), sai, outra chega (saudação curta), uma terceira se junta (frase "chegou mais gente"). Liste o que testou.
