import { addDays, clock, fmtDate, mondayOf, WEEKDAYS } from "@/core/lib/dates";
import { fmt, volLabel } from "@/core/lib/format";
import { BarChart } from "@/core/ui/charts";
import { TrophyIcon } from "@/core/ui/icons";
import { Panel } from "@/core/ui/ui";
import { useData } from "@/data/store";
import { BodyWeightPanel } from "@/features/body";
import { groupColor } from "@/features/workout/domain/queries";
import { weekInfo } from "@/features/workout/domain/week";
import { muscleWeek, prList, volumeClass, weekStats } from "../domain/analytics";
import { ExerciseDetail } from "./ExerciseDetail";
import { ExerciseList } from "./ExerciseList";
import { MuscleDetail } from "./MuscleDetail";
import { setProgressUi, useProgressUi } from "./progressUi";
import { SummaryPanel } from "./SummaryPanel";

export function ProgressView() {
  const { sel, summary, muscle } = useProgressUi();
  const exists = useData((d) => !!(sel && d.history[sel]?.length));
  if (sel && exists) return <ExerciseDetail k={sel} />;
  if (muscle) return <MuscleDetail group={muscle} />;
  if (summary)
    return (
      <>
        <button className="link" type="button" onClick={() => { setProgressUi({ summary: false }); window.scrollTo(0, 0); }}>‹ Progreso</button>
        <h1 className="view-title wide">Resumen</h1>
        <SummaryPanel full />
      </>
    );
  return (
    <>
      <h1 className="view-title wide">Progreso</h1>
      <SummaryPanel full={false} />
      <WeekPanel />
      <MusclePanel />
      <BodyWeightPanel />
      <RecordsPanel />
      <ExerciseList />
    </>
  );
}

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev) return <small className="dl">—</small>;
  const d = now - prev, pct = Math.round((d / prev) * 100);
  return <small className={"dl " + (d > 0 ? "up" : d < 0 ? "down" : "")}>{(d > 0 ? "▲ " : d < 0 ? "▼ " : "= ") + Math.abs(pct) + "%"}</small>;
}

/** This week vs last week up to the same weekday, and volume of the last 8 weeks. */
function WeekPanel() {
  const data = useData((d) => d);
  const today = clock.today(), ti = clock.todayIndex(), thisMon = mondayOf(today);
  const wNow = weekStats(data, thisMon), wPrev = weekStats(data, addDays(thisMon, -7), ti);
  const weeks = Array.from({ length: 8 }, (_, j) => {
    const m = addDays(thisMon, -7 * (7 - j));
    return { l: fmtDate(m).split(" ")[0] + "/" + Number(m.split("-")[1]), v: weekStats(data, m).vol };
  });
  return (
    <Panel>
      <div className="panel-h"><h2 className="wide">Esta semana</h2><span className="hint">{ti ? "vs lun–" + WEEKDAYS[(ti + 1) % 7].slice(0, 3).toLowerCase() + " pasado" : "vs lunes pasado"}</span></div>
      <div className="stats3">
        <div className="stat"><span>Días</span><b className="wide num">{wNow.days}</b><Delta now={wNow.days} prev={wPrev.days} /></div>
        <div className="stat"><span>Series</span><b className="wide num">{wNow.sets}</b><Delta now={wNow.sets} prev={wPrev.sets} /></div>
        <div className="stat"><span>Volumen</span><b className="wide num">{volLabel(wNow.vol)}</b><Delta now={wNow.vol} prev={wPrev.vol} /></div>
      </div>
      <div className="sub-h cond">Volumen por semana (kg × reps)</div>
      <BarChart bars={weeks} label="Volumen semanal de las últimas 8 semanas" fmtv={volLabel} />
    </Panel>
  );
}

/** Sets per muscle this week (Mon–Sun) + what the routine still plans; green band = 10–20 sets. */
function MusclePanel() {
  const data = useData((d) => d);
  const today = clock.today(), mon = mondayOf(today), sun = addDays(mon, 6);
  const rows = muscleWeek(data, weekInfo(data, today), today);
  const scale = Math.max(26, Math.max(0, ...rows.map((r) => r.done + r.planned)) + 2);
  return (
    <Panel>
      <div className="panel-h"><h2 className="wide">Series por músculo</h2><span className="hint num">lun {Number(mon.split("-")[2])} – dom {Number(sun.split("-")[2])}</span></div>
      <p className="hint">Lo que hiciste desde el lunes (toca un músculo para ver sus series). <span className="key k3" /> lo que te falta según tu rutina de esta semana. La franja verde es el rango recomendado: 10–20 series.</p>
      {rows.map(({ group, done: v, planned: p }) => (
        <button key={group} type="button" className="mrow mrow-btn" aria-label={group + ": " + v + " series esta semana, ver detalle"} onClick={() => { setProgressUi({ muscle: group, muscleWeeksAgo: 0 }); window.scrollTo(0, 0); }}>
          <span className="mname"><span className="group-dot" style={{ background: groupColor(group) }} />{group}</span>
          <div className="mtrack">
            <i className="band" style={{ left: (10 / scale) * 100 + "%", width: (10 / scale) * 100 + "%" }} />
            <span className={"mfill " + volumeClass(v)} style={{ width: Math.max((v / scale) * 100, v ? 3 : 0) + "%" }} />
            {p > 0 && <span className="mplan" style={{ left: (v / scale) * 100 + "%", width: (p / scale) * 100 + "%" }} />}
          </div>
          <b className={"num mval " + volumeClass(p ? v + p : v)}>{v}{p > 0 && <small>+{p}</small>}</b>
        </button>
      ))}
    </Panel>
  );
}

function RecordsPanel() {
  const history = useData((d) => d.history);
  const since = addDays(clock.today(), -30);
  const prs = Object.keys(history).flatMap((k) => prList(history[k]).filter((s) => s.date >= since).map((s) => ({ k, s })));
  prs.sort((a, b) => (a.s.date < b.s.date ? 1 : -1));
  if (!prs.length) return null;
  return (
    <Panel>
      <div className="panel-h"><h2 className="wide">Récords</h2><span className="hint">últimos 30 días</span></div>
      <div className="ex-list">
        {prs.slice(0, 6).map((p) => (
          <button key={p.k + p.s.date} className="pr-row" type="button" onClick={() => { setProgressUi({ sel: p.k, day: "all" }); window.scrollTo(0, 0); }}>
            <span className="pr-ico"><TrophyIcon /></span>
            <span><b>{p.s.name}</b><small>{fmtDate(p.s.date)}</small></span>
            <b className="wide num">{fmt(p.s.kg)} kg</b>
          </button>
        ))}
      </div>
    </Panel>
  );
}
