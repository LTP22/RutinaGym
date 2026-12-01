import { uid } from "@/core/lib/text";
import type { Exercise, RoutineDay } from "./types";

function ex(group: string, name: string, sets: number, reps: string): Exercise {
  return { id: uid(), group, name, sets, reps, kg: null, notes: "" };
}

/**
 * Starter routine for a brand-new account (friends who sign up): every exercise 3 × 12, no notes.
 * Only used when there is no data on the device nor in the account, so it never touches existing users.
 */
export function starterRoutine(): RoutineDay[] {
  const chest = () => [
    ex("Pecho", "Press banca", 3, "12"),
    ex("Pecho", "Press inclinado con mancuerna", 3, "12"),
    ex("Pecho", "Press declinado en máquina / press pecho máquina", 3, "12"),
    ex("Pecho", "Pec fly / aperturas en cable", 3, "12"),
  ];
  const back = () => [
    ex("Espalda", "Jalón al pecho", 3, "12"),
    ex("Espalda", "Dominadas en máquina asistida", 3, "12"),
    ex("Espalda", "Remo en máquina", 3, "12"),
    ex("Espalda", "Serrato con polea (pullover)", 3, "12"),
  ];
  const abs = () => [ex("Abs", "Crunch abdominal", 3, "12"), ex("Abs", "Elevación de piernas", 3, "12"), ex("Abs", "Press Pallof", 3, "12")];
  return [
    { id: "lun", name: "Lunes", ex: [...chest(), ex("Tríceps", "Copa (extensión sobre la cabeza)", 3, "12"), ex("Tríceps", "Tríceps en polea", 3, "12"), ex("Hombro", "Press hombro máquina", 3, "12"), ex("Hombro", "Elevación lateral en polea", 3, "12")] },
    { id: "mar", name: "Martes", ex: [...back(), ex("Bíceps", "Curl en máquina", 3, "12"), ex("Bíceps", "Curl en polea de pie con barra", 3, "12"), ...abs()] },
    {
      id: "mie",
      name: "Miércoles",
      ex: [
        ex("Cuádriceps", "Sentadilla libre", 3, "12"),
        ex("Cuádriceps", "Hack squat", 3, "12"),
        ex("Cuádriceps", "Prensa", 3, "12"),
        ex("Cuádriceps", "Extensión de cuádriceps", 3, "12"),
        ex("Femorales", "Peso muerto rumano", 3, "12"),
        ex("Femorales", "Curl femoral tumbado", 3, "12"),
        ex("Femorales", "Curl femoral sentado", 3, "12"),
        ex("Pantorrilla", "Gemelo sentado", 3, "12"),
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
        ex("Hombro", "Face pull o pájaros en máquina", 3, "12"),
      ],
    },
    { id: "sab", name: "Sábado", ex: [] },
    { id: "dom", name: "Domingo", ex: [] },
  ];
}
