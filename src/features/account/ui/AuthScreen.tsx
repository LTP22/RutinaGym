import { useEffect, useState } from "react";
import { BrandMark } from "@/core/ui/icons";
import { toast } from "@/core/ui/toast";
import { continueWithoutAccount, sendPasswordReset, setNewPassword, signInOrUp, useSession, type AuthMode } from "../domain/session";

export function AuthScreen() {
  const open = useSession((s) => s.authOpen);
  const recovery = useSession((s) => s.recovery);
  const [mode, setMode] = useState<AuthMode | "forgot">("in");
  const [email, setEmail] = useState(""), [pass, setPass] = useState(""), [msg, setMsg] = useState("");
  useEffect(() => {
    document.body.classList.toggle("locked", open || recovery);
  }, [open, recovery]);
  if (recovery) return <NewPasswordScreen />;
  if (!open) return null;
  if (mode === "forgot")
    return (
      <section className="auth" aria-labelledby="auth-title">
        <div className="auth-in">
          <BrandMark big />
          <h1 className="wide" id="auth-title">Recuperar contraseña</h1>
          <p className="lede">Te mandamos un email con un link. Al abrirlo vuelves a la app y eliges una contraseña nueva. Tus datos no se tocan.</p>
          <form className="form" onSubmit={async (ev) => {
            ev.preventDefault();
            setMsg("Enviando…");
            const err = await sendPasswordReset(email.trim());
            setMsg(err ?? "Listo. Revisa tu email (también la carpeta de spam) y abre el link desde este celular.");
          }}>
            <div className="field"><label htmlFor="a-email">Email de tu cuenta</label><input id="a-email" type="email" autoComplete="email" required placeholder="tu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <p className="hint" role="status">{msg}</p>
            <button type="submit" className="btn primary">Mandar email</button>
            <button type="button" className="link" style={{ justifySelf: "center" }} onClick={() => { setMode("in"); setMsg(""); }}>Volver</button>
          </form>
        </div>
      </section>
    );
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
          {mode === "in" && <button type="button" className="link" style={{ justifySelf: "center" }} onClick={() => { setMode("forgot"); setMsg(""); }}>Olvidé mi contraseña</button>}
          <button type="button" className="link" style={{ justifySelf: "center" }} onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>{mode === "in" ? "¿Primera vez? Crea tu cuenta" : "Ya tengo cuenta"}</button>
          <button type="button" className="link muted-link" style={{ justifySelf: "center" }} onClick={continueWithoutAccount}>Usar sin cuenta (solo en este equipo)</button>
        </form>
      </div>
    </section>
  );
}

/** Shown after opening the reset-password email link. */
function NewPasswordScreen() {
  const [pass, setPass] = useState(""), [msg, setMsg] = useState("");
  return (
    <section className="auth" aria-labelledby="np-title">
      <div className="auth-in">
        <BrandMark big />
        <h1 className="wide" id="np-title">Nueva contraseña</h1>
        <p className="lede">Elige una contraseña nueva para tu cuenta. Tu rutina y tu historial siguen igual.</p>
        <form className="form" onSubmit={async (ev) => {
          ev.preventDefault();
          setMsg("Guardando…");
          const err = await setNewPassword(pass);
          if (err) setMsg(err);
          else toast("Contraseña cambiada");
        }}>
          <div className="field"><label htmlFor="np-pass">Contraseña nueva</label><input id="np-pass" type="password" autoComplete="new-password" required minLength={6} placeholder="Mínimo 6 caracteres" value={pass} onChange={(e) => setPass(e.target.value)} /></div>
          <p className="hint" role="status">{msg}</p>
          <button type="submit" className="btn primary">Guardar contraseña</button>
        </form>
      </div>
    </section>
  );
}
