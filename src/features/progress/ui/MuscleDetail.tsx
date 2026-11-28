import { clock, fmtDate, MONTHS, parseKey, WEEKDAYS } from "@/core/lib/dates";
import { volLabel } from "@/core/lib/format";
import { keyOf } from "@/core/lib/text";
import { Panel, SetChips, Stat } from "@/core/ui/ui";
import { useData } from "@/data/store";
import { dayColor, dayShort, groupColor } from "@/features/workout/domain/queries";
import { weekInfo } from "@/features/workout/domain/week";
import { muscleWeekDetail, volumeClass } from "../domain/analytics";
import { setProgressUi, useProgressUi } from "./progressUi";

/** All sets of one muscle in a week, by day and exercise. */
export function MuscleDetail({ group }: { group: string }) {
  const data = useData((d) => d);
  const ago = useProgressUi((s) => s.muscleWeeksAgo);
  const today = clock.today();
  const w = muscleWeekDetail(data, group, ago, ago === 0 ? weekInfo(data, today) : null, today);
  const plannedSets = w.pending.reduce((a, p) => a + p.sets, 0);
  const range = "lun " + Number(w.mon.split("-")[2]) + " " + MONTHS[Number(w.mon.split("-")[1]) - 1].slice(0, 3).toLowerCase() + " – dom " + Number(w.sun.split("-")[2]) + " " + MONTHS[Number(w.sun.split("-")[1]) - 1].slice(0, 3).toLowerCase();
  return (
    <>
      <button className="link" type="button" onClick={() => { setProgressUi({ muscle: null }); window.scrollTo(0, 0); }}>‹ Progreso</button>
      <h1 className="view-title wide"><span className="group-dot big" style={{ background: groupColor(group) }} />{group}</h1>
      <Panel>
        <div className="panel-h">
          <button className="round" type="button" aria-label="Semana anterior" onClick={() => setProgressUi({ muscleWeeksAgo: ago + 1 })}>‹</button>
          <h2 className="wide num" style={{ fontSize: "1rem" }}>{ago === 0 ? "Esta semana" : ago === 1 ? "Semana pasada" : "Hace " + ago + " semanas"}<small className="hint" style={{ display: "block", fontWeight: 600 }}>{range}</small></h2>
          <button className="round" type="button" aria-label="Semana siguiente" disabled={ago === 0} onClick={() => setProgressUi({ muscleWeeksAgo: ago - 1 })}>›</button>
        </div>
        <div className="stats3">
          <div className="stat"><span>Series</span><b className={"wide num mval " + volumeClass(w.sets)} style={{ textAlign: "left" }}>{w.sets}</b>{plannedSets > 0 && <small className="dl">+{plannedSets} pendientes</small>}</div>
          <Stat label="Ejercicios" value={w.exercises} />
          <Stat label="Volumen" value={volLabel(w.vol)} sub="kg × reps" />
        </div>
        <p className="hint">Rango recomendado: 10–20 series por semana. <span className="key kup" /> mejor  <span className="key kdown" /> peor que la vez anterior del mismo día.</p>
      </Panel>
      {!w.byDate.length && <Panel><p className="lede">No hiciste series de {group.toLowerCase()} esta semana.</p></Panel>}
      {w.byDate.map(({ date, items }) => {
        const dt = parseKey(date), routine = [...new Set(items.map((i) => i.entry.day).filter(Boolean))];
        return (
          <Panel key={date}>
            <div className="panel-h">
              <h2 className="wide" style={{ fontSize: "1.05rem" }}>{WEEKDAYS[dt.getDay()]} {fmtDate(date)}</h2>
              <span className="hint num">{items.reduce((a, i) => a + i.entry.sets.length, 0)} series</span>
            </div>
            {routine.length > 0 && <p className="hint">Rutina del {routine.join(" y ").toLowerCase()}</p>}
            <div className="day-ex">
              {items.map(({ entry, prev }) => (
                <div key={entry.name} className="dex">
                  <button className="dex-h" type="button" onClick={() => { setProgressUi({ sel: keyOf(entry.name), day: entry.day || "all", muscle: null }); window.scrollTo(0, 0); }}>
                    {entry.day && <span className="daychip" style={{ ["--dc" as string]: dayColor(entry.day) }}>{dayShort(entry.day)}</span>}
                    <b className="dex-n">{entry.name}</b>
                    <span className="hint num">{entry.sets.length} series</span>
                  </button>
                  {entry.instead && <div className="dex-m"><span>en vez de {entry.instead}</span></div>}
                  <div className="dex-b"><SetChips sets={entry.sets} cmp={prev ? prev.sets : null} /></div>
                </div>
              ))}
            </div>
          </Panel>
        );
      })}
      {w.pending.length > 0 && (
        <Panel>
          <h2 className="wide" style={{ fontSize: "1.05rem" }}>Te falta esta semana</h2>
          {w.pending.map((p) => (
            <div key={p.day + p.name} className="pend-row">
              <span><b>{p.name}</b><small>{p.day}</small></span>
              <span className="num hint">{p.sets} series</span>
            </div>
          ))}
        </Panel>
      )}
    </>
  );
}
