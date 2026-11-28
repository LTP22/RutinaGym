/** Calls the "coach" Supabase Edge Function (it holds the Gemini key; the app never sees it). */
import { supabase } from "@/core/cloud/supabase";
import type { ChatMessage } from "./chat";

export async function askCoach(chat: ChatMessage[], context: string): Promise<ChatMessage> {
  const client = supabase();
  if (!client) return { r: "err", t: "El coach necesita la nube configurada." };
  const messages = chat.filter((m) => m.r !== "err").map((m) => ({ r: m.r === "me" ? "user" : "model", t: m.t }));
  try {
    const res = await client.functions.invoke("coach", { body: { messages, context } });
    if (!res.error && res.data?.text) return { r: "model", t: res.data.text };
    let msg = res.data?.error as string | undefined;
    const ctx = (res.error as { context?: Response } | null)?.context;
    if (!msg && ctx?.json) msg = await ctx.json().then((j: { error?: string }) => j?.error, () => undefined);
    return { r: "err", t: msg || "No pude responder ahora. Revisa tu conexión y prueba de nuevo." };
  } catch {
    return { r: "err", t: "Sin conexión. Prueba de nuevo cuando tengas internet." };
  }
}
