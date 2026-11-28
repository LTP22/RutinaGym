import { fmtDate, WEEK } from "@/core/lib/dates";
import { fmt, thousands } from "@/core/lib/format";
import { LineChart, MultiLineChart } from "@/core/ui/charts";
import { ConfirmButton, Panel, SetChips, Stat } from "@/core/ui/ui";
import { commit, useData } from "@/data/store";
import { deleteEntry } from "@/features/workout/domain/historyCommands";
import { dayColor, dayShort } from "@/features/workout/domain/queries";
import type { HistoryEntry } from "@/features/workout/domain/types";
import { prList, sessionE1rm, sessionVol, stalled, suggestion } from "../domain/analytics";
import { setProgressUi, useProgressUi, type Metric } from "./progressUi";

const dayOf = (s: HistoryEntry) => s.day || "Sin día";

/** Progress of one exercise: next-session suggestion per day, chart, sessions. */
export function ExerciseDetail({ k }: { k: string }) {
  const data = useData((d) => d);
  const { day: day0, metric } = useProgressUi();
  const h = data.history[k], lastAll = h[h.length - 1];
  const days = [...new Set(h.map(dayOf))].sort((a, b) => { const ia = WEEK.indexOf(a), ib = WEEK.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  const day = day0 !== "all" && !days.includes(day0) ? "all" : day0;
  const multi = days.length > 1;
  const hs = day === "all" ? h : h.filter((s) => dayOf(s) === day);
  const last = hs[hs.length - 1];
  const best = Math.max(...hs.map((x) => x.kg)), bestE = Math.max(...hs.map(sessionE1rm));
  const metricOf = (s: HistoryEntry) => (metric === "kg" ? s.kg : metric === "e1rm" ? Math.round(sessionE1rm(s) * 10) / 10 : sessionVol(s));
  const axis = (v: number) => (metric === "vol" ? thousands(v) : fmt(Math.round(v * 2) / 2));
  const end = (v: number) => (metric === "vol" ? thousands(v) : fmt(v));
  const stalledDays = days.filter((d) => stalled(h.filter((s) => dayOf(s) === d)));
  const prDates = prList(h).map((s) => s.date);

  return (
    <>
      <button className="link" type="button" onClick={() => setProgressUi({ sel: null })}>‹ Progreso</button>
      <h1 className="view-title wide">{lastAll.name}</h1>
      {multi && (
        <>
          <div className="dayseg" role="tablist" aria-label="Ver por día">
            {["all", ...days].map((d) => (
              <button key={d} type="button" role="tab" aria-selected={day === d} style={d === "all" ? undefined : { ["--dc" as string]: dayColor(d) }} onClick={() => setProgressUi({ day: d })}>
                {d === "all" ? "Todos" : <span><i className="ddot" />{d}</span>}
              </button>
            ))}
          </div>
          {day === "all" && <p className="hint">Lo haces en {days.length} días distintos. Cada día tiene su propio progreso: el cansancio de ese día cambia cuánto levantas, así que compara cada día con sí mismo.</p>}
        </>
      )}
      <section className="panel next">
        <div className="eyebrow cond">Próxima sesión</div>
        {(day === "all" ? days : [day]).map((d) => {
          const hd = h.filter((s) => dayOf(s) === d);
          if (!hd.length) return null;
          const sug = suggestion(data, hd);
          return (
            <div key={d} className="next-row">
              {multi && <span className="daychip" style={{ ["--dc" as string]: dayColor(d) }}>{dayShort(d)}</span>}
              <div><b className="wide next-t">{sug.title}</b><p className="hint">{sug.text}</p></div>
            </div>
          );
        })}
      </section>
      <Panel>
        <div className="stats3">
          <Stat label="Último" value={fmt(last.kg) + " kg"} sub={fmtDate(last.date) + (multi ? " · " + dayShort(last.day) : "")} />
          <Stat label="Mejor peso" value={fmt(best) + " kg"} />
          <Stat label="1RM estimado" value={fmt(Math.round(bestE * 2) / 2) + " kg"} />
        </div>
        <div className="seg seg3">
          {([["kg", "Peso máx"], ["e1rm", "1RM est."], ["vol", "Volumen"]] as [Metric, string][]).map(([m, l]) => (
            <button key={m} type="button" aria-pressed={metric === m} onClick={() => setProgressUi({ metric: m })}>{l}</button>
          ))}
        </div>
        {hs.length > 1 || (day === "all" && multi) ? (
          <>
            {day === "all" && multi ? (
              <>
                <MultiLineChart series={days.map((d) => ({ name: d, color: dayColor(d), pts: h.filter((s) => dayOf(s) === d).slice(-12).map((s) => ({ date: s.date, v: metricOf(s) })) }))} label="Evolución por día" axis={axis} end={end} />
                <div className="legend">{days.map((d) => <span key={d} style={{ ["--dc" as string]: dayColor(d) }}><i className="ddot" />{d}</span>)}</div>
              </>
            ) : (
              <LineChart pts={hs.slice(-24).map((s) => ({ l: fmtDate(s.date), v: metricOf(s) }))} label="Evolución del ejercicio" axis={axis} end={end} />
            )}
            <p className="hint">{metric === "kg" ? "El peso más alto que usaste en cada sesión." : metric === "e1rm" ? "Fuerza estimada para 1 repetición. Sube aunque hagas más reps con el mismo peso, así que muestra mejor si progresas." : "Kilos × reps de todas las series: sube si haces más trabajo total."}</p>
          </>
        ) : (
          <p className="hint">Con dos sesiones o más de este día aparece el gráfico.</p>
        )}
        {stalledDays.length > 0 && <div className="note">Llevas 3 sesiones sin superar tu mejor peso{multi ? " del " + stalledDays.join(" y del ").toLowerCase() : ""}. Prueba bajar un 10% y volver a subir, cambiar el rango de reps o revisar el descanso y el sueño.</div>}
      </Panel>
      <Panel>
        <div className="panel-h"><h2 className="wide">Sesiones</h2><span className="hint"><span className="key kup" /> mejor  <span className="key kdown" /> peor que la anterior{multi ? " del mismo día" : ""}</span></div>
        <div className="sess-list">
          {[...hs].reverse().map((s) => {
            const d = dayOf(s);
            const prev = h.filter((x) => dayOf(x) === d && x.date < s.date).at(-1) || null;
            let trend: { c: string; t: string } | null = null;
            if (prev) {
              // coloured by total work (kg × reps): a heavier first set with fewer reps overall is not progress
              const diffKg = Math.round((s.kg - prev.kg) * 10) / 10, vNow = sessionVol(s), vPrev = sessionVol(prev), pct = vPrev ? Math.round(((vNow - vPrev) / vPrev) * 100) : 0;
              const rN = s.sets.reduce((a, x) => a + x[1], 0), rP = prev.sets.reduce((a, x) => a + x[1], 0);
              const parts: string[] = [];
              if (diffKg) parts.push((diffKg > 0 ? "+" : "") + fmt(diffKg) + " kg");
              if (pct) parts.push((pct > 0 ? "+" : "") + pct + "% trabajo");
              else if (rN !== rP) parts.push((rN > rP ? "+" : "") + (rN - rP) + " reps");
              const c = pct > 0 ? "up" : pct < 0 ? "down" : rN > rP ? "up" : rN < rP ? "down" : "";
              trend = { c, t: (c === "up" ? "▲ " : c === "down" ? "▼ " : "= ") + (parts.join(" · ") || "igual") };
            }
            return (
              <article key={s.date} className="sess">
                <div className="sess-h">
                  {multi && <span className="daychip" style={{ ["--dc" as string]: dayColor(d) }}>{dayShort(d)}</span>}
                  <b className="num">{fmtDate(s.date)}</b>
                  {prDates.includes(s.date) && <span className="tag">Récord</span>}
                  {trend ? <span className={"trend " + trend.c}>{trend.t}</span> : <span className="trend">primera vez</span>}
                  <ConfirmButton className="sess-del" label="Borrar" armedLabel="¿Seguro?" onConfirm={() => commit((dd) => deleteEntry(dd, k, s.date))} />
                </div>
                <SetChips sets={s.sets} cmp={prev ? prev.sets : null} />
                <small className="sess-f num">{(s.instead ? "En vez de " + s.instead + " · " : "") + "Volumen " + thousands(sessionVol(s)) + " kg"}</small>
              </article>
            );
          })}
        </div>
      </Panel>
    </>
  );
}
