/**
 * Calls the "coach" Supabase Edge Function (it holds the Gemini key; the app never sees it).
 * The answer is streamed: onText receives the text so far while it is being written.
 */
import { config } from "@/config";
import { supabase } from "@/core/cloud/supabase";
import type { ChatMessage } from "./chat";

const NO_ANSWER = "No pude responder ahora. Revisa tu conexión y prueba de nuevo.";

export async function askCoach(chat: ChatMessage[], context: string, onText: (soFar: string) => void): Promise<ChatMessage> {
  const client = supabase();
  if (!client) return { r: "err", t: "El coach necesita la nube configurada." };
  const { data } = await client.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { r: "err", t: "Inicia sesión para usar el coach." };
  const messages = chat.filter((m) => m.r !== "err").map((m) => ({ r: m.r === "me" ? "user" : "model", t: m.t }));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 150000);
  try {
    const res = await fetch(config.supabaseUrl + "/functions/v1/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, apikey: config.supabaseKey },
      body: JSON.stringify({ messages, context, stream: true }),
      signal: ctrl.signal,
    });
    const type = res.headers.get("Content-Type") || "";
    if (!res.ok || type.includes("application/json")) {
      const j = await res.json().catch(() => null);
      if (res.ok && j?.text) return { r: "model", t: j.text };
      return { r: "err", t: j?.error || NO_ANSWER };
    }
    const reader = res.body!.getReader(), dec = new TextDecoder();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += dec.decode(value, { stream: true });
      onText(text);
    }
    text = text.trim();
    return text ? { r: "model", t: text } : { r: "err", t: "La IA no devolvió respuesta. Prueba reformular la pregunta." };
  } catch {
    return { r: "err", t: ctrl.signal.aborted ? "La IA tardó demasiado en responder. Prueba de nuevo." : "Sin conexión. Prueba de nuevo cuando tengas internet." };
  } finally {
    clearTimeout(timer);
  }
}
