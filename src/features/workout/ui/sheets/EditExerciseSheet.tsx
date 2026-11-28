import { useState } from "react";
import { fmt } from "@/core/lib/format";
import { closeSheet } from "@/core/ui/sheet";
import { toast } from "@/core/ui/toast";
import { ConfirmButton } from "@/core/ui/ui";
import { commit, getData } from "@/data/store";
import { deleteExercise, moveExercise, saveExercise, type ExerciseForm } from "../../domain/commands";
import { findExercise, knownGroups } from "../../domain/queries";

/** Edit an exercise (id) or create one in a day (id = null). */
export function EditExerciseSheet({ id, dayIdx }: { id: string | null; dayIdx: number }) {
  const data = getData();
  const e = id ? findExercise(data, id) : null;
  const day = data.days[dayIdx];
  const [f, setF] = useState<ExerciseForm>(() => ({
    name: e?.name ?? "",
    group: e ? e.group || "" : day.ex.length ? day.ex[day.ex.length - 1].group : "",
    sets: e ? String(e.sets || "") : "3",
    reps: e ? e.reps || "" : "12",
    kg: e ? fmt(e.kg) : "",
    notes: e?.notes ?? "",
    variants: e?.variants?.join(", ") ?? "",
    on: !e?.off,
    dayIdx,
  }));
  const set = <K extends keyof ExerciseForm>(k: K) => (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: k === "on" ? (ev.target as HTMLInputElement).checked : k === "dayIdx" ? Number(ev.target.value) : ev.target.value }));
  return (
    <>
      <h2 className="wide">{e ? "Editar ejercicio" : "Nuevo · " + day.name}</h2>
      <form className="form" autoComplete="off" onSubmit={(ev) => {
        ev.preventDefault();
        if (!f.name.trim()) return;
        commit((d) => saveExercise(d, id, dayIdx, f));
        closeSheet();
        toast(e ? "Cambios guardados" : "Ejercicio agregado");
      }}>
        <div className="field"><label htmlFor="f-name">Ejercicio</label><input id="f-name" required placeholder="Ej: Press banca" value={f.name} onChange={set("name")} /></div>
        <div className="field"><label htmlFor="f-group">Grupo muscular</label><input id="f-group" list="groups" placeholder="Ej: Pecho" value={f.group} onChange={set("group")} />
          <datalist id="groups">{knownGroups(data).map((g) => <option key={g} value={g} />)}</datalist></div>
        <div className="row3">
          <div className="field"><label htmlFor="f-sets">Series</label><input id="f-sets" inputMode="numeric" placeholder="3" value={f.sets} onChange={set("sets")} /></div>
          <div className="field"><label htmlFor="f-reps">Reps objetivo</label><input id="f-reps" placeholder="12" value={f.reps} onChange={set("reps")} /></div>
          <div className="field"><label htmlFor="f-kg">Peso base</label><input id="f-kg" inputMode="decimal" placeholder="kg" value={f.kg} onChange={set("kg")} /></div>
        </div>
        <div className="field"><label htmlFor="f-day">Día</label>
          <select id="f-day" value={f.dayIdx} onChange={set("dayIdx")}>{data.days.map((d, i) => <option key={d.id} value={i}>{d.name}</option>)}</select></div>
        <div className="field"><label htmlFor="f-variants">Variantes (opcional)</label><input id="f-variants" placeholder="Ej: máquina, polea, discos" value={f.variants} onChange={set("variants")} />
          <small className="hint">Sepáralas con comas. Cada variante guarda su propio progreso y eliges cuál hiciste al entrenar.</small></div>
        <div className="field"><label htmlFor="f-notes">Notas</label><textarea id="f-notes" placeholder="Técnica, descanso, sensaciones…" value={f.notes} onChange={set("notes")} /></div>
        <label className="row-set" htmlFor="f-on"><span>Activo en la rutina<small>Si lo apagas, queda guardado pero no aparece en el entrenamiento.</small></span><input type="checkbox" className="switch" id="f-on" checked={f.on} onChange={set("on")} /></label>
        {e && (
          <div className="btns">
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => commit((d) => moveExercise(d, dayIdx, e.id, -1))}>↑ Subir</button>
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => commit((d) => moveExercise(d, dayIdx, e.id, 1))}>↓ Bajar</button>
          </div>
        )}
        <div className="btns">
          {e && <ConfirmButton className="btn danger" label="Borrar" armedLabel="Toca otra vez" onConfirm={() => { commit((d) => deleteExercise(d, dayIdx, e.id)); closeSheet(); toast("Ejercicio borrado"); }} />}
          <button type="button" className="btn" onClick={closeSheet}>Cancelar</button>
          <button type="submit" className="btn primary">Guardar</button>
        </div>
      </form>
    </>
  );
}
