import { useLayoutEffect } from "react";
import { clock, MONTHS, WEEKDAYS } from "@/core/lib/dates";
import { num, thousands } from "@/core/lib/format";
import { TrophyIcon } from "@/core/ui/icons";
import { Ring } from "@/core/ui/Ring";
import { openSheet } from "@/core/ui/sheet";
import { toast } from "@/core/ui/toast";
import { commit, useData } from "@/data/store";
import type { AppData } from "@/data/schema";
import { pickToday, reorderActive, setOff } from "../domain/commands";
import { isDone, logFor, performed } from "../domain/log";
import { activeOf, bestBefore, groupNames } from "../domain/queries";
import { setSkip, weekInfo, type WeekInfo } from "../domain/week";
import { ExerciseCard } from "./ExerciseCard";
import { AddExerciseSheet } from "./sheets/AddExerciseSheet";
import { restoreAnchor, setCurrentDay, useTrainUi } from "./trainUi";
import { useHoldToReorder } from "./useHoldToReorder";

export function TrainView() {
  const data = useData((d) => d);
  const current = useTrainUi((s) => s.current);
  const open = useTrainUi((s) => s.open);
  const today = clock.today(), todayIdx = clock.todayIndex();
  const day = data.days[current];
  const active = activeOf(day, today);

  // make sure every exercise on screen has today's log (prefilled from last time) before painting
  useLayoutEffect(() => {
    commit((d) => activeOf(d.days[current]).forEach((e) => logFor(d, e)), { save: false });
  }, [current, data]);
  useLayoutEffect(restoreAnchor);

  const holdRef = useHoldToReorder((from, to) => commit((d) => reorderActive(d, current, from, to)));
  const wk = weekInfo(data, today);
  const pick = (i: number, msg?: string) => {
    commit((d) => pickToday(d, i));
    setCurrentDay(i);
    window.scrollTo(0, 0);
    if (msg) toast(msg);
  };

  // open the first unfinished exercise, unless the user already chose which one is open
  let autoOpenId: string | null = null;
  if (!active.some((e) => open[e.id] === true)) autoOpenId = active.find((e) => !isDone(e, today))?.id ?? null;
  const offList = day.ex.filter((e) => e.off);

  return (
    <>
      <DayStrip data={data} wk={wk} current={current} />
      <Hero data={data} dayIdx={current} />
      <PendingPanel data={data} wk={wk} current={current} onPick={pick} />
      {current === todayIdx && !active.length && <ExtraDayPanel data={data} wk={wk} current={current} onPick={pick} />}
      {current !== todayIdx && active.length > 0 && <DayStatusCard data={data} wk={wk} current={current} onPick={pick} />}
      <div className="list">
        {active.map((e, i) => (
          <ExerciseCard key={e.id} e={e} index={i} open={open[e.id] !== undefined ? open[e.id] : e.id === autoOpenId} dayName={day.name} dayIdx={current} holdRef={holdRef} />
        ))}
      </div>
      {offList.length > 0 && (
        <>
          <div className="sect-h cond">Desactivados ({offList.length})</div>
          <div className="list">
            {offList.map((e) => (
              <div key={e.id} className="off-row">
                <span>{e.name}<small>{(e.group || "") + " · " + (e.sets || "–") + " × " + (e.reps || "–")}</small></span>
                <button className="chip-btn" type="button" onClick={() => { commit((d) => setOff(d, e.id, false)); toast("Ejercicio activado"); }}>Activar</button>
              </div>
            ))}
          </div>
        </>
      )}
      <button className="add" type="button" onClick={() => openSheet(<AddExerciseSheet dayIdx={current} />)}>+ Agregar ejercicio</button>
    </>
  );
}

