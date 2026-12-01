// Identifica um produto do catálogo em uma foto. A chave fica só no Netlify.
const API = "https://api.deepseek.com/chat/completions";
const MODEL = "deepseek-flash";

const json = (status, body) => ({
  statusCode: status,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { erro: "Use POST" });
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return json(500, { erro: "DEEPSEEK_API_KEY não configurada no Netlify" });

  let imagem, catalogo;
  try {
    ({ imagem, catalogo } = JSON.parse(event.body || "{}"));
  } catch {
    return json(400, { erro: "Corpo inválido" });
  }
  if (typeof imagem !== "string" || !imagem.startsWith("data:image/"))
    return json(400, { erro: "Imagem ausente" });
  if (!Array.isArray(catalogo) || !catalogo.length)
    return json(400, { erro: "Catálogo vazio" });

  const lista = catalogo
    .slice(0, 200)
    .map((p) => `- id: ${p.id} | nome: ${p.nome} | aparência: ${p.descricao || ""}`)
    .join("\n");

  const sistema =
    "Você é o reconhecedor de produtos de um caixa de autoatendimento. " +
    "Compare a foto com o catálogo e responda SOMENTE com JSON válido, sem texto extra, no formato " +
    '{"id": "<id do catálogo ou null>", "confianca": <0 a 1>, "quantidade": <inteiro >= 1>}. ' +
    "Use apenas ids do catálogo. Se não houver produto claro ou ele não estiver no catálogo, use id null e confianca baixa. " +
    "quantidade = número de unidades iguais visíveis.";

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch(API, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        thinking: { type: "disabled" }, // resposta direta, sem raciocínio (mais rápido)
        temperature: 0,
        max_tokens: 100,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: sistema },
          {
            role: "user",
            content: [
              { type: "text", text: `Catálogo:\n${lista}\n\nQual produto está na foto?` },
              { type: "image_url", image_url: { url: imagem, detail: "low" } },
            ],
          },
        ],
      }),
    });
    const txt = await r.text();
    if (!r.ok) return json(502, { erro: `API respondeu ${r.status}`, bruto: txt.slice(0, 500) });

    const conteudo = JSON.parse(txt).choices?.[0]?.message?.content || "";
    const bruto = conteudo;
    let dado;
    try {
      dado = JSON.parse(conteudo.replace(/```json|```/g, "").trim());
    } catch {
      const m = conteudo.match(/\{[\s\S]*\}/);
      dado = m ? JSON.parse(m[0]) : null;
    }
    if (!dado || typeof dado !== "object") return json(200, { id: null, confianca: 0, quantidade: 1, bruto });

    const ids = new Set(catalogo.map((p) => String(p.id)));
    let id = dado.id == null || dado.id === "null" ? null : String(dado.id);
    if (id && !ids.has(id)) id = null;
    let confianca = Number(dado.confianca);
    if (!isFinite(confianca)) confianca = 0;
    confianca = Math.max(0, Math.min(1, confianca));
    let quantidade = parseInt(dado.quantidade, 10);
    if (!(quantidade >= 1)) quantidade = 1;
    quantidade = Math.min(quantidade, 20);
    return json(200, { id, confianca: id ? confianca : 0, quantidade, bruto });
  } catch (e) {
    if (e.name === "AbortError") return json(504, { erro: "A IA demorou para responder" });
    return json(500, { erro: "Falha ao consultar a IA", detalhe: String(e.message || e) });
  } finally {
    clearTimeout(timer);
  }
};
