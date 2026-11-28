import { fmtDate, WEEK } from "@/core/lib/dates";
import { fmt } from "@/core/lib/format";
import { keyOf } from "@/core/lib/text";
import { Sparkline } from "@/core/ui/charts";
import { ChartIcon } from "@/core/ui/icons";
import { ChipRow, Panel } from "@/core/ui/ui";
import { useData } from "@/data/store";
import { dayColor, GROUP_COLORS, groupColor, groupOfEntry, isAssisted } from "@/features/workout/domain/queries";
import { stalled } from "../domain/analytics";
import { setProgressUi, useProgressUi } from "./progressUi";

/** Every exercise with history: search, filter by routine day and muscle. */
export function ExerciseList() {
  const data = useData((d) => d);
  const { query, fDay: fDay0, fGroup: fGroup0 } = useProgressUi();
  const keys = Object.keys(data.history).filter((k) => data.history[k].length);
  if (!keys.length)
    return (
      <Panel>
        <h2 className="wide">Ejercicios</h2>
        <div className="empty"><ChartIcon /><b>Todavía no hay registros</b><span>Marca series con ✓ en Entrenar: acá vas a ver el peso de cada ejercicio, tus récords y qué peso usar la próxima vez.</span></div>
      </Panel>
    );
  const days: string[] = [], groups: string[] = [];
  for (const k of keys) {
    for (const x of data.history[k]) if (x.day && !days.includes(x.day)) days.push(x.day);
    const g = groupOfEntry(data, data.history[k].at(-1)!);
    if (!groups.includes(g)) groups.push(g);
  }
  days.sort((a, b) => WEEK.indexOf(a) - WEEK.indexOf(b));
  const order = Object.keys(GROUP_COLORS), oi = (g: string) => (order.includes(g) ? order.indexOf(g) : 99);
  groups.sort((a, b) => oi(a) - oi(b));
  const fDay = days.includes(fDay0) ? fDay0 : "all", fGroup = groups.includes(fGroup0) ? fGroup0 : "all";
  const q = keyOf(query);
  const shown = keys
    .filter((k) => {
      const h = data.history[k];
      if (q && !k.includes(q)) return false;
      if (fGroup !== "all" && groupOfEntry(data, h.at(-1)!) !== fGroup) return false;
      if (fDay !== "all" && !h.some((x) => x.day === fDay)) return false;
      return true;
    })
    .sort((a, b) => (data.history[a].at(-1)!.date < data.history[b].at(-1)!.date ? 1 : -1));
  return (
    <Panel>
      <h2 className="wide">Ejercicios</h2>
      <input className="search" type="search" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio" value={query} onChange={(e) => setProgressUi({ query: e.target.value })} />
      <div className="fwrap">
        {days.length > 1 && <ChipRow label="Día" allLabel="Todos los días" items={days} value={fDay} color={dayColor} onChange={(v) => setProgressUi({ fDay: v })} />}
        {groups.length > 1 && <ChipRow label="Músculo" allLabel="Todos los músculos" items={groups} value={fGroup} color={groupColor} onChange={(v) => setProgressUi({ fGroup: v })} />}
      </div>
      <div className="ex-list">
        {shown.map((k) => {
          let h = data.history[k];
          if (fDay !== "all") h = h.filter((x) => x.day === fDay); // that day's own progress
          const last = h[h.length - 1], diff = Math.round((last.kg - h[0].kg) * 10) / 10;
          const dl = [...new Set(h.map((x) => x.day || ""))];
          const st = dl.some((d) => stalled(h.filter((x) => (x.day || "") === d)));
          const better = isAssisted(last.name) ? diff < 0 : diff > 0, worse = isAssisted(last.name) ? diff > 0 : diff < 0;
          return (
            <button key={k} className="ex-row" type="button" onClick={() => { setProgressUi({ sel: k, day: fDay }); window.scrollTo(0, 0); }}>
              <span><b>{last.name}</b><small>{h.length + (h.length === 1 ? " sesión" : " sesiones") + " · " + fmtDate(last.date)}</small>{st && <span className="tag warn">Estancado</span>}</span>
              <Sparkline values={h.map((x) => x.kg)} />
              <span className="val">
                <b className="wide num">{fmt(last.kg)} kg</b>
                <small className={better ? "up" : worse ? "down" : undefined}>{h.length < 2 ? "1ª vez" : diff ? (diff > 0 ? "+" : "−") + fmt(Math.abs(diff)) + " kg" : "igual"}</small>
              </span>
            </button>
          );
        })}
        {!shown.length && <p className="hint">{q ? "No hay ejercicios con ese nombre." : "No hay ejercicios con ese filtro."}</p>}
      </div>
    </Panel>
  );
}
