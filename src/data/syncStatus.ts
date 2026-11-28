import { create } from "zustand";
export type SyncState = "idle" | "ok" | "warn" | "saving";
export const useSyncStatus = create<{ s: SyncState; t: string }>(() => ({ s: "idle", t: "Conectando…" }));
export const setSyncStatus = (s: SyncState, t: string) => useSyncStatus.setState({ s, t });
