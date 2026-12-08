// Cloudflare Pages Function: POST /api/tts  { text } -> audio/mpeg
// Usa o primeiro provedor configurado (secrets no painel da Cloudflare):
//   ELEVENLABS_API_KEY (+ ELEVENLABS_VOICE_ID opcional)  -> voz mais realista
//   AZURE_TTS_KEY + AZURE_TTS_REGION (+ AZURE_TTS_VOICE) -> ótima e com cota gratuita
// Sem nenhum: responde 501 e a página usa a voz do navegador.

const MAX_CHARS = 400;

export async function onRequestPost({ request, env }) {
  let text = "";
  try { text = String((await request.json()).text || "").trim().slice(0, MAX_CHARS); } catch {}
  if (!text) return err("Texto vazio", 400);

  try {
    if (env.ELEVENLABS_API_KEY) return await eleven(text, env);
    if (env.AZURE_TTS_KEY && env.AZURE_TTS_REGION) return await azure(text, env);
  } catch (e) {
    return err("Falha no provedor de voz: " + e.message, 502);
  }
  return err("Nenhum provedor de voz configurado", 501);
}

export function onRequestGet() { return err("Use POST", 405); }

async function eleven(text, env) {
  const voice = env.ELEVENLABS_VOICE_ID || "EXAVITQu4vr4xnSDxMaL"; // troque por uma voz da sua biblioteca
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: env.ELEVENLABS_MODEL || "eleven_flash_v2_5", // rápido e multilíngue
      language_code: "pt",
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, speed: 1.05 },
    }),
  });
  return audio(r);
}

async function azure(text, env) {
  const voice = env.AZURE_TTS_VOICE || "pt-BR-FranciscaNeural";
  const esc = text.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
  const ssml = `<speak version="1.0" xml:lang="pt-BR" xmlns:mstts="https://www.w3.org/2001/mstts">
<voice name="${voice}"><mstts:express-as style="cheerful"><prosody rate="+5%">${esc}</prosody></mstts:express-as></voice></speak>`;
  const r = await fetch(`https://${env.AZURE_TTS_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": env.AZURE_TTS_KEY,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "lumi-ia",
    },
    body: ssml,
  });
  return audio(r);
}

async function audio(r) {
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text().catch(() => "")).slice(0, 200)}`);
  return new Response(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
}

function err(msg, status) {
  return new Response(JSON.stringify({ error: msg }), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}
