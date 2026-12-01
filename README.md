# Autoatendimento com reconhecimento por imagem (protótipo)

Caixa de autoatendimento para tablet (paisagem, tela cheia). O cliente mostra o produto
à câmera traseira e a IA identifica qual é, comparando com o catálogo salvo no próprio tablet.

## Estrutura
```
public/index.html            app completo (HTML+CSS+JS puro)
public/manifest.webmanifest  PWA (tela cheia, paisagem)
public/sw.js, icon.svg       service worker mínimo e ícone
netlify/functions/reconhecer.js  foto + catálogo -> {"id","confianca","quantidade"}
netlify/functions/descrever.js   1–3 fotos -> descrição visual curta
netlify.toml
```
A chave `DEEPSEEK_API_KEY` só existe no Netlify; o navegador nunca a vê.

## Deploy pelo GitHub
1. Suba esta pasta para um repositório no GitHub.
2. No Netlify: **Add new site → Import an existing project → GitHub** e escolha o repositório.
   As configurações vêm do `netlify.toml` (publish `public`, functions `netlify/functions`); deixe o build command vazio.
3. **Site configuration → Environment variables → Add a variable**:
   `DEEPSEEK_API_KEY` = sua chave. Marque o escopo *Functions*.
4. **Deploys → Trigger deploy** (necessário depois de criar a variável).

## Deploy arrastando a pasta
O "arrastar e soltar" em app.netlify.com/drop **não publica Functions**. Use a CLI:
```
npm i -g netlify-cli
netlify login
netlify deploy --prod        # na pasta do projeto
```
e crie a variável `DEEPSEEK_API_KEY` no painel (ou `netlify env:set DEEPSEEK_API_KEY sua_chave`) e publique de novo.

## No tablet
1. Abra o endereço `https://...netlify.app` no Chrome (HTTPS é obrigatório para a câmera) e permita a câmera.
2. Menu ⋮ → **Instalar app / Adicionar à tela inicial**. Abrindo pelo ícone, fica em tela cheia.
3. Recomendado: ativar *Fixar tela* (Android) para o cliente não sair do app.

## Uso
- **Cliente:** toque para começar → mostre o produto parado por ~1 s (ou toque *Escanear*).
  Confiança ≥ 0,8 adiciona direto; 0,5–0,8 pergunta "É isto?"; abaixo disso abre a grade manual.
  O mesmo produto é ignorado por 3 s após entrar no carrinho. 60 s sem toque reinicia.
- **Pagamento:** Pix simulado (QR Code; o botão quase invisível no canto inferior direito "simular pago")
  ou Cartão simulado. Depois aparece a senha e volta ao início em 10 s.
- **Admin:** segure o logo "Mercadinho" por 5 s → PIN `1234`.
  Cadastrar/editar/excluir produtos com fotos da câmera, gerar e revisar a descrição,
  pedidos do dia, testar reconhecimento (JSON bruto), exportar/importar e restaurar exemplos.

Os 6 exemplos vêm com miniaturas ilustrativas; para reconhecer melhor, edite cada um e tire fotos reais
(a descrição é regerada e você revisa antes de salvar).

## Observações
- O catálogo e os pedidos ficam no `localStorage` do tablet; exporte o JSON para backup.
- Modelo configurado: `deepseek-flash` em `https://api.deepseek.com`. Se a sua conta usar outro nome
  de modelo com visão, altere a constante `MODEL` nas duas functions.
- Timeouts: 9 s na function, 15 s no navegador, com mensagem amigável em caso de erro.
- Para testar localmente: `netlify dev` (usa a variável do painel ou um arquivo `.env`).
