# Mi rutina

App web instalable (PWA) para seguir una rutina de gimnasio: series con kilos y repeticiones,
temporizador de descanso con alarma, calendario, progreso por ejercicio y por día, series por
músculo, peso corporal y un coach con IA que conoce todo tu historial.

**Usarla:** https://ltp22.github.io/RutinaGym/

En el celular, ábrela en el navegador y agrégala a la pantalla de inicio (Safari: Compartir → Agregar
a inicio · Chrome: menú ⋮ → Instalar app). Se abre en pantalla completa y funciona sin conexión.

## Desarrollo

Requiere Node 22.

```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # tipos, lint y pruebas
```

La estructura del proyecto y cómo sumar nuevas secciones están en
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Cada push a `main` se prueba y se publica solo con
GitHub Actions.

## Licencia

[MIT](LICENSE) © 2026 LTP22. Puedes usar, copiar, modificar y redistribuir el código libremente,
siempre que mantengas el aviso de copyright y la licencia (es decir, que se reconozca la autoría
original).

Este repositorio lo mantiene solo su autor: si quieres hacer cambios, haz un fork.
