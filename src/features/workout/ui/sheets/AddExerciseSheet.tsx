import { useState } from "react";
import { closeSheet } from "@/core/ui/sheet";
import { toast } from "@/core/ui/toast";
import { commit, getData } from "@/data/store";
import { quickAdd, type QuickAdd } from "../../domain/commands";
import { activeOf, allExerciseNames, knownExercise, knownGroups } from "../../domain/queries";
import { keyOf } from "@/core/lib/text";
import { useTrainUi } from "../trainUi";

/** "+ Agregar ejercicio": only today, or permanently in this day's routine. */
export function AddExerciseSheet({ dayIdx }: { dayIdx: number }) {
  const data = getData(), day = data.days[dayIdx];
  const [q, setQ] = useState<QuickAdd>({ name: "", group: "", sets: "3", reps: "12", where: activeOf(day).length ? "today" : "routine" });
  const fillFrom = (name: string) => {
    const k = knownExercise(data, name.trim());
    setQ((x) => ({ ...x, name, ...(k ? { group: k.group || "", sets: String(k.sets || 3), reps: String(k.reps || 12) } : {}) }));
  };
  const inDay = new Set(day.ex.map((e) => keyOf(e.name)));
  const recent = Object.keys(data.history)
    .filter((k) => !inDay.has(k) && data.history[k].length)
    .sort((a, b) => (data.history[a].at(-1)!.date < data.history[b].at(-1)!.date ? 1 : -1))
    .slice(0, 8)
    .map((k) => data.history[k].at(-1)!.name);
  return (
    <>
      <h2 className="wide">Agregar ejercicio</h2>
      <form className="form" autoComplete="off" onSubmit={(ev) => {
        ev.preventDefault();
        if (!q.name.trim()) return;
        const id = commit((d) => quickAdd(d, dayIdx, q));
        useTrainUi.setState({ open: { [id]: true } });
        closeSheet();
        setTimeout(() => {
          const c = document.getElementById("card-" + id);
          if (c) window.scrollTo({ top: window.scrollY + c.getBoundingClientRect().top - 90, behavior: "smooth" });
        }, 280);
        toast(q.where === "today" ? "Agregado solo por hoy" : "Agregado a tu rutina");
      }}>
        <div className="field"><label htmlFor="ad-name">Ejercicio</label>
          <input id="ad-name" list="all-ex-add" required placeholder="Busca uno o escribe uno nuevo" value={q.name} onChange={(ev) => fillFrom(ev.target.value)} />
          <datalist id="all-ex-add">{allExerciseNames(data).map((n) => <option key={n} value={n} />)}</datalist></div>
        <div className="quick">{recent.map((n) => <button key={n} type="button" onClick={() => fillFrom(n)}>{n}</button>)}</div>
        <div className="row3">
          <div className="field"><label htmlFor="ad-group">Grupo</label><input id="ad-group" list="groups-add" placeholder="Pecho" value={q.group} onChange={(ev) => setQ({ ...q, group: ev.target.value })} />
            <datalist id="groups-add">{knownGroups(data).map((g) => <option key={g} value={g} />)}</datalist></div>
          <div className="field"><label htmlFor="ad-sets">Series</label><input id="ad-sets" inputMode="numeric" placeholder="3" value={q.sets} onChange={(ev) => setQ({ ...q, sets: ev.target.value })} /></div>
          <div className="field"><label htmlFor="ad-reps">Reps</label><input id="ad-reps" placeholder="12" value={q.reps} onChange={(ev) => setQ({ ...q, reps: ev.target.value })} /></div>
        </div>
        <div className="seg seg2" role="group" aria-label="Dónde agregarlo">
          <button type="button" aria-pressed={q.where === "today"} onClick={() => setQ({ ...q, where: "today" })}>Solo hoy</button>
          <button type="button" aria-pressed={q.where === "routine"} onClick={() => setQ({ ...q, where: "routine" })}>A mi rutina del {day.name.toLowerCase()}</button>
        </div>
        <p className="hint">{q.where === "today" ? "Aparece hoy para registrar las series y después se quita de la lista. Su progreso queda guardado." : "Queda fijo en tu rutina del " + day.name.toLowerCase() + ", todas las semanas."}</p>
        <div className="btns"><button type="button" className="btn" onClick={closeSheet}>Cancelar</button><button type="submit" className="btn primary">Agregar</button></div>
      </form>
    </>
  );
}
