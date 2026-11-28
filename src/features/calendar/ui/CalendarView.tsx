import { useRef, useState } from "react";
import { clock, keyFromParts, MONTHS, parseKey, WEEKDAYS } from "@/core/lib/dates";
import { fmt, volLabel } from "@/core/lib/format";
import { keyOf } from "@/core/lib/text";
import { ChevIcon } from "@/core/ui/icons";
import { openSheet } from "@/core/ui/sheet";
import { Panel, SetChips, Stat } from "@/core/ui/ui";
import { useData } from "@/data/store";
import type { AppData } from "@/data/schema";
import { sessionVol } from "@/features/progress/domain/analytics";
import { openExerciseProgress } from "@/features/progress/ui/progressUi";
import { entriesByDate, groupColor, groupOfEntry, hist } from "@/features/workout/domain/queries";
import type { HistoryEntry } from "@/features/workout/domain/types";
import { PastSessionSheet } from "./PastSessionSheet";

export function CalendarView() {
  const data = useData((d) => d);
  const now = clock.now(), today = clock.today();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState<string | null>(today);
  const [anim, setAnim] = useState<string | null>(null);
  const map = entriesByDate(data);
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  let trained = 0, sets = 0, vol = 0;
  for (let d = 1; d <= days; d++) {
    const l = map[keyFromParts(ym.y, ym.m, d)];
    if (l) { trained++; for (const s of l) { sets += s.sets.length; vol += sessionVol(s); } }
  }
  const nextDisabled = ym.y > now.getFullYear() || (ym.y === now.getFullYear() && ym.m >= now.getMonth());
  const shift = (dir: 1 | -1) => {
    if (dir > 0 && nextDisabled) return;
    let { y, m } = ym;
    m += dir;
    if (m > 11) { m = 0; y++; }
    if (m < 0) { m = 11; y--; }
    setYm({ y, m });
    setSel(null);
    setAnim(dir > 0 ? "slide-l" : "slide-r");
  };
  const touch = useRef<{ x: number; y: number } | null>(null);
  const first = (new Date(ym.y, ym.m, 1).getDay() + 6) % 7;

  return (
    <>
      <h1 className="view-title wide">Calendario</h1>
      <section className="panel cal-wrap"
        onTouchStart={(ev) => { const t = ev.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; }}
        onTouchEnd={(ev) => {
          if (!touch.current) return;
          const t = ev.changedTouches[0], dx = t.clientX - touch.current.x, dy = t.clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) shift(dx < 0 ? 1 : -1);
        }}>
        <div className="panel-h">
          <button className="round" type="button" aria-label="Mes anterior" onClick={() => shift(-1)}>‹</button>
          <h2 className="wide">{MONTHS[ym.m]} {ym.y}</h2>
          <button className="round" type="button" aria-label="Mes siguiente" disabled={nextDisabled} onClick={() => shift(1)}>›</button>
        </div>
        <div className="stats3">
          <Stat label="Días" value={trained} />
          <Stat label="Series" value={sets} />
          <Stat label="Volumen" value={volLabel(vol)} />
        </div>
        <div key={ym.y * 12 + ym.m} className={"cal" + (anim ? " " + anim : "")}>
          {["L", "M", "M", "J", "V", "S", "D"].map((x, i) => <div key={"h" + i} className="dow cond">{x}</div>)}
          {Array.from({ length: first }, (_, i) => <div key={"e" + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const dd = i + 1, k = keyFromParts(ym.y, ym.m, dd), l = map[k];
            return (
              <button key={k} type="button" className={((l ? "trained " : "") + (k === today ? "today" : "")).trim() || undefined} aria-pressed={k === sel}
                aria-label={dd + " de " + MONTHS[ym.m] + (l ? ", entrenado" : "")} disabled={k > today} onClick={() => { setSel(k); setAnim(null); }}>
                {dd}
              </button>
            );
          })}
        </div>
        <div className="swipe-hint">Desliza a los costados para cambiar de mes</div>
      </section>
      {sel && <DayDetail data={data} date={sel} list={map[sel]} />}
    </>
  );
}

