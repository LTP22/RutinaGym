import { uid } from "@/core/lib/text";
import type { Exercise, RoutineDay } from "./types";

function ex(group: string, name: string, sets: number, reps: string, notes = ""): Exercise {
  return { id: uid(), group, name, sets, reps, kg: null, notes };
}

/** Starter routine for a brand-new account. */
export function starterRoutine(): RoutineDay[] {
  const chest = () => [
    ex("Pecho", "Press banca", 3, "12", "Básico pesado: sube peso cuando completes todas las reps"),
    ex("Pecho", "Press inclinado con mancuerna", 3, "12"),
    ex("Pecho", "Press declinado en máquina / press pecho máquina", 3, "12"),
    ex("Pecho", "Pec fly / aperturas en cable", 3, "12", "Controla la bajada"),
  ];
  const back = () => [
    ex("Espalda", "Jalón al pecho", 3, "12"),
    ex("Espalda", "Dominadas en máquina asistida", 3, "12", "Baja la asistencia al llegar a 10 reps"),
    ex("Espalda", "Remo en máquina", 3, "12"),
    ex("Espalda", "Serrato con polea (pullover)", 3, "12"),
  ];
  const abs = () => [ex("Abs", "Crunch abdominal", 3, "12"), ex("Abs", "Elevación de piernas", 3, "12"), ex("Abs", "Press Pallof", 3, "10 c/lado")];
  return [
    { id: "lun", name: "Lunes", ex: [...chest(), ex("Tríceps", "Copa (extensión sobre la cabeza)", 3, "12"), ex("Tríceps", "Tríceps en polea", 3, "12"), ex("Hombro", "Press hombro máquina", 3, "12"), ex("Hombro", "Elevación lateral en polea", 3, "12", "Peso moderado, sin balanceo")] },
    { id: "mar", name: "Martes", ex: [...back(), ex("Bíceps", "Curl en máquina", 3, "12"), ex("Bíceps", "Curl en polea de pie con barra", 3, "12"), ...abs()] },
    {
      id: "mie",
      name: "Miércoles",
      ex: [
        ex("Cuádriceps", "Sentadilla libre", 3, "12", "Básico pesado: prioriza técnica y profundidad"),
        ex("Cuádriceps", "Hack squat", 3, "12"),
        ex("Cuádriceps", "Prensa", 3, "12"),
        ex("Cuádriceps", "Extensión de cuádriceps", 3, "12"),
        ex("Femorales", "Peso muerto rumano", 3, "12", "Sugerido: bisagra de cadera para femoral y glúteo"),
        ex("Femorales", "Curl femoral tumbado", 3, "12"),
        ex("Femorales", "Curl femoral sentado", 3, "12"),
        ex("Pantorrilla", "Gemelo sentado", 3, "12", "Pausa 1-2 s abajo"),
        ex("Pantorrilla", "Gemelo en prensa (punta de pie)", 3, "12"),
      ],
    },
    { id: "jue", name: "Jueves", ex: [...chest(), ...back(), ...abs()] },
    {
      id: "vie",
      name: "Viernes",
      ex: [
        ex("Bíceps", "Curl alternado con mancuerna", 3, "12"),
        ex("Bíceps", "Curl invertido con barra Z", 3, "12"),
        ex("Bíceps", "Curl en máquina", 3, "12"),
        ex("Bíceps", "Curl en polea de pie con barra", 3, "12"),
        ex("Tríceps", "Copa (extensión sobre la cabeza)", 3, "12"),
        ex("Tríceps", "Tríceps en máquina de fondos", 3, "12"),
        ex("Tríceps", "Tríceps en polea", 3, "12"),
        ex("Hombro", "Press hombro máquina", 3, "12"),
        ex("Hombro", "Elevación lateral en polea", 3, "12"),
        ex("Hombro", "Face pull o pájaros en máquina", 3, "12", "Sugerido: deltoide posterior, no lo trabajabas ningún día"),
      ],
    },
    { id: "sab", name: "Sábado", ex: [] },
    { id: "dom", name: "Domingo", ex: [] },
  ];
}
