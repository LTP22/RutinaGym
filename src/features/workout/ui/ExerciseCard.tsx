import { useRef } from "react";
import { clock, fmtDate } from "@/core/lib/dates";
import { blurActiveInput } from "@/core/lib/dom";
import { fmt, num } from "@/core/lib/format";
import { keyOf } from "@/core/lib/text";
import { CheckIcon, ChevIcon, DotsIcon } from "@/core/ui/icons";
import { Ring } from "@/core/ui/Ring";
import { openSheet } from "@/core/ui/sheet";
import { toast } from "@/core/ui/toast";
import { SetChips } from "@/core/ui/ui";
import { commit, useData } from "@/data/store";
import { openExerciseProgress } from "@/features/progress/ui/progressUi";
import { startRest, unlockAudio } from "@/features/timer";
import { changeVariant, setSetValue, toggleSet, undoSwap } from "../domain/commands";
import { doneCount, isDone, performed } from "../domain/log";
import { bestBefore, dayColor, groupColor, hist, lastSession } from "../domain/queries";
import type { Exercise, HistoryEntry } from "../domain/types";
import { MenuSheet } from "./sheets/MenuSheet";
import { SwapSheet } from "./sheets/SwapSheet";
import { NumInput } from "./NumInput";
import { keepInPlace, useTrainUi } from "./trainUi";
import { clickSuppressed } from "./useHoldToReorder";

interface Props { e: Exercise; index: number; open: boolean; dayName: string; dayIdx: number; holdRef: (el: HTMLElement | null) => void }

export function ExerciseCard({ e, index, open, dayName, dayIdx, holdRef }: Props) {
  const data = useData((d) => d);
  const justSet = useTrainUi((s) => s.justSet);
  const prevPick = useTrainUi((s) => s.prevPick[e.id]);
  const today = clock.today();
  const log = e.log && e.log.date === today ? e.log : null;
  if (!log) return null; // today's log is prepared right before the first paint
  const id = e.id, name = performed(e, today), n = log.sets.length, dc = doneCount(e, today), done = isDone(e, today);
  const best = bestBefore(data, name, today), last = lastSession(data, name, dayName, today);
  const prToday = log.sets.some((s) => s.done && best !== null && (num(s.kg) ?? 0) > best);

  const toggleOpen = () => {
    if (clickSuppressed()) return;
    keepInPlace(id);
    useTrainUi.setState((s) => ({ open: { ...s.open, [id]: !open } }));
  };

  return (
    <article className={"card" + (open ? " open" : "") + (done ? " done" : "")} id={"card-" + id} data-id={id}>
      <div className="card-top">
        <button ref={holdRef} className="card-head" type="button" aria-expanded={open} onClick={toggleOpen}>
          <div className="mini">
            <Ring pct={n ? dc / n : 0} size={40} stroke={4} />
            <div className={"mini-c" + (done ? "" : " wide num")}>{done ? <CheckIcon stroke="currentColor" /> : String(index + 1)}</div>
          </div>
          <div className="head-txt">
            <span className="ex-name">
              {name}{" "}
              {log.sub && <span className="tag swap">Cambio</span>}
              {e.extraDate && <span className="tag extra">Solo hoy</span>}
              {prToday && <span className="tag">Récord</span>}
            </span>
            <div className="ex-meta">
              <span><span className="group-dot" style={{ background: groupColor(e.group) }} />{e.group || "Otros"}</span>
              <span className="tgt num">{(e.sets || "–") + " × " + (e.reps || "–")}</span>
              {done ? <span className="num">{log.sets.map((s) => fmt(s.kg) + "×" + (s.reps || 0)).join(" · ")}</span> : last ? <span className="num">Última: {fmt(last.kg)} kg</span> : null}
            </div>
          </div>
          <span><ChevIcon /></span>
        </button>
      </div>
      {open && <CardBody e={e} name={name} dayName={dayName} dayIdx={dayIdx} best={best} last={last} prevPick={prevPick} justSet={justSet} hist={hist(data, name)} />}
    </article>
  );
}

