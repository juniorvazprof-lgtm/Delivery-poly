// Gera uma descrição visual curta de um produto a partir de 1 a 3 fotos.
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

  let fotos, nome;
  try {
    ({ fotos, nome } = JSON.parse(event.body || "{}"));
  } catch {
    return json(400, { erro: "Corpo inválido" });
  }
  fotos = (Array.isArray(fotos) ? fotos : []).filter(
    (f) => typeof f === "string" && f.startsWith("data:image/")
  ).slice(0, 3);
  if (!fotos.length) return json(400, { erro: "Envie de 1 a 3 fotos" });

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
        temperature: 0.2,
        max_tokens: 150,
        messages: [
          {
            role: "system",
            content:
              "Descreva o produto das fotos em português, em UMA frase curta (máx. 30 palavras), " +
              "focando no que ajuda a reconhecê-lo visualmente: cores principais, formato e tamanho da embalagem, " +
              "marca e textos legíveis. Responda só a descrição, sem aspas.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Produto: ${String(nome || "").slice(0, 80)}` },
              ...fotos.map((url) => ({ type: "image_url", image_url: { url, detail: "low" } })),
            ],
          },
        ],
      }),
    });
    const txt = await r.text();
    if (!r.ok) return json(502, { erro: `API respondeu ${r.status}` });
    const descricao = (JSON.parse(txt).choices?.[0]?.message?.content || "")
      .trim().replace(/^["']|["']$/g, "").slice(0, 300);
    if (!descricao) return json(502, { erro: "A IA não retornou descrição" });
    return json(200, { descricao });
  } catch (e) {
    if (e.name === "AbortError") return json(504, { erro: "A IA demorou para responder" });
    return json(500, { erro: "Falha ao consultar a IA" });
  } finally {
    clearTimeout(timer);
  }
};
