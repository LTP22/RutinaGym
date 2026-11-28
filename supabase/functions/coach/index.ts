// Coach IA: recibe la conversación y un resumen de los datos del usuario, y responde usando Gemini (capa gratuita).
// La clave de Gemini vive solo como secreto del servidor (GEMINI_API_KEY); nunca llega al teléfono.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
// Flash Lite answers in about a second; Flash is the backup (slower, it rejects "minimal" thinking).
const MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"];
const THINKING: Record<string, string> = { "gemini-flash-lite-latest": "minimal", "gemini-flash-latest": "low" };
const PUBLISHABLE = "sb_publishable_19DDwzqhihUWXoCFg_YgvQ_XiidJfFH";

const SYSTEM = `Eres el coach de gimnasio integrado en la app "Mi Rutina". Hablas en español, en el mismo tono y voseo/tuteo que use el usuario, de forma cercana, directa y breve (como un buen entrenador por chat).
Tienes debajo TODOS sus datos reales: rutina por día, historial de cada ejercicio (peso × reps por serie y fecha), peso corporal, series por músculo de la semana y un resumen automático de progreso.
Reglas:
- PRECISIÓN ANTE TODO. Cada ejercicio, peso, rep y fecha que menciones tiene que estar escrito tal cual en los datos de abajo. Antes de citar un número, búscalo en los datos. Si no está, no lo digas: di "no tengo ese dato". Nunca supongas qué hizo.
- "Hoy" es exactamente la sección LO QUE HIZO HOY. La "última vez" de un día de rutina es la sección ÚLTIMA SESIÓN DE CADA DÍA DE RUTINA. Para comparar con sesiones anteriores usa el HISTORIAL COMPLETO.
- No confundas la FECHA (día del calendario, ej. sábado 28) con el DÍA DE RUTINA (ej. la rutina del miércoles hecha el sábado).
- Si el usuario te corrige, revisa los datos, reconoce el error y responde con lo que realmente dicen.
- Compara cada ejercicio con sesiones del MISMO día de rutina: el mismo ejercicio rinde distinto según el día por el cansancio acumulado.
- En máquinas "asistidas", menos peso = más fuerza.
- La rutina la decide el usuario. No cambies sus series/reps por tu cuenta: si algo convendría cambiarlo, propónlo como sugerencia y explica por qué en una línea.
- Puedes dar sugerencias de progresión (subir/mantener/bajar peso), volumen por músculo, orden de ejercicios, descanso, técnica, recuperación y nutrición general. Ante dolor o lesión, recomienda consultar a un profesional.
- No puedes modificar la app: si te piden cambiar algo, explica cómo hacerlo en la app (Editar ejercicio, Hice otro, etc.).
- Formato: respuestas cortas, listas con "- " cuando ayuden, **negrita** solo para lo clave. Sin tablas.`;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

// deno-lint-ignore no-explicit-any
function partsText(d: any): string {
  const parts = d?.candidates?.[0]?.content?.parts || [];
  return parts.filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || "").join("");
}
/** Gemini server-sent events → plain text chunks (only the answer, no "thoughts"). */
function sseToText(src: ReadableStream<Uint8Array>, model: string, t0: number): ReadableStream<Uint8Array> {
  const dec = new TextDecoder(), enc = new TextEncoder();
  let buf = "", first = true;
  return src.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, out) {
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        try {
          const text = partsText(JSON.parse(line.slice(5)));
          if (text) {
            if (first) { console.log("coach", model, "first text after", Date.now() - t0, "ms"); first = false; }
            out.enqueue(enc.encode(text));
          }
        } catch { /* partial or keep-alive line */ }
      }
    },
    flush() { console.log("coach", model, "done in", Date.now() - t0, "ms"); },
  }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  // solo usuarios con cuenta en la app
  const auth = req.headers.get("Authorization") || "";
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || PUBLISHABLE;
  const who = await fetch(url + "/auth/v1/user", { headers: { Authorization: auth, apikey: anon } });
  if (!who.ok) return json({ error: "Inicia sesión para usar el coach." }, 401);

  const key = Deno.env.get("GEMINI_API_KEY") || Deno.env.get("AppSalud");
  if (!key) return json({ error: "Falta configurar la clave de Gemini en el servidor." }, 500);

  let body: { messages?: { r: string; t: string }[]; context?: string; stream?: boolean };
  try { body = await req.json(); } catch { return json({ error: "Pedido inválido" }, 400); }
  const context = String(body.context || "").slice(0, 120000);
  let msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-20)
    .map((m) => ({ role: m.r === "model" ? "model" : "user", parts: [{ text: String(m.t || "").slice(0, 4000) }] }))
    .filter((m) => m.parts[0].text.trim());
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "Escribe una pregunta." }, 400);

  const payload = (model: string, thinking: boolean) => ({
    systemInstruction: { parts: [{ text: SYSTEM + "\n\n=== DATOS DEL USUARIO ===\n" + context }] },
    contents: msgs,
    generationConfig: { maxOutputTokens: 4096, temperature: 0.3, ...(thinking ? { thinkingConfig: { thinkingLevel: THINKING[model] || "low" } } : {}) },
  });
  const stream = body.stream === true;
  // Each attempt must start answering within a time limit (the platform stops the function at ~150 s);
  // on timeout, overload or quota try the lighter model. Minimal thinking = fast answers; if a model
  // rejects that setting, retry without it.
  let last = "";
  const started = Date.now();
  for (const model of MODELS) {
    for (const thinking of [true, false]) {
      const left = 140000 - (Date.now() - started);
      if (left < 5000) break;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.min(25000, left));
      const t0 = Date.now();
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + model + (stream ? ":streamGenerateContent?alt=sse" : ":generateContent");
      let r: Response;
      try {
        r = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(payload(model, thinking)), signal: ctrl.signal });
      } catch (e) {
        clearTimeout(timer);
        console.log("coach", model, "thinking:" + thinking, "error after", Date.now() - t0, "ms", String(e));
        last = "La IA tardó demasiado en responder. Prueba de nuevo.";
        break; // next model
      }
      console.log("coach", model, "thinking:" + thinking, "stream:" + stream, "status", r.status, "in", Date.now() - t0, "ms");
      if (r.ok && stream && r.body) {
        clearTimeout(timer);
        return new Response(sseToText(r.body, model, t0), { headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache", "X-Model": model } });
      }
      clearTimeout(timer);
      if (r.ok) {
        const d = await r.json();
        const text = partsText(d);
        if (text) return json({ text, model });
        console.log("coach empty answer", JSON.stringify(d).slice(0, 500));
        last = "La IA no devolvió respuesta. Prueba reformular la pregunta.";
        break;
      }
      const errText = (await r.text()).slice(0, 500);
      console.log("coach error body", errText);
      if (r.status === 400 && thinking) continue; // maybe the thinking setting is not supported: retry without it
      last = r.status === 429 ? "Se alcanzó el límite gratuito de la IA por ahora. Prueba en un rato."
        : r.status === 400 || r.status === 403 ? "La clave de la IA no es válida o no tiene acceso (" + r.status + ")."
        : "La IA no está disponible ahora (" + r.status + ").";
      break;
    }
  }
  return json({ error: last }, 502);
});