function DayStrip({ data, wk, current }: { data: AppData; wk: WeekInfo; current: number }) {
  const todayIdx = clock.todayIndex();
  return (
    <div className="days" role="tablist" aria-label="Días de la semana">
      {data.days.map((d, i) => {
        const n = activeOf(d).length, did = !!wk.did[d.name], pg = wk.prog[d.name];
        const skip = !did && wk.skipped.includes(d.name);
        const partial = !did && !skip && pg && pg.n > 0;
        return (
          <button key={d.id} type="button" role="tab" aria-selected={i === current}
            className={"day" + (n ? "" : " free") + (i === todayIdx ? " is-today" : "") + (did ? " did" : "") + (partial ? " part" : "") + (skip ? " skip" : "")}
            aria-label={d.name + (did ? ", hecho esta semana" : skip ? ", no fuiste" : partial ? `, ${pg.n} de ${pg.total} ejercicios` : "")}
            onClick={() => { setCurrentDay(i); window.scrollTo(0, 0); }}>
            <span className="d cond">{d.name.slice(0, 3)}</span>
            <span className="c num">{did ? "✓" : skip ? "no fui" : partial ? pg.n + "/" + pg.total : n ? n + " ej" : "libre"}</span>
          </button>
        );
      })}
    </div>
  );
}

function Hero({ data, dayIdx }: { data: AppData; dayIdx: number }) {
  const today = clock.today(), day = data.days[dayIdx], active = activeOf(day, today);
  let total = 0, done = 0, vol = 0, prs = 0;
  for (const e of active) {
    if (!e.log || e.log.date !== today) continue;
    const best = bestBefore(data, performed(e, today), today);
    for (const s of e.log.sets) {
      total++;
      if (s.done) { done++; vol += (num(s.kg) || 0) * (num(s.reps) || 0); if (best !== null && (num(s.kg) ?? 0) > best) prs++; }
    }
  }
  const groups = groupNames(active), d0 = clock.now();
  const eyebrow = dayIdx === clock.todayIndex() ? "Hoy · " + d0.getDate() + " " + MONTHS[d0.getMonth()].slice(0, 3).toLowerCase() : "Rutina del " + day.name.toLowerCase();
  const pct = total ? done / total : 0;
  return (
    <section className="hero">
      <div>
        <div className="eyebrow cond">{eyebrow}</div>
        <h1 className="wide">{groups.length ? groups.join(" · ") : "Día libre"}</h1>
      </div>
      {active.length ? (
        <>
          <div className="hero-row">
            <div className={"ring" + (pct >= 1 ? " full" : "")}>
              <Ring pct={pct} size={104} stroke={10} />
              <div className="ring-c"><b className="wide num">{Math.round(pct * 100)}%</b><span className="cond">completado</span></div>
            </div>
            <div className="kpis">
              <div className="kpi"><span>Series</span><b className="wide num">{done}/{total}</b></div>
              <div className="kpi"><span>Volumen</span><b className="wide num">{thousands(vol)} kg</b></div>
              <div className="kpi"><span>Récords</span><b className={"wide num" + (prs ? " gold" : "")}>{prs}</b></div>
            </div>
          </div>
          {total > 0 && done === total && <div className="done-banner"><TrophyIcon width={22} height={22} /><span>Sesión completa. Buen trabajo.</span></div>}
        </>
      ) : (
        <p className="lede">Hoy toca descanso o pádel. Si quieres entrenar igual, agrega ejercicios abajo.</p>
      )}
    </section>
  );
}

type PanelProps = { data: AppData; wk: WeekInfo; current: number; onPick: (i: number, msg?: string) => void };

/** Missed days this week: offer to do them today. */
function PendingPanel({ data, wk, current, onPick }: PanelProps) {
  const todayIdx = clock.todayIndex();
  const pend = wk.pending.filter((i) => i !== current);
  if (!pend.length || !(current === todayIdx || !activeOf(data.days[current]).length)) return null;
  return (
    <section className="panel pending">
      <div className="eyebrow cond">Te quedó pendiente esta semana</div>
      <p className="lede">¿Lo recuperas hoy? Las series quedan registradas con la fecha de hoy.</p>
      {pend.map((i) => {
        const d = data.days[i], pg = wk.prog[d.name];
        return (
          <div key={d.id} className="pend-row">
            <span><b>{d.name}</b><small>{groupNames(activeOf(d)).join(" · ") + (pg && pg.n ? " · hiciste " + pg.n + " de " + pg.total : "")}</small></span>
            <span className="pend-act">
              <button className="link muted" type="button" aria-label={"Saltar " + d.name + " esta semana"} onClick={() => { commit((x) => setSkip(x, d.name, true)); toast(d.name + ": salteado esta semana"); }}>No voy</button>
              <button className="chip-btn" type="button" onClick={() => onPick(i, "Hoy entrenas la rutina del " + d.name.toLowerCase())}>Hacerlo hoy</button>
            </span>
          </div>
        );
      })}
      <p className="hint">Un día cuenta como hecho cuando marcas al menos una serie en más de la mitad de sus ejercicios. «No voy» lo saca de pendientes solo por esta semana.</p>
    </section>
  );
}

