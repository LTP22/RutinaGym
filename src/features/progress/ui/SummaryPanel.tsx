import { clock } from "@/core/lib/dates";
import { fmt } from "@/core/lib/format";
import { Panel } from "@/core/ui/ui";
import { useData } from "@/data/store";
import { dayColor, dayShort, groupColor } from "@/features/workout/domain/queries";
import { changeText, fatigueInsights, groupTrends, summaryLines, verdictOf, type SummaryLine } from "../domain/analytics";
import { setProgressUi } from "./progressUi";

/** "How am I doing": compact card in Progreso, full screen when `full`. */
export function SummaryPanel({ full }: { full: boolean }) {
  const data = useData((d) => d);
  const lines = summaryLines(data, clock.today());
  if (lines.length < 3)
    return (
      <Panel className={"sum" + (full ? "" : " sum-mini")}>
        <div className="eyebrow cond">Resumen</div>
        <p className="lede">Cuando repitas cada ejercicio al menos dos veces el mismo día de rutina, acá vas a ver si estás mejorando, estable o bajando.</p>
      </Panel>
    );
  const up = lines.filter((l) => l.c.dir > 0), down = lines.filter((l) => l.c.dir < 0), flat = lines.filter((l) => l.c.dir === 0);
  const verdict = verdictOf(lines), pc = (a: unknown[]) => (a.length / lines.length) * 100 + "%";
  const open = (k: string, day: string) => { setProgressUi({ sel: k, day: day || "all", summary: false }); window.scrollTo(0, 0); };
  const row = (l: SummaryLine, extra: string) => (
    <button key={l.k + l.day} className="sum-row" type="button" onClick={() => open(l.k, l.day)}>
      {l.day ? <span className="daychip" style={{ ["--dc" as string]: dayColor(l.day) }}>{dayShort(l.day)}</span> : <span />}
      <span className="sr-t"><b>{l.name}</b><small className="num">{extra}</small></span>
      <b className={"num trend " + (l.c.dir > 0 ? "up" : l.c.dir < 0 ? "down" : "")}>{changeText(l.c)}</b>
    </button>
  );
  const setsTxt = (s: SummaryLine["now"]) => s.sets.map((x) => fmt(x[0]) + "×" + x[1]).join(" ");
  const st = lines.filter((l) => l.stalled), fat = fatigueInsights(data);
  return (
    <Panel className={"sum" + (full ? "" : " sum-mini")}>
      <div className="sum-head">
        <div><div className="eyebrow cond">Resumen</div><b className={"wide sum-t " + verdict.c}>{verdict.t}</b></div>
        <span className="sum-n num">{lines.length} ejercicios</span>
      </div>
      <p className="hint">{full ? verdict.s + " Se compara la última vez de cada ejercicio con la vez anterior del mismo día de rutina." : verdict.s}</p>
      <div className="sum-bar" aria-hidden="true"><span className="u" style={{ width: pc(up) }} /><span className="f" style={{ width: pc(flat) }} /><span className="d" style={{ width: pc(down) }} /></div>
      <div className="sum-legend num">
        <span className="u"><i />{up.length} mejoraron</span><span className="f"><i />{flat.length} iguales</span><span className="d"><i />{down.length} bajaron</span>
      </div>
      {!full ? (
        <button className="sum-more" type="button" onClick={() => { setProgressUi({ summary: true }); window.scrollTo(0, 0); }}>
          <span>Ver resumen completo</span><span className="chev">›</span>
        </button>
      ) : (
        <>
          <div className="sub-h cond">Por músculo</div>
          <div className="sum-groups">
            {groupTrends(lines).map((g) => (
              <div key={g.group} className="sg">
                <span className="sg-n"><span className="group-dot" style={{ background: groupColor(g.group) }} />{g.group}</span>
                <span className="sg-c num">{[g.up ? g.up + " mejor" : "", g.flat ? g.flat + " igual" : "", g.down ? g.down + " peor" : ""].filter(Boolean).join(" · ")}</span>
                <b className={"num trend " + (g.dir > 0 ? "up" : g.dir < 0 ? "down" : "")}>{g.dir > 0 ? "Mejora" : g.dir < 0 ? "Baja" : "Igual"}</b>
              </div>
            ))}
          </div>
          {up.length > 0 && <><div className="sub-h cond">Mejorando</div>{[...up].sort((a, b) => b.c.pct - a.c.pct).slice(0, 4).map((l) => row(l, "Antes " + setsTxt(l.prev) + " · ahora " + setsTxt(l.now)))}</>}
          {down.length > 0 && <><div className="sub-h cond">Bajando</div>{[...down].sort((a, b) => a.c.pct - b.c.pct).map((l) => row(l, "Antes " + setsTxt(l.prev) + " · ahora " + setsTxt(l.now)))}</>}
          {st.length > 0 && <><div className="sub-h cond">Estancados (3 sesiones sin superar tu mejor peso)</div>
            {st.map((l) => row(l, "Mejor: " + fmt(Math.max(...data.history[l.k].filter((s) => (s.day || "") === l.day).map((s) => s.kg))) + " kg · " + l.n + " sesiones"))}</>}
          {fat.length > 0 && (
            <>
              <div className="sub-h cond">Cansancio según el día</div>
              {fat.slice(0, 3).map((f) => (
                <button key={f.k} className="sum-row" type="button" onClick={() => open(f.k, "")}>
                  <span className="daychip" style={{ ["--dc" as string]: dayColor(f.weak) }}>{dayShort(f.weak)}</span>
                  <span className="sr-t"><b>{f.name}</b><small>El {f.weak.toLowerCase()} rindes {f.gap}% menos que el {f.strong.toLowerCase()}. Es cansancio de ese día, no que empeoraste: compara cada día consigo mismo.</small></span>
                  <span />
                </button>
              ))}
            </>
          )}
          <p className="hint">El % es cuánto cambió la fuerza de tu mejor serie (peso y reps juntos). Toca un ejercicio para ver su progreso. En las máquinas asistidas, usar menos ayuda cuenta como mejora.</p>
        </>
      )}
    </Panel>
  );
}
