# Arquitectura

App web instalable (PWA) hecha con **React 19 + TypeScript + Vite**. Los datos viven en el teléfono
(localStorage) y se sincronizan con **Supabase** (Postgres + Auth + Edge Functions). Pensada para
crecer: cada sección es un módulo independiente y la lógica de negocio no depende de la interfaz.

## Carpetas

```
src/
  app/            Armado de la app: shell (header, barra de pestañas), navegación, registro de secciones
  core/           Reutilizable por cualquier sección, sin conocer el gimnasio
    lib/          fechas, formatos numéricos, texto
    ui/           componentes base: paneles inferiores (sheet), toast, gráficos SVG, íconos
    cloud/        cliente de Supabase
  data/           El documento del usuario y su persistencia
    schema.ts     forma de los datos guardados (contrato: no se renombran campos)
    normalize.ts  migraciones / valores por defecto al leer datos viejos
    store.ts      estado global (zustand + immer): useData() para leer, commit() para cambiar
    syncEngine.ts sincronización con la nube sin perder datos
  features/       Una carpeta por sección
    workout/      Entrenar     (domain/ lógica pura · ui/ pantallas y paneles)
    calendar/     Calendario
    progress/     Progreso     (analytics: fuerza estimada, resumen, sugerencias)
    body/         Peso corporal
    coach/        Coach IA     (contexto para la IA, chat)
    timer/        Descanso y alarma
    settings/     Ajustes
    account/      Cuenta (login)
supabase/functions/coach/   Edge Function que llama a Gemini (la clave queda en el servidor)
e2e/                        Pruebas de punta a punta (Playwright)
```

## Reglas

1. **La lógica va en `domain/`, la interfaz en `ui/`.** Las funciones de `domain/` son puras o
   modifican un borrador (`draft`) de los datos; no tocan el DOM ni React, así se prueban solas.
2. **Los datos solo cambian con `commit(comando)`.** Ejemplo:
   `commit((d) => toggleSet(d, id, serie, kg, reps, dia))`. `commit` guarda en el teléfono y avisa a la
   sincronización. Los componentes nunca modifican datos directamente.
3. **El formato guardado es un contrato.** Para agregar información se suman campos opcionales en
   `schema.ts` y su valor por defecto en `normalize.ts`. Nunca se renombran ni se borran campos.
4. **Una sección no importa el interior de otra.** Se usa lo que exporta su `index.ts`
   (por ejemplo `startRest` de `features/timer`). Lo compartido va a `core/`.
5. **Cada cambio pasa por `npm run check`** (tipos, lint y pruebas). GitHub Actions lo repite en cada push
   y solo publica si todo pasa.

## Cómo agregar una sección nueva (ej.: contador de calorías)

1. Crear `src/features/nutrition/` con:
   - `domain/types.ts`: tipos (ej. `Meal { date, name, kcal, protein }`).
   - `domain/commands.ts`: `addMeal(d, meal)`, `deleteMeal(d, id)`… modificando el borrador.
   - `domain/*.test.ts`: pruebas de esa lógica.
   - `ui/NutritionView.tsx`: la pantalla, leyendo con `useData(d => d.meals)`.
   - `index.ts`: `export const nutritionFeature: FeatureTab = { id: "food", label: "Comida", Icon, View: NutritionView }`.
2. En `data/schema.ts` agregar `meals?: Meal[]` y en `normalize.ts` su valor por defecto (`[]`).
3. En `app/features.ts` sumar `nutritionFeature` a la lista: aparece como pestaña.
4. Si necesita guardarse en la nube aparte (muchos registros), agregar su clave de fila en
   `data/cloudRows.ts` igual que el historial (`hist:YYYY-MM`).

El peso corporal ya es un módulo propio (`features/body`), así que un contador de calorías puede
usarlo directamente para cruzar calorías con la evolución del peso.

## Sincronización (resumen)

- Cada cambio se guarda al instante en el teléfono y se sube a la nube 600 ms después (o enseguida si
  la app pasa a segundo plano).
- Mientras la nube no confirma, el teléfono queda marcado como “sin sincronizar”: si la app se cierra,
  al abrirla se sube la copia del teléfono (sumando lo que solo tenga la nube) en lugar de pisarla.
- Los datos de la nube solo se aplican si son más nuevos y nunca mientras el usuario escribe, arrastra
  o tiene un panel abierto.
- En la nube, la tabla `user_data` tiene una fila `rutina` y una fila por mes de historial
  (`hist:2026-11`…), protegidas con RLS (cada usuario solo ve lo suyo).

## Play Store

La app ya es una PWA. Para publicarla en Play Store hay dos caminos sin reescribir nada:
- **TWA** (Trusted Web Activity, con Bubblewrap): empaqueta la web tal cual.
- **Capacitor**: envuelve el mismo build de Vite y permite usar funciones nativas
  (notificaciones del descanso con la pantalla apagada, vibración en iPhone, etc.).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | App en modo desarrollo |
| `npm run check` | Tipos + lint + pruebas unitarias |
| `npm run e2e` | Pruebas de punta a punta en un navegador |
| `npm run build` | Versión para publicar (`dist/`) |
