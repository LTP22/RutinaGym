import { useEffect, useState } from "react";
import { mmss } from "@/core/lib/format";
import { TimerIcon } from "@/core/ui/icons";
import { useData } from "@/data/store";
import { unlockAudio } from "../domain/audio";
import { adjustRest, dismissFinished, startRest, stopRest, useTimer } from "../domain/timerStore";

/** Floating rest timer above the tab bar. Idle it is a "Descanso 1:30" button (shown only in Entrenar via CSS). */
export function RestTimer() {
  const { endAt, startedFor, finished } = useTimer();
  const rest = useData((d) => d.rest);
  const [, setNow] = useState(0);
  useEffect(() => {
    if (!endAt) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [endAt]);

  if (!endAt && !finished)
    return (
      <div className="rest" id="rest">
        <button className="rest-idle" type="button" aria-label="Iniciar descanso" onClick={() => { unlockAudio(); startRest(rest); }}>
          <TimerIcon />
          <span className="num">Descanso {mmss(rest)}</span>
        </button>
      </div>
    );
  const left = finished ? 0 : (endAt - Date.now()) / 1000;
  const pct = finished ? 1 : Math.max(0, 1 - left / startedFor);
  return (
    <div className="rest" id="rest">
      <div className={"rest-run" + (finished ? " fin" : "")}>
        <div className="rest-top">
          {finished ? (
            <>
              <div className="rest-time wide">¡Vamos!</div>
              <div className="rest-lbl">A la siguiente serie</div>
              <button className="rest-btn" type="button" onClick={dismissFinished}>OK</button>
            </>
          ) : (
            <>
              <div className="rest-time wide num">{mmss(left)}</div>
              <div className="rest-lbl">Descanso</div>
              <button className="rest-btn" type="button" aria-label="Restar 15 segundos" onClick={() => adjustRest(-15)}>−15</button>
              <button className="rest-btn" type="button" aria-label="Sumar 15 segundos" onClick={() => adjustRest(15)}>+15</button>
              <button className="rest-btn" type="button" onClick={() => stopRest(false)}>Saltar</button>
            </>
          )}
        </div>
        <div className="rest-bar"><span style={{ width: pct * 100 + "%" }} /></div>
      </div>
    </div>
  );
}
