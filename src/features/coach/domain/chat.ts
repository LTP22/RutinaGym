/** Chat history kept on this device (last 60 messages). */
export type ChatRole = "me" | "model" | "err";
export interface ChatMessage { r: ChatRole; t: string }

const KEY = "rutina-chat";
export function loadChat(): ChatMessage[] {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(c) ? c : [];
  } catch {
    return [];
  }
}
export function saveChat(chat: ChatMessage[]): ChatMessage[] {
  const kept = chat.slice(-60);
  try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* storage full */ }
  return kept;
}
/** Minimal, safe markdown → HTML for model answers (bold, italics, bullets, headings). */
export function mdLite(t: string): string {
  let h = String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>");
  const out: string[] = [];
  let inList = false;
  for (const ln of h.split("\n")) {
    const m = ln.match(/^\s*[-*•]\s+(.*)$/);
    if (m) { if (!inList) { out.push("<ul>"); inList = true; } out.push("<li>" + m[1] + "</li>"); continue; }
    if (inList) { out.push("</ul>"); inList = false; }
    const hd = ln.match(/^\s*#{1,4}\s+(.*)$/);
    if (hd) out.push('<p class="ch">' + hd[1] + "</p>");
    else if (ln.trim()) out.push("<p>" + ln + "</p>");
  }
  if (inList) out.push("</ul>");
  return out.join("");
}
