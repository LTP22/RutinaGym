import { useCallback, useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { SendIcon } from "@/core/ui/icons";
import { useKeyboardInset } from "@/core/ui/useKeyboardInset";
import { toast } from "@/core/ui/toast";
import { closeSheet, openSheet } from "@/core/ui/sheet";
import { commit, getData, useData } from "@/data/store";
import { useSession, showAuth } from "@/features/account";
import { useTrainUi } from "@/features/workout/ui/trainUi";
import { askCoach } from "../domain/api";
import { loadChat, mdLite, saveChat, type ChatMessage } from "../domain/chat";
import { coachContext } from "../domain/context";

const IDEAS = ["¿Cómo voy en general?", "¿Qué ejercicios debería subir de peso?", "¿Qué hago con los ejercicios estancados?", "Revisa mi rutina: ¿le falta o le sobra algo?", "¿Cómo voy de volumen por músculo esta semana?"];

/** `partial` = the answer being written right now (streamed). */
const useChat = create<{ chat: ChatMessage[]; busy: boolean; draft: string; partial: string }>(() => ({ chat: loadChat(), busy: false, draft: "", partial: "" }));

async function send(q: string) {
  const { busy, chat } = useChat.getState();
  if (busy) return;
  const next = saveChat([...chat, { r: "me", t: q }]);
  useChat.setState({ chat: next, busy: true, draft: "" });
  (document.activeElement as HTMLElement | null)?.blur?.();
  requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
  let scrolled = false;
  const answer = await askCoach(next, coachContext(getData(), useTrainUi.getState().current), (soFar) => {
    useChat.setState({ partial: soFar });
    if (!scrolled) { scrolled = true; requestAnimationFrame(scrollToAnswer); } // show the start of the answer once
  });
  useChat.setState((s) => ({ chat: saveChat([...s.chat, answer]), busy: false, partial: "" }));
  if (!scrolled) requestAnimationFrame(scrollToAnswer);
}
function scrollToAnswer() {
  const last = document.querySelector("#chat .msg:last-child");
  if (last) window.scrollTo({ top: window.scrollY + last.getBoundingClientRect().top - 90, behavior: "smooth" });
}

export function CoachView() {
  const { chat, busy, draft, partial } = useChat();
  const session = useSession((s) => s.session);
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ta.current;
    if (el) { el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 120) + "px"; }
  }, [draft]);
  const ask = (q: string) => (session ? send(q) : toast("Inicia sesión para usar el coach"));
  // while writing: input right above the keyboard, tab bar hidden, latest messages in view
  const toBottom = useCallback(() => window.scrollTo(0, document.documentElement.scrollHeight), []);
  useKeyboardInset(toBottom);
  const setTyping = (on: boolean) => {
    document.body.classList.toggle("coach-typing", on);
    if (on) setTimeout(toBottom, 350);
  };
  useEffect(() => () => document.body.classList.remove("coach-typing"), []);
  return (
    <>
      {/* stays at the top while scrolling a long chat */}
      <div className="coach-top">
        <h1 className="wide coach-title">Coach</h1>
        <div className="coach-acts">
          <button className="ghost" type="button" onClick={() => openSheet(<AboutMe />)}>Sobre mí</button>
          {chat.length > 0 && <button className="ghost" type="button" onClick={() => { useChat.setState({ chat: saveChat([]) }); window.scrollTo(0, 0); }}>Nueva charla</button>}
        </div>
      </div>
      {!session && (
        <section className="panel">
          <b>Entra a tu cuenta para usar el coach</b>
          <p className="hint">El coach usa la IA desde el servidor de la app, así que necesita que tengas la sesión iniciada.</p>
          <button className="btn" type="button" onClick={() => showAuth(true)}>Iniciar sesión</button>
        </section>
      )}
      <div className="chat" id="chat">
        {!chat.length && (
          <>
            <div className="chat-empty"><p>Pregúntame lo que quieras sobre tu entrenamiento. Ya tengo tu rutina, todo tu historial y tu progreso.</p></div>
            <div className="ideas">{IDEAS.map((q) => <button key={q} className="idea" type="button" onClick={() => ask(q)}>{q}</button>)}</div>
          </>
        )}
        {chat.map((m, i) =>
          m.r === "model" ? <div key={i} className="msg ai" dangerouslySetInnerHTML={{ __html: mdLite(m.t) }} /> : <div key={i} className={"msg " + (m.r === "err" ? "err" : "me")}>{m.t}</div>,
        )}
        {busy && (partial ? <div className="msg ai" aria-live="polite" dangerouslySetInnerHTML={{ __html: mdLite(partial) }} /> : <div className="msg ai typing" aria-label="Pensando"><i /><i /><i /></div>)}
      </div>
      <div className="coach-bar">
        <textarea ref={ta} className="coach-in" rows={1} placeholder="Escribe tu pregunta…" aria-label="Pregunta para el coach" value={draft}
          onChange={(e) => useChat.setState({ draft: e.target.value })} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} />
        <button className="coach-send" type="button" aria-label="Enviar" disabled={busy || !session} onPointerDown={(e) => e.preventDefault()} onClick={() => draft.trim() && ask(draft.trim())}><SendIcon /></button>
      </div>
    </>
  );
}

/** Bottom sheet: what the coach knows about the user. */
function AboutMe() {
  const about = useData((d) => d.aiAbout);
  const [text, setText] = useState(about);
  return (
    <>
      <h2 className="wide">Sobre mí</h2>
      <div className="form">
        <p className="hint">Edad, altura, objetivo, deportes, molestias… Se guarda en tu cuenta y la IA lo tiene en cuenta en cada respuesta.</p>
        <textarea className="about-ta" rows={6} placeholder="Ej: 21 años, 1,88 m, en déficit para marcar abdomen. Juego pádel 2 veces por semana. Me molesta el hombro derecho en press militar." value={text} onChange={(e) => setText(e.target.value)} />
        <div className="btns">
          <button className="btn" type="button" onClick={closeSheet}>Cancelar</button>
          <button className="btn primary" type="button" onClick={() => { commit((d) => { d.aiAbout = text.trim(); }); closeSheet(); toast("Guardado"); }}>Guardar</button>
        </div>
      </div>
    </>
  );
}