function DayDetail({ data, date, list }: { data: AppData; date: string; list?: HistoryEntry[] }) {
  const today = clock.today(), dt = parseKey(date), p = date.split("-");
  const routine = list ? [...new Set(list.map((s) => s.day).filter(Boolean))] : [];
  const reg = date < today
    ? <button className="add" type="button" onClick={() => openSheet(<PastSessionSheet date={date} entry={null} />)}>{list ? "+ Registrar otro ejercicio este día" : "+ Registrar un ejercicio este día"}</button>
    : <p className="hint">Para registrar lo de hoy usa Entrenar.</p>;
  return (
    <Panel>
      <h2 className="wide">{WEEKDAYS[dt.getDay()]} {Number(p[2])} de {MONTHS[Number(p[1]) - 1].toLowerCase()}</h2>
      {routine.length > 0 && <p className="lede">Rutina del {routine.join(" y ").toLowerCase()}</p>}
      {!list ? <p className="lede">{date === today ? "Hoy todavía no marcaste series." : "No hay series registradas este día."}</p> : <DayExercises data={data} list={list} />}
      {reg}
    </Panel>
  );
}

function DayExercises({ data, list }: { data: AppData; list: HistoryEntry[] }) {
  const today = clock.today();
  let totSets = 0, totVol = 0, totReps = 0;
  for (const s of list) { totSets += s.sets.length; for (const x of s.sets) { totVol += x[0] * x[1]; totReps += x[1]; } }
  // in the order of the routine
  const orderOf = (s: HistoryEntry) => {
    const k = keyOf(s.instead || s.name);
    let best = 999;
    for (const d of data.days) if (d.name === s.day) d.ex.forEach((e, i) => { if (keyOf(e.name) === k && i < best) best = i; });
    return best;
  };
  const sorted = [...list].sort((a, b) => orderOf(a) - orderOf(b));
  const anyPrev = sorted.some((s) => hist(data, s.name).some((x) => x.date < s.date && (!s.day || x.day === s.day)));
  return (
    <>
      <div className="stats3">
        <Stat label="Ejercicios" value={list.length} />
        <Stat label="Series" value={totSets} sub={totReps + " reps"} subClass="num" />
        <Stat label="Volumen" value={volLabel(totVol)} sub="kg × reps" />
      </div>
      {anyPrev && <p className="hint"><span className="key kup" /> mejor  <span className="key kdown" /> peor que la vez anterior del mismo día · % = cambio de trabajo total</p>}
      <div className="day-ex">
        {sorted.map((s) => {
          const d = s.day || "";
          const prevs = hist(data, s.name).filter((x) => x.date < s.date && (!d || x.day === d));
          const prev = prevs[prevs.length - 1] || null;
          let trend: { c: string; t: string } | null = null;
          if (prev) {
            const vN = sessionVol(s), vP = sessionVol(prev), pct = vP ? Math.round(((vN - vP) / vP) * 100) : 0;
            trend = pct > 0 ? { c: "up", t: "▲ " + pct + "%" } : pct < 0 ? { c: "down", t: "▼ " + Math.abs(pct) + "%" } : { c: "", t: "= igual" };
          }
          const g = s.group || groupOfEntry(data, s);
          return (
            <div key={s.name + s.date} className="dex">
              <button className="dex-h" type="button" aria-label={s.name + ", ver progreso"} onClick={() => openExerciseProgress(keyOf(s.name), d)}>
                <span className="group-dot" style={{ background: groupColor(g) }} />
                <b className="dex-n">{s.name}</b>
                {trend && <span className={"trend " + trend.c}>{trend.t}</span>}
                <span className="dex-go"><ChevIcon /></span>
              </button>
              <div className="dex-m">
                <span>{g}</span>
                <span className="num">{s.sets.length + (s.sets.length === 1 ? " serie" : " series")}</span>
                <span className="num">máx {fmt(s.kg)} kg</span>
                {s.instead && <span>en vez de {s.instead}</span>}
              </div>
              <div className="dex-b">
                <SetChips sets={s.sets} cmp={prev ? prev.sets : null} />
                {s.date !== today && <button className="dex-edit" type="button" aria-label={"Editar " + s.name} onClick={() => openSheet(<PastSessionSheet date={s.date} entry={s} />)}>Editar</button>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
