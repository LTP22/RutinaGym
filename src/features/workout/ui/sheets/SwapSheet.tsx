import { useState } from "react";
import { keyOf } from "@/core/lib/text";
import { closeSheet } from "@/core/ui/sheet";
import { commit, getData, useData } from "@/data/store";
import { swapExercise } from "../../domain/commands";
import { allExerciseNames, findExercise } from "../../domain/queries";
import { useTrainUi } from "../trainUi";

/** "Hice otro": today only, the routine stays the same. */
export function SwapSheet({ id }: { id: string }) {
  const e = useData((d) => findExercise(d, id));
  const [name, setName] = useState(e?.log?.sub ?? "");
  if (!e) return null;
  const data = getData();
  const same: string[] = [];
  for (const d of data.days) for (const x of d.ex) if (x.group === e.group && keyOf(x.name) !== keyOf(e.name) && !same.includes(x.name)) same.push(x.name);
  return (
    <>
      <h2 className="wide">Hice otro ejercicio</h2>
      <form className="form" autoComplete="off" onSubmit={(ev) => {
        ev.preventDefault();
        const n = name.trim();
        if (!n) return;
        commit((d) => swapExercise(d, id, n));
        useTrainUi.setState((s) => ({ open: { ...s.open, [id]: true } }));
        closeSheet();
      }}>
        <p className="hint">En vez de "{e.name}". Solo cambia la sesión de hoy: la rutina queda igual y el peso se guarda en el progreso del ejercicio que hiciste.</p>
        <div className="field">
          <label htmlFor="s-name">Ejercicio que hiciste en su lugar</label>
          <input id="s-name" list="all-ex" required placeholder="Ej: Press plano con mancuernas" value={name} onChange={(ev) => setName(ev.target.value)} />
          <datalist id="all-ex">{allExerciseNames(data).map((n) => <option key={n} value={n} />)}</datalist>
        </div>
        <div className="quick">{same.slice(0, 6).map((n) => <button key={n} type="button" onClick={() => setName(n)}>{n}</button>)}</div>
        <div className="btns"><button type="button" className="btn" onClick={closeSheet}>Cancelar</button><button type="submit" className="btn primary">Usar hoy</button></div>
      </form>
    </>
  );
}