function CardBody({ e, name, dayName, dayIdx, best, last, prevPick, justSet, hist: hh }: { e: Exercise; name: string; dayName: string; dayIdx: number; best: number | null; last: HistoryEntry | null; prevPick: number | undefined; justSet: string | null; hist: HistoryEntry[] }) {
  const today = clock.today(), log = e.log!, id = e.id;
  const rest = useData((d) => d.rest);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const onToggle = (si: number) => {
    const kgText = inputs.current["kg" + si]?.value ?? "", repText = inputs.current["reps" + si]?.value ?? "";
    keepInPlace(id);
    const r = commit((d) => toggleSet(d, id, si, kgText, repText, dayIdx));
    if (!r) return;
    if (r.kind === "missing") {
      toast(r.field === "kg" ? "Escribe los kg (0 si es sin peso)" : "Escribe las reps");
      inputs.current[r.field + si]?.focus();
      return;
    }
    blurActiveInput();
    if (r.kind !== "marked") return;
    unlockAudio();
    useTrainUi.setState({ justSet: id + ":" + si });
    setTimeout(() => useTrainUi.setState({ justSet: null }), 600);
    if (r.completed) {
      useTrainUi.setState((s) => ({ open: { ...s.open, [id]: false, ...(r.nextId ? { [r.nextId]: true } : {}) } }));
      toast("¡" + r.name.split(" ")[0] + " completo!");
      if (r.nextId) requestAnimationFrame(() => requestAnimationFrame(() => scrollToCard(r.nextId!)));
    } else if (r.pr !== null) toast("Nuevo récord: " + fmt(r.pr) + " kg", true);
    startRest(rest);
  };

  // "Última vez": latest session (before today) on each routine day, this day first
  const byDay: HistoryEntry[] = [];
  const seen = new Set<string>();
  for (let k = hh.length - 1; k >= 0; k--) {
    const dk = hh[k].day || "";
    if (hh[k].date === today || seen.has(dk)) continue;
    seen.add(dk);
    byDay.push(hh[k]);
  }
  byDay.sort((a, b) => (a.day === dayName ? -1 : 0) - (b.day === dayName ? -1 : 0));
  const pick = prevPick !== undefined && byDay[prevPick] ? prevPick : 0;
  const shown = byDay[pick] || last;

  return (
    <div className="card-body">
      {log.sub && (
        <div className="swap-bar">
          <span>En vez de <b>{e.name}</b></span>
          <button className="link" type="button" onClick={() => commit((d) => undoSwap(d, id))}>Deshacer</button>
        </div>
      )}
      {!log.sub && !!e.variants?.length && (
        <div className="variants" role="group" aria-label="Variante">
          <span className="vlabel">Variante</span>
          {e.variants.map((v) => (
            <button key={v} type="button" aria-pressed={log.variant === v} onClick={() => { keepInPlace(id); commit((d) => changeVariant(d, id, v)); }}>{v}</button>
          ))}
        </div>
      )}
      {e.notes && !log.sub && <div className="note">{e.notes}</div>}
      {shown && (
        <div className="prev">
          <div className="prev-h">
            <span>{byDay.length > 1 ? "Última vez" : "Última vez" + (shown.day ? " el " + shown.day.toLowerCase() : "")}</span>
            <span className="num">{fmtDate(shown.date)}</span>
          </div>
          {byDay.length > 1 && (
            <div className="prev-tabs" role="tablist" aria-label="Última vez por día">
              {byDay.map((sx, ix) => {
                const dn = sx.day || "Sin día";
                return (
                  <button key={dn} type="button" role="tab" aria-selected={ix === pick} style={{ ["--dc" as string]: dayColor(dn) }}
                    onClick={() => { keepInPlace(id); useTrainUi.setState((s) => ({ prevPick: { ...s.prevPick, [id]: ix } })); }}>
                    <i className="ddot" />{dn}
                  </button>
                );
              })}
            </div>
          )}
          <SetChips sets={shown.sets} />
        </div>
      )}
      <div className="sets">
        <div className="set-h cond"><span>Serie</span><span>Kg</span><span>Reps</span><span>Hecha</span></div>
        {log.sets.map((s, si) => {
          const isPr = s.done && best !== null && (num(s.kg) ?? 0) > best;
          return (
            <div key={si} className={"set" + (s.done ? " done" : "") + (justSet === id + ":" + si ? " just" : "")}>
              <span className={"n wide num" + (isPr ? " pr" : "")}>{isPr ? "PR" : String(si + 1)}</span>
              <NumInput ref={(el) => { inputs.current["kg" + si] = el; }} inputMode="decimal" placeholder="kg" aria-label={`Serie ${si + 1}, kilos`} enterKeyHint="next" data-si={si} data-f="kg"
                value={s.kg} onValue={(v) => commit((d) => setSetValue(d, id, si, "kg", v, false), { save: false })} onCommit={(v) => commit((d) => setSetValue(d, id, si, "kg", v, true))} />
              <NumInput ref={(el) => { inputs.current["reps" + si] = el; }} inputMode="numeric" placeholder="reps" aria-label={`Serie ${si + 1}, repeticiones`} enterKeyHint="done" data-si={si} data-f="reps"
                value={s.reps} onValue={(v) => commit((d) => setSetValue(d, id, si, "reps", v, false), { save: false })} onCommit={(v) => commit((d) => setSetValue(d, id, si, "reps", v, true))}
                onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); ev.currentTarget.blur(); } }} />
              <button className="ok" type="button" aria-label={(s.done ? "Desmarcar" : "Marcar") + " serie " + (si + 1)}
                // keep the keyboard (and the layout) still while the finger is on ✓, so the tap is never lost
                onPointerDown={(ev) => { if (ev.pointerType !== "mouse" || (document.activeElement as HTMLElement)?.matches("input")) ev.preventDefault(); }}
                onClick={() => onToggle(si)}>
                <CheckIcon />
              </button>
            </div>
          );
        })}
      </div>
      <div className="card-actions">
        <button className="ghost" type="button" onClick={() => openSheet(<SwapSheet id={id} />)}>Hice otro</button>
        <button className="ghost" type="button" onClick={() => openExerciseProgress(keyOf(name), dayName)}>Progreso</button>
        <button className="ghost icon" type="button" aria-label="Más opciones" onClick={() => openSheet(<MenuSheet id={id} dayIdx={dayIdx} />)}><DotsIcon /></button>
      </div>
    </div>
  );
}

function scrollToCard(id: string) {
  const nc = document.getElementById("card-" + id);
  if (!nc) return;
  const r = nc.getBoundingClientRect(), bottomRoom = window.innerHeight - 230;
  if (r.top < 70 || r.top > bottomRoom * 0.6) window.scrollTo({ top: window.scrollY + r.top - 90, behavior: "smooth" });
}
