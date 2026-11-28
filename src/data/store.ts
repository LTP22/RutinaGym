/**
 * The single source of truth for the user's data. Components read it with useData(selector) and
 * change it only through `commit`, which runs a domain command on an immer draft, saves to this
 * device and lets the sync engine upload it.
 */
import { produce } from "immer";
import { create } from "zustand";
import { localCache } from "./localCache";
import { normalize } from "./normalize";
import type { AppData } from "./schema";

interface DataState {
  data: AppData;
}
export const useDataStore = create<DataState>(() => ({ data: normalize(localCache.load()) }));
export const useData = <T,>(sel: (d: AppData) => T): T => useDataStore((s) => sel(s.data));
export const getData = () => useDataStore.getState().data;

type Listener = () => void;
const localListeners = new Set<Listener>();
/** Called after every saved local change (the sync engine subscribes to upload it). */
export function onLocalChange(fn: Listener): () => void {
  localListeners.add(fn);
  return () => localListeners.delete(fn);
}

/**
 * Apply a domain command and save it. Returns whatever the command returns.
 * `save: false` updates the screen only (keystrokes, preparing today's log); the next saved change
 * carries it along.
 */
export function commit<R>(command: (draft: AppData) => R, opts: { save?: boolean } = {}): R {
  let result!: R;
  const next = produce(getData(), (d) => {
    result = command(d as AppData);
  });
  if (next !== getData()) {
    useDataStore.setState({ data: next });
    if (opts.save !== false) {
      localCache.save(next);
      localListeners.forEach((f) => f());
    }
  }
  return result;
}
/** Replace everything (cloud download, backup restore). `local` = treat as a user change to upload. */
export function replaceData(data: AppData, opts: { local: boolean }) {
  useDataStore.setState({ data });
  localCache.save(data);
  if (opts.local) localListeners.forEach((f) => f());
}
