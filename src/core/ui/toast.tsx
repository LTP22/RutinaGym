import { useEffect } from "react";
import { create } from "zustand";

interface ToastState { msg: string; gold: boolean; show: boolean; n: number }
const useToast = create<ToastState>(() => ({ msg: "", gold: false, show: false, n: 0 }));
/** Short message at the bottom of the screen. gold = achievement (record). */
export function toast(msg: string, gold = false) {
  useToast.setState((s) => ({ msg, gold, show: true, n: s.n + 1 }));
}
export function ToastHost() {
  const { msg, gold, show, n } = useToast();
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => useToast.setState({ show: false }), 2200);
    return () => clearTimeout(t);
  }, [show, n]);
  return <div className={"toast" + (show ? " show" : "") + (gold ? " gold" : "")} role="status">{msg}</div>;
}
