import { useState } from "react";
import { MONTHS, parseKey, WEEKDAYS } from "@/core/lib/dates";
import { fmt, num, topReps } from "@/core/lib/format";
import { closeSheet } from "@/core/ui/sheet";
import { toast } from "@/core/ui/toast";
import { ConfirmButton } from "@/core/ui/ui";
import { commit, getData } from "@/data/store";
import { deleteEntry, findEntry, savePastEntry } from "@/features/workout/domain/historyCommands";
import { activeOf, allExerciseNames, entriesByDate, knownExercise, knownGroups } from "@/features/workout/domain/queries";
import type { HistoryEntry, SetTuple } from "@/features/workout/domain/types";
import { keyOf } from "@/core/lib/text";

interface Row { kg: string; reps: string }
const toRows = (sets: SetTuple[]) => sets.map((x) => ({ kg: fmt(x[0]), reps: fmt(x[1]) }));

/** Log (or edit) an exercise on a past date from the calendar. */
export function PastSessionSheet({ date, entry }: { date: string; entry: HistoryEntry | null }) {
  const data = getData(), dt = parseKey(date), p = date.split("-");
  const guess = data.days.find((d) => d.name === WEEKDAYS[dt.getDay()] && activeOf(d).length);
  const already = (entriesByDate(data)[date] || []).map((s) => s.day).find(Boolean);
  const [name, setName] = useState(entry?.name ?? "");
  const [day, setDay] = useState(entry ? entry.day : already || guess?.name || "");
  const [group, setGroup] = useState(entry?.group ?? "");
  const [rows, setRows] = useState<Row[]>(entry ? toRows(entry.sets) : [{ kg: "", reps: "" }, { kg: "", reps: "" }, { kg: "", reps: "" }]);
  const [existing, setExisting] = useState<HistoryEntry | null>(entry);
  const [msg, setMsg] = useState(entry ? "Ya estaba registrado ese día: estás editándolo." : "");

  const loadFor = (n: string) => {
    const h = getData().history[keyOf(n)] || [];
    const ex = findEntry(getData(), n, date);
    const src = ex || h.filter((s) => s.date < date).at(-1) || null;
    setExisting(ex);
    if (src) setRows(toRows(src.sets));
    else {
      const kn = knownExercise(getData(), n), cnt = kn ? parseInt(String(kn.sets), 10) || 3 : 3;
      setRows(Array.from({ length: cnt }, () => ({ kg: "", reps: fmt(kn ? topReps(kn.reps) : 12) })));
    }
    if (ex) { setDay(ex.day || ""); setGroup(ex.group || ""); }
    else { const kk = knownExercise(getData(), n); if (kk) setGroup(kk.group || ""); }
    setMsg(ex ? "Ya estaba registrado ese día: estás editándolo." : src ? "Precargado con la vez anterior: cambia lo que haga falta." : "");
  };
  const rd = data.days.find((d) => d.name === day);
  const setRow = (i: number, k: keyof Row, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <>
      <h2 className="wide">{(entry ? "Editar · " : "Registrar · ") + WEEKDAYS[dt.getDay()] + " " + Number(p[2]) + " " + MONTHS[Number(p[1]) - 1].slice(0, 3).toLowerCase()}</h2>
      <form className="form" autoComplete="off" onSubmit={(ev) => {
        ev.preventDefault();
        if (!name.trim()) return;
        const sets = rows.map((r) => [num(r.kg), num(r.reps)] as [number | null, number | null]).filter((x): x is SetTuple => x[0] !== null && !!x[1]);
        if (!sets.length) { setMsg("Completa al menos una serie con kilos y reps."); return; }
        const r = commit((d) => savePastEntry(d, date, { name: name.trim(), day, group, sets }));
        closeSheet();
        toast(r === "updated" ? "Cambios guardados" : "Registrado");
      }}>
        <div className="field"><label htmlFor="pa-name">Ejercicio</label>
          <input id="pa-name" list="all-ex-past" required placeholder="Busca uno o escribe uno nuevo" value={name} onChange={(ev) => setName(ev.target.value)} onBlur={() => name.trim() && loadFor(name.trim())} />
          <datalist id="all-ex-past">{allExerciseNames(data).map((n) => <option key={n} value={n} />)}</datalist></div>
        <div className="quick">{rd && activeOf(rd).map((e) => <button key={e.id} type="button" onClick={() => { setName(e.name); loadFor(e.name); }}>{e.name}</button>)}</div>
        <div className="row2">
          <div className="field"><label htmlFor="pa-day">Rutina del día</label>
            <select id="pa-day" value={day} onChange={(ev) => setDay(ev.target.value)}><option value="">Ninguna</option>{data.days.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}</select></div>
          <div className="field"><label htmlFor="pa-group">Grupo</label><input id="pa-group" list="groups-past" placeholder="Pecho" value={group} onChange={(ev) => setGroup(ev.target.value)} />
            <datalist id="groups-past">{knownGroups(data).map((g) => <option key={g} value={g} />)}</datalist></div>
        </div>
        <div className="field">
          <label>Series</label>
          <div className="pa-sets">
            {rows.map((r, i) => (
              <div key={i} className="pa-row">
                <span className="n wide num">{i + 1}</span>
                <input inputMode="decimal" placeholder="kg" aria-label="Kilos" value={r.kg} onChange={(ev) => setRow(i, "kg", ev.target.value)} />
                <span className="x">×</span>
                <input inputMode="numeric" placeholder="reps" aria-label="Repeticiones" value={r.reps} onChange={(ev) => setRow(i, "reps", ev.target.value)} />
                <button type="button" className="pa-rm" aria-label="Quitar serie" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
          </div>
          <button type="button" className="link" onClick={() => setRows((rs) => [...rs, rs.length ? { ...rs[rs.length - 1] } : { kg: "", reps: "" }])}>+ Agregar serie</button>
        </div>
        <p className="hint" role="status">{msg}</p>
        <div className="btns">
          {existing && <ConfirmButton className="btn danger" label="Borrar" armedLabel="Toca otra vez" onConfirm={() => { commit((d) => deleteEntry(d, keyOf(existing.name), date)); closeSheet(); toast("Borrado"); }} />}
          <button type="button" className="btn" onClick={closeSheet}>Cancelar</button>
          <button type="submit" className="btn primary">{existing ? "Guardar cambios" : "Guardar"}</button>
        </div>
      </form>
    </>
  );
}