/** Free day: train any routine as an extra session. */
function ExtraDayPanel({ data, wk, current, onPick }: PanelProps) {
  const todayIdx = clock.todayIndex();
  return (
    <section className="panel">
      <div className="eyebrow cond">Día extra</div>
      <p className="lede">Hoy no tienes rutina. Si quieres entrenar igual, elige qué hacer:</p>
      {data.days.map((d, i) =>
        i === todayIdx || !activeOf(d).length || wk.pending.includes(i) ? null : (
          <button key={d.id} className="pend-row" type="button" onClick={() => onPick(i, "Día extra: rutina del " + d.name.toLowerCase())}>
            <span><b>{d.name}</b><small>{groupNames(activeOf(d)).join(" · ") + (wk.did[d.name] ? " · ya hecho esta semana" : "")}</small></span>
            <span className="chip-btn">Entrenar</span>
          </button>
        ),
      )}
      <p className="hint">O arma una sesión propia con «+ Agregar ejercicio» abajo: lo que agregues queda en tu {data.days[current].name.toLowerCase()}.</p>
    </section>
  );
}

/** One clear status card when looking at a day other than today. */
function DayStatusCard({ data, wk, current, onPick }: PanelProps) {
  const today = clock.today(), todayIdx = clock.todayIndex(), day = data.days[current], dnow = clock.now();
  const hoy = WEEKDAYS[dnow.getDay()].toLowerCase() + " " + dnow.getDate();
  const isPicked = data.todayPick?.date === today && data.todayPick.idx === current;
  const dayDone = !!wk.did[day.name], isSkipped = wk.skipped.includes(day.name) && !dayDone, isPast = current < todayIdx;
  const skip = (on: boolean) => commit((d) => setSkip(d, day.name, on));
  let title: string, text: string;
  let btns: React.ReactNode;
  if (isPicked) {
    title = "Hoy entrenas el " + day.name.toLowerCase();
    text = "Lo que marques se guarda en el " + hoy + ".";
    btns = <button className="btn" type="button" onClick={() => { commit((d) => pickToday(d, null)); setCurrentDay(todayIdx); }}>Cancelar</button>;
  } else if (isSkipped) {
    title = "No fuiste el " + day.name.toLowerCase();
    text = "Lo salteaste esta semana, así que no aparece como pendiente.";
    btns = <>
      <button className="btn" type="button" onClick={() => skip(false)}>Deshacer</button>
      <button className="btn primary" type="button" onClick={() => { skip(false); onPick(current); }}>Entrenarlo hoy</button>
    </>;
  } else if (dayDone) {
    title = day.name + ": hecho esta semana ✓";
    text = "Si quieres repetirlo hoy como día extra, se guarda en el " + hoy + ".";
    btns = <button className="btn primary" type="button" onClick={() => onPick(current)}>Repetir hoy</button>;
  } else if (isPast && wk.pending.includes(current)) {
    title = day.name + ": pendiente";
    text = "Todavía no lo hiciste esta semana. Puedes entrenarlo hoy (se guarda en el " + hoy + ") o marcar que no fuiste.";
    btns = <>
      <button className="btn" type="button" onClick={() => { skip(true); toast(day.name + ": salteado esta semana"); }}>No fui</button>
      <button className="btn primary" type="button" onClick={() => onPick(current)}>Entrenarlo hoy</button>
    </>;
  } else {
    title = isPast ? "Rutina del " + day.name.toLowerCase() : "Vista previa del " + day.name.toLowerCase();
    text = (isPast ? "" : "Le toca más adelante en la semana. ") + "Si quieres hacerlo hoy, se guarda en el " + hoy + ".";
    btns = <button className="btn primary" type="button" onClick={() => onPick(current)}>Entrenarlo hoy</button>;
  }
  return (
    <section className={"day-card" + (isPicked ? " on" : "")}>
      <b className="wide">{title}</b>
      <p className="hint">{text}</p>
      <div className="btns">{btns}</div>
    </section>
  );
}
