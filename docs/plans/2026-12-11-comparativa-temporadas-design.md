# Comparativa de temporadas — Design

## Goal

Agregar una página `/comparativa` que compare el ritmo de la temporada actual contra la temporada pasada (datos de la sheet), fecha a fecha “a esta altura”.

## Contexto

- App Next.js 15 / React 19 / Tailwind 4 / Prisma (PostgreSQL). Datos actuales en DB, leídos vía `src/lib/data.ts`.
- Temporada pasada (Google Sheet): 7 equipos (Nacho, Checho, Dani, Mati, Sca, Seba, Casso), 38 fechas, 9 cortes de 4 fechas + “sin corte” (37-38). Pozos: general 700.000 / mensual 35.000 (referencia, no usados en este feature).
- Planteles distintos entre temporadas. La comparativa debe ser justa pese a distinta cantidad de participantes.

## Decisiones

- **Métrica principal:** ritmo acumulado fecha a fecha, comparando fecha N de este año vs fecha N del año pasado (opción A).
- **Fuente temporada pasada:** archivo de datos fijo en el código (opción 1). Sin DB, sin leer la sheet en vivo, sin dependencia nueva.
- **Enfoque de comparación:** vista principal a nivel liga (promedio por fecha + ritmo del líder de cada temporada). Pestaña adicional “Cara a cara” persona-vs-sí-misma.
- **Ubicación:** página nueva `Comparativa` en el menú principal (`/comparativa`).
- **Implementación:** lógica pura en `domain/` + gráficos SVG propios, sin librería de charts (opción A).

## Datos de la temporada pasada

- Nuevo `src/lib/domain/last-season.ts`: exporta constante tipada `LAST_SEASON` (solo datos).
  - `label: "Temporada pasada"` (la actual se muestra como `"Temporada actual"`; sin hardcodear años).
  - `teams: { id: string; name: string }[]` — 7 equipos, id = slug estable (`nacho`, `checho`, `dani`, `mati`, `sca`, `seba`, `casso`).
  - `matchdays: { number: number; points: { teamId; points }[] }[]` — fechas 1–38.
- Fuente de verdad: grilla “TOTALES” de la sheet. Corrección acordada: en “TOTALES” la Fecha 33 figura en 0 para todos pero el “9° CORTE” (Fechas 33–36) trae valores reales para la Fecha 33 (Nacho 68, Checho 79, Dani 52, Mati 75, Sca 75, Seba 51, Casso 66) y Fecha 36 en 0. Se cargan los valores del 9° corte para 33–35 y 36–38 en 0, para que la suma cierre.
- Sin cambios de Prisma/schema ni admin.

## Emparejamiento (Cara a cara)

Mapa de alias explícito (normalizado: trim, minúsculas, sin acentos), determinista:

- `NACHO` → Ignacio Abboud
- `CHECHO` → Agustín Di Nardo
- `DANI` → Daniel Ron
- `MATI` → Matias Pasiha
- `SCA` → Tomas Scalella
- `CASSO` → Lautaro Casso
- `SEBA` → sin par (no está esta temporada)

Solo se comparan nombres con par; los que están en una sola temporada se listan aparte (“sin temporada anterior” / “ya no participa”), sin inventar equivalencias.

## Lógica de comparación

Nuevo `src/lib/domain/comparison.ts` (+ `comparison.test.ts`), puro, sin DB.

- **“A esta altura”**: `N` = cantidad de fechas de la temporada actual que tienen puntos cargados (misma regla que la tabla: cualquier fecha con puntos, independientemente de `played`). La comparativa se calcula sobre fechas 1..N en ambas temporadas (la pasada se recorta a N). Si N=0 → estado vacío.
- **Serie Liga (por fecha n, por temporada):**
  - `promedio acumulado` = (suma de puntos acumulados de todos los equipos hasta n) / (cantidad de equipos de esa temporada). Promedio (no suma) para ser justo con distinto número de participantes.
  - `líder acumulado` = máximo acumulado entre equipos hasta n.
  - Salida: 4 series (promedio actual, promedio anterior, líder actual, líder anterior).
- **Serie Cara a cara:** para cada equipo actual, buscar par en pasada por nombre normalizado/alias. Si hay par: acumulado 1..N (actual vs pasada). Si no: listado “sin par”.
- **Bordes:** N=0 vacío; puntos faltantes en una fecha cuentan como 0; empate de líder = máximo valor.

## UI / ruta

- `src/app/comparativa/page.tsx` — server component, `force-dynamic`, metadata “Comparativa”. Lee datos actuales con `getTeams`/`getMatchdays` (`src/lib/data.ts`) + `LAST_SEASON`, calcula con `comparison.ts`.
- `src/components/ComparisonDashboard.tsx` — cliente pequeño (solo toggle de pestañas). Props con datos ya calculados.
- Nav: agregar `["/comparativa", "Comparativa"]` en `src/components/NavLinks.tsx` después de “Cortes”.
- **Encabezado:** eyebrow `Temporadas` + título `Comparativa` + bajada “Ritmo de esta temporada contra la anterior, fecha a fecha.” + nota “Comparando hasta la fecha N”.
- **Pestaña Liga (default):** gráfico de líneas SVG responsive (sin lib). Temporada actual en cian (`--accent`), anterior en magenta; `promedio` sólido, `líder` punteado. Leyenda, hover/tooltip simple, etiquetas de valor final, resumen en tarjetas (promedio/líder a esta altura actual vs anterior y delta ±).
- **Pestaña Cara a cara:** selector de personas con par → gráfico 2 líneas (acumulado 2025 vs 2026) + delta. Bloque “Sin par” (solo esta temporada / ya no participa, incluye Seba).
- **Estilo/accesibilidad:** paleta del sitio (panel/line/Archivo, cian/magenta), sin look genérico. Respeta `prefers-reduced-motion`, focus visible, contraste, chart con `aria-label`/resumen textual no dependiente solo del color.

## Estructura de archivos

- Crear: `src/lib/domain/last-season.ts`, `src/lib/domain/comparison.ts`, `src/lib/domain/comparison.test.ts`, `src/app/comparativa/page.tsx`, `src/components/ComparisonDashboard.tsx`.
- Modificar: `src/components/NavLinks.tsx` (y `src/lib/data.ts` solo si hiciera falta; preferir componer desde la página).
- Sin cambios: Prisma/schema, admin, `package.json`, sheet en vivo.

## Verificación

- `npx vitest run src/lib/domain/comparison.test.ts` y `npm test`.
- `npm run lint` y `npm run build` (compila `/comparativa`).
- Manual: N coincide con la tabla; Liga muestra 4 líneas; Cara a cara empareja Checho↔Agustín Di Nardo y lista a Seba como sin par.

## Fuera de alcance (YAGNI)

Importar temporadas desde admin/DB, más de una temporada histórica, librería de charts, o editar la sheet.
