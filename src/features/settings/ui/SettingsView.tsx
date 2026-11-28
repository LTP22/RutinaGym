import { useState } from "react";
import { clock } from "@/core/lib/dates";
import { jsonBytes } from "@/core/lib/text";
import { toast } from "@/core/ui/toast";
import { ConfirmButton, Panel, Stat } from "@/core/ui/ui";
import { hasCloud } from "@/config";
import { mainBody, monthBodies } from "@/data/cloudRows";
import { normalize } from "@/data/normalize";
import { commit, replaceData, useData } from "@/data/store";
import { showAuth, signOut, useSession } from "@/features/account";
import { goTo } from "@/app/navigation";
import { playTone, unlockAudio, alertDone } from "@/features/timer";
import { wakeLockSupported } from "@/features/timer/domain/wakeLock";
import type { Tone } from "@/features/timer";
import { countNot12, setAll12Reps } from "@/features/workout/domain/commands";

export function SettingsView() {
  return (
    <>
      <h1 className="view-title wide">Ajustes</h1>
      <AccountPanel />
      <RestPanel />
      <RepsPanel />
      <AlarmPanel />
      <SpacePanel />
      <BackupPanel />
    </>
  );
}

function AccountPanel() {
  const session = useSession((s) => s.session);
  const acct = session?.user.email;
  return (
    <Panel>
      <h2 className="wide">Cuenta</h2>
      <p className="hint">{acct ? "Sincronizado con " + acct + ". Tus datos se guardan en la nube." : hasCloud() ? "Estás usando la app sin cuenta: los datos quedan solo en este equipo." : "La sincronización en la nube todavía no está configurada: los datos quedan en este equipo. Usa la copia de seguridad."}</p>
      {acct ? <button className="btn" type="button" onClick={() => void signOut()}>Cerrar sesión</button> : hasCloud() ? <button className="btn primary" type="button" onClick={() => showAuth(true)}>Entrar o crear cuenta</button> : null}
    </Panel>
  );
}

function RestPanel() {
  const rest = useData((d) => d.rest);
  return (
    <Panel>
      <h2 className="wide">Descanso entre series</h2>
      <div className="seg">
        {[60, 90, 120, 180].map((p) => (
          <button key={p} type="button" className="num" aria-pressed={rest === p} onClick={() => commit((d) => { d.rest = p; })}>{p < 120 ? p + " s" : p / 60 + " min"}</button>
        ))}
      </div>
      <p className="hint">El temporizador arranca solo cada vez que marcas una serie como hecha.</p>
    </Panel>
  );
}

function RepsPanel() {
  const n = useData(countNot12);
  const [armed, setArmed] = useState(false), [msg, setMsg] = useState("");
  return (
    <Panel>
      <h2 className="wide">Repeticiones de la rutina</h2>
      <p className="hint">Pone las reps objetivo de todos los ejercicios en 12. Para cambiar uno solo, tócalo en Entrenar → ⋯ → Editar ejercicio.</p>
      <button className={"btn" + (armed ? " primary" : "")} type="button" onClick={() => {
        if (!n) { setMsg("Todos los ejercicios ya están en 12 reps."); return; }
        if (!armed) { setArmed(true); setMsg("Se cambian las reps objetivo a 12. El Press Pallof (por lado) queda igual. Tus registros y pesos no cambian."); return; }
        commit(setAll12Reps);
        setArmed(false); setMsg("");
        toast("Listo: " + n + " ejercicios en 12 reps");
      }}>{armed ? "Toca otra vez: cambia " + n + " ejercicios" : "Poner 12 reps en todos los ejercicios"}</button>
      <p className="hint" role="status">{msg}</p>
    </Panel>
  );
}

