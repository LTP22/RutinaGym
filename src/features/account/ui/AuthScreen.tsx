import { useEffect, useState } from "react";
import { BrandMark } from "@/core/ui/icons";
import { toast } from "@/core/ui/toast";
import { signInOrUp, useSession, continueWithoutAccount, type AuthMode } from "../domain/session";

export function AuthScreen() {
  const open = useSession((s) => s.authOpen);
  const [mode, setMode] = useState<AuthMode>("in");
  const [email, setEmail] = useState(""), [pass, setPass] = useState(""), [msg, setMsg] = useState("");
  useEffect(() => {
    document.body.classList.toggle("locked", open);
  }, [open]);
  if (!open) return null;
  return (
    <section className="auth" aria-labelledby="auth-title">
      <div className="auth-in">
        <BrandMark big />
        <h1 className="wide" id="auth-title">{mode === "in" ? "Entra a tu cuenta" : "Crea tu cuenta"}</h1>
        <p className="lede">Tu rutina y tu progreso se guardan en la nube y los ves igual en el celular y en la computadora.</p>
        <form className="form" autoComplete="on" onSubmit={async (ev) => {
          ev.preventDefault();
          setMsg(mode === "in" ? "Entrando…" : "Creando tu cuenta…");
          const err = await signInOrUp(mode, email.trim(), pass);
          if (err) setMsg(err);
          else toast(mode === "in" ? "¡Hola de nuevo!" : "Cuenta creada");
        }}>
          <div className="field"><label htmlFor="a-email">Email</label><input id="a-email" type="email" autoComplete="email" required placeholder="tu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="field"><label htmlFor="a-pass">Contraseña</label><input id="a-pass" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} placeholder="Mínimo 6 caracteres" value={pass} onChange={(e) => setPass(e.target.value)} /></div>
          <p className="hint" role="status">{msg}</p>
          <button type="submit" className="btn primary">{mode === "in" ? "Entrar" : "Crear cuenta"}</button>
          <button type="button" className="link" style={{ justifySelf: "center" }} onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>{mode === "in" ? "¿Primera vez? Crea tu cuenta" : "Ya tengo cuenta"}</button>
          <button type="button" className="link muted-link" style={{ justifySelf: "center" }} onClick={continueWithoutAccount}>Usar sin cuenta (solo en este equipo)</button>
        </form>
      </div>
    </section>
  );
}
