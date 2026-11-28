import { useState } from "react";
import { clock, fmtDate } from "@/core/lib/dates";
import { fmt, num } from "@/core/lib/format";
import { LineChart } from "@/core/ui/charts";
import { toast } from "@/core/ui/toast";
import { Panel, Stat } from "@/core/ui/ui";
import { commit, useData } from "@/data/store";
import { avg7, bodyStats, saveBodyWeight } from "../domain/body";

export function BodyWeightPanel() {
  const body = useData((d) => d.body);
  const today = clock.today(), todayB = body.find((b) => b.d === today);
  const [text, setText] = useState(todayB ? fmt(todayB.kg) : "");
  const save = () => {
    const ok = commit((d) => saveBodyWeight(d, num(text)));
    toast(ok ? "Peso guardado" : "Escribe un peso válido en kg");
  };
  const st = bodyStats(body);
  return (
    <Panel>
      <div className="panel-h"><h2 className="wide">Peso corporal</h2><span className="hint">pésate en ayunas</span></div>
      <div className="inline-form">
        <input className="search num" inputMode="decimal" placeholder="Tu peso de hoy (kg)" aria-label="Peso corporal de hoy en kg" value={text}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
        <button className="btn primary" type="button" onClick={save}>{todayB ? "Actualizar" : "Guardar"}</button>
      </div>
      {!st ? (
        <p className="hint">Anota tu peso cada mañana. La app calcula el promedio de 7 días, que es el número que importa: el peso diario sube y baja por agua y sodio.</p>
      ) : (
        <>
          <div className="stats3">
            <Stat label="Último" value={fmt(st.last)} />
            <Stat label="Promedio 7 días" value={fmt(Math.round(st.avg * 10) / 10)} />
            <div className="stat"><span>Cambio semanal</span><b className={"wide num" + (st.weekly !== null && st.weekly < 0 ? " up" : "")}>{st.weekly === null ? "—" : (st.weekly > 0 ? "+" : "") + fmt(st.weekly)}</b></div>
          </div>
          {body.length > 1 && (
            <>
              <LineChart pts={body.slice(-60).map((b) => ({ l: fmtDate(b.d), v: b.kg, v2: Math.round(avg7(body, body.indexOf(b)) * 10) / 10 }))}
                label="Peso corporal y promedio de 7 días" axis={(v) => fmt(Math.round(v * 10) / 10)} end={(v) => fmt(v)} area={false} thin />
              <p className="hint"><span className="key k1" /> peso diario   <span className="key k2" /> promedio 7 días</p>
            </>
          )}
          {st.advice && <div className="note">{st.advice}</div>}
        </>
      )}
    </Panel>
  );
}