function AlarmPanel() {
  const a = useData((d) => d.alert);
  const [vol, setVol] = useState(Math.round(a.volume * 100));
  const sw = (id: string, label: string, sub: string | null, val: boolean, on: (v: boolean) => void) => (
    <label className="row-set" htmlFor={id}>
      <span>{label}{sub && <small>{sub}</small>}</span>
      <input type="checkbox" className="switch" id={id} checked={val} onChange={(e) => on(e.target.checked)} />
    </label>
  );
  return (
    <Panel>
      <h2 className="wide">Alarma</h2>
      {sw("a-sound", "Sonido al terminar", null, a.sound, (v) => commit((d) => { d.alert.sound = v; }))}
      <div className="field">
        <label htmlFor="a-vol">Volumen: <b className="num">{vol}%</b></label>
        <input type="range" id="a-vol" min={5} max={100} step={5} value={vol} disabled={!a.sound} onChange={(e) => setVol(Number(e.target.value))}
          onPointerUp={() => { commit((d) => { d.alert.volume = vol / 100; }); unlockAudio(); playTone(a.tone, vol / 100); }} />
      </div>
      <div className="field">
        <label htmlFor="a-tone">Tipo de sonido</label>
        <select id="a-tone" value={a.tone} disabled={!a.sound} onChange={(e) => { const t = e.target.value as Tone; commit((d) => { d.alert.tone = t; }); unlockAudio(); playTone(t, a.volume); }}>
          <option value="beep">Pitidos</option><option value="bell">Campana</option><option value="alarm">Alarma (más fuerte)</option>
        </select>
      </div>
      {sw("a-warn", "Aviso a los 10 segundos", "Un pitido corto antes de que termine", a.warn10, (v) => commit((d) => { d.alert.warn10 = v; }))}
      {sw("a-vib", "Vibrar al terminar", "vibrate" in navigator ? null : "Este celular no permite vibrar desde la página (pasa en iPhone).", a.vibrate, (v) => commit((d) => { d.alert.vibrate = v; }))}
      {sw("a-awake", "Pantalla encendida durante el descanso", wakeLockSupported() ? "Si el celular se bloquea, la app se congela y la alarma no suena. Con esto la pantalla no se apaga sola mientras corre el descanso." : "Este navegador no permite mantener la pantalla encendida: deja la app abierta durante el descanso.", a.keepAwake, (v) => commit((d) => { d.alert.keepAwake = v; }))}
      <button className="btn" type="button" onClick={() => { unlockAudio(); alertDone({ ...a, sound: true }); }}>Probar sonido</button>
      <p className="hint">El volumen también depende del volumen del celular. En iPhone, con el modo silencio activado, no suena. Si bloqueas el celular con el botón, la alarma no puede sonar.</p>
    </Panel>
  );
}

function SpacePanel() {
  const data = useData((d) => d);
  const all = Object.values(data.history).flat();
  const months = monthBodies(data.history);
  const total = jsonBytes(mainBody(data)) + Object.values(months).reduce((x, b) => x + jsonBytes(b), 0);
  const kb = (n: number) => (n / 1024).toFixed(n < 10240 ? 1 : 0).replace(".", ",") + " KB";
  return (
    <Panel>
      <h2 className="wide">Espacio</h2>
      <div className="stats3">
        <Stat label="Días" value={new Set(all.map((s) => s.date)).size} />
        <Stat label="Registros" value={all.length} />
        <Stat label="Total" value={kb(total)} />
      </div>
      <p className="hint">La base de datos gratis tiene 500 MB. Un mes entrenando 5 días por semana ocupa unos 25 KB: el espacio alcanza para décadas.</p>
    </Panel>
  );
}

function BackupPanel() {
  const data = useData((d) => d);
  const exported = JSON.stringify({ app: "mi-rutina", exported: clock.today(), rest: data.rest, alert: data.alert, body: data.body, days: data.days, history: data.history });
  const [text, setText] = useState<string | null>(null), [msg, setMsg] = useState("");
  const value = text ?? exported;
  const copy = () => {
    const ok = () => setMsg("Copiado. Pégalo en una nota o en un chat para guardarlo.");
    navigator.clipboard?.writeText(value).then(ok, () => setMsg("Mantén presionado el texto y elige Copiar."));
  };
  const restore = () => {
    let d;
    try { d = JSON.parse(value); } catch { setMsg("El texto no es una copia válida. Pega la copia completa."); return; }
    if (!d || !Array.isArray(d.days) || typeof d.history !== "object") { setMsg("Ese texto no parece una copia de esta app."); return; }
    replaceData(normalize({ version: 3, rest: d.rest || 90, alert: d.alert, body: d.body || [], days: d.days, history: d.history || {}, aiAbout: d.aiAbout || "" }), { local: true });
    toast("Copia restaurada");
    goTo("train");
  };
  return (
    <Panel>
      <h2 className="wide">Copia de seguridad</h2>
      <p className="hint">Copia el texto y guárdalo en una nota o mándatelo por WhatsApp. Para restaurar, pégalo acá y toca Restaurar.</p>
      <div className="field">
        <label htmlFor="backup">Rutina + todo el historial</label>
        <textarea id="backup" spellCheck={false} style={{ minHeight: 110, fontSize: 12, fontFamily: "ui-monospace,monospace" }} value={value} onChange={(e) => setText(e.target.value)} />
      </div>
      <p className="hint" role="status">{msg}</p>
      <div className="btns">
        <button className="btn primary" type="button" onClick={copy}>Copiar</button>
        <ConfirmButton className="btn danger" label="Restaurar" armedLabel="Toca otra vez" onConfirm={restore} />
      </div>
    </Panel>
  );
}
