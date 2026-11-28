import { useEffect } from "react";
import { SheetHost } from "@/core/ui/sheet";
import { ToastHost } from "@/core/ui/toast";
import { useSyncStatus } from "@/data/syncStatus";
import { AuthScreen } from "@/features/account";
import { RestTimer } from "@/features/timer";
import { FEATURES } from "./features";
import { tapTab, useNav } from "./navigation";
import { BrandMark } from "@/core/ui/icons";

export function App() {
  const tab = useNav((s) => s.tab);
  const feature = FEATURES.find((f) => f.id === tab) ?? FEATURES[0];
  const status = useSyncStatus();
  // height of the sticky app header, for other sticky bars (e.g. the coach toolbar)
  useEffect(() => {
    const top = document.querySelector(".app-top") as HTMLElement | null;
    if (!top) return;
    const set = () => document.documentElement.style.setProperty("--top-h", top.offsetHeight + "px");
    const ro = new ResizeObserver(set);
    ro.observe(top);
    set();
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    document.body.classList.toggle("train-view", tab === "train");
    document.body.classList.toggle("coach-view", tab === "coach");
  }, [tab]);
  const View = feature.View;
  return (
    <>
      <header className="app-top">
        <div className="brand">
          <div className="brand-name cond"><BrandMark />Mi rutina</div>
          <div className="status" data-s={status.s}>{status.t}</div>
        </div>
      </header>
      <main id="view"><View /></main>
      <RestTimer />
      <nav className="tabbar" aria-label="Secciones">
        <div className="tabbar-in" style={{ gridTemplateColumns: `repeat(${FEATURES.length}, 1fr)` }}>
          {FEATURES.map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-current={id === tab ? "page" : undefined} onClick={() => tapTab(id)}>
              <Icon />{label}
            </button>
          ))}
        </div>
      </nav>
      <SheetHost />
      <ToastHost />
      <AuthScreen />
    </>
  );
}
