import { EditIcon, MinusIcon, OffIcon, PlusIcon } from "@/core/ui/icons";
import { closeSheet, openSheet } from "@/core/ui/sheet";
import { toast } from "@/core/ui/toast";
import { commit, useData } from "@/data/store";
import { addSet, removeSet, setOff } from "../../domain/commands";
import { performed, setCount } from "../../domain/log";
import { findExercise } from "../../domain/queries";
import { EditExerciseSheet } from "./EditExerciseSheet";

export function MenuSheet({ id, dayIdx }: { id: string; dayIdx: number }) {
  const e = useData((d) => findExercise(d, id));
  if (!e) return null;
  const item = (icon: React.ReactNode, label: string, fn: () => void, cls?: string) => (
    <button type="button" className={cls} onClick={() => { closeSheet(); fn(); }}>{icon}<span>{label}</span></button>
  );
  return (
    <>
      <h2 className="wide">{performed(e)}</h2>
      <div className="menu">
        {item(<PlusIcon />, "Agregar una serie", () => commit((d) => addSet(d, id)))}
        {setCount(e) > 1 && item(<MinusIcon />, "Quitar la última serie", () => commit((d) => removeSet(d, id)))}
        {item(<EditIcon />, "Editar ejercicio", () => setTimeout(() => openSheet(<EditExerciseSheet id={id} dayIdx={dayIdx} />), 0))}
        {item(<OffIcon />, "Desactivar de la rutina", () => { commit((d) => setOff(d, id, true)); toast("Ejercicio desactivado"); }, "danger")}
      </div>
    </>
  );
}
