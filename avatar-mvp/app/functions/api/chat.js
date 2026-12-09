// Cloudflare Pages Function: POST /api/chat
// Recebe { messages: [{role, content}] } e devolve a resposta do DeepSeek em streaming (SSE).
// A chave fica no secret DEEPSEEK_API_KEY (painel da Cloudflare) e nunca chega ao navegador.

import { PERSONA } from "../_lib/persona.js"; // personalidade + base da sala (edite _lib/kb.js)

const MAX_TURNS = 10;      // últimas mensagens enviadas ao modelo
const MAX_CHARS = 600;     // por mensagem do visitante
const MAX_TOKENS = 300;    // resposta curta + linha de sugestões

export async function onRequestPost({ request, env }) {
  if (!env.DEEPSEEK_API_KEY) return json({ error: "DEEPSEEK_API_KEY não configurada" }, 500);

  let body;
  try { body = await request.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  const msgs = Array.isArray(body?.messages) ? body.messages : [];
  const clean = msgs
    .filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_TURNS)
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  if (!clean.length || clean[clean.length - 1].role !== "user") return json({ error: "Envie ao menos uma pergunta" }, 400);

  const upstream = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
    body: JSON.stringify({
      model: env.DEEPSEEK_MODEL || "deepseek-flash",
      messages: [{ role: "system", content: env.PERSONA || PERSONA }, ...clean],
      max_tokens: MAX_TOKENS,
      temperature: 0.7,
      thinking: { type: "disabled" }, // sem raciocínio longo: primeira palavra ~2x mais rápida
      stream: true,
    }),
  });
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return json({ error: "Falha no DeepSeek", status: upstream.status, detail: detail.slice(0, 300) }, 502);
  }
  return new Response(upstream.body, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function onRequestGet() { return json({ error: "Use POST" }, 405); }

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}
