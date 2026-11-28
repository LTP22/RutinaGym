/** Sign-in state and actions (Supabase Auth, email + password). */
import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";
import { supabase } from "@/core/cloud/supabase";
import { setSyncStatus } from "@/data/syncStatus";
import { syncEngine } from "@/data/syncEngine";

export const useSession = create<{ session: Session | null; authOpen: boolean }>(() => ({ session: null, authOpen: false }));
export const showAuth = (on: boolean) => useSession.setState({ authOpen: on });

/** Restore the saved session (if any) and start syncing. */
export async function initAccount() {
  const client = supabase();
  if (!client) { syncEngine.localOnly(); return; }
  try {
    const r = await client.auth.getSession();
    const session = r.data.session;
    if (session) {
      useSession.setState({ session });
      await syncEngine.connect(client, session.user.id);
    } else {
      setSyncStatus("warn", "Sin cuenta");
      showAuth(true);
    }
  } catch {
    setSyncStatus("warn", "Sin conexión");
  }
}

export type AuthMode = "in" | "up";
/** Returns an error message for the form, or null on success. */
export async function signInOrUp(mode: AuthMode, email: string, pass: string): Promise<string | null> {
  const client = supabase();
  if (!client) return "La nube no está configurada.";
  if (pass.length < 6) return "La contraseña necesita al menos 6 caracteres.";
  try {
    const res = mode === "in" ? await client.auth.signInWithPassword({ email, password: pass }) : await client.auth.signUp({ email, password: pass });
    if (res.error) {
      const m = res.error.message || "";
      return /invalid login/i.test(m) ? "Email o contraseña incorrectos." : /already registered/i.test(m) ? "Ese email ya tiene cuenta: toca «Ya tengo cuenta»." : "No se pudo: " + m;
    }
    if (!res.data.session) return "Revisa tu email para confirmar la cuenta y después entra.";
    useSession.setState({ session: res.data.session, authOpen: false });
    await syncEngine.connect(client, res.data.session.user.id);
    return null;
  } catch {
    return "Sin conexión. Prueba de nuevo cuando tengas internet.";
  }
}
export async function signOut() {
  const client = supabase();
  if (!client) return;
  await client.auth.signOut();
  useSession.setState({ session: null, authOpen: true });
  syncEngine.disconnect();
}
export function continueWithoutAccount() {
  showAuth(false);
  setSyncStatus("warn", "Solo este equipo");
}
