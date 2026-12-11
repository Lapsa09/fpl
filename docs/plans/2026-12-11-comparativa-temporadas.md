# Comparativa de Temporadas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Agregar una página `/comparativa` que compare, fecha a fecha “a esta altura”, el ritmo de la temporada actual contra la temporada pasada (promedio y líder de la liga, más cara a cara por persona).

**Architecture:** Los datos de la temporada pasada viven como constante tipada en `src/lib/domain/last-season.ts` (sin DB). La lógica de comparación es pura y testeada en `src/lib/domain/comparison.ts` (recorta ambas temporadas a N = fechas con puntos cargados en la actual, calcula acumulados/promedio/líder y el emparejamiento por alias). La página server (`/comparativa`) compone `getTeams`/`getMatchdays` con esos datos y renderiza un dashboard cliente con dos pestañas y gráficos SVG propios (sin librerías de charts).

**Tech Stack:** Next.js 15 (App Router, server components) + React 19 + TypeScript + Tailwind 4. Vitest (node) para tests de dominio. Sin dependencias nuevas, sin cambios de Prisma/schema.

**Spec:** `docs/plans/2026-12-11-comparativa-temporadas-design.md`

## Global Constraints

- Lógica de negocio nueva en `src/lib/domain/` como funciones puras, con `.test.ts` (misma convención que `standings.ts`/`cuts.ts`).
- “A esta altura” = cantidad de fechas de la temporada actual que tienen puntos cargados (cualquier fecha con `points.length > 0`), independientemente de `played` (misma regla que la tabla). Recortar la temporada pasada a ese N.
- Promedio (no suma total) para comparar ligas con distinta cantidad de participantes.
- Temporada pasada fija en código (constante tipada); sin DB, sin leer la sheet en vivo, sin dependencias nuevas, sin cambios de Prisma/schema/admin.
- Emparejamiento cara a cara determinista por nombre normalizado (trim, minúsculas, sin acentos) + alias explícito: NACHO→Ignacio Abboud, CHECHO→Agustín Di Nardo, DANI→Daniel Ron, MATI→Matias Pasiha, SCA→Tomas Scalella, CASSO→Lautaro Casso, SEBA→sin par.
- Datos fecha 33 de la temporada pasada tomados del 9° corte (Nacho 68, Checho 79, Dani 52, Mati 75, Sca 75, Seba 51, Casso 66); fechas 36-38 en 0 (según sheet).
- Gráficos SVG propios, paleta del sitio (cian `--accent` actual, magenta anterior), respeta `prefers-reduced-motion` y accesibilidad (aria-label/resumen, no depender solo del color).

---
### Task 1: Datos fijos de la temporada pasada

**Files:**
- Create: `src/lib/domain/last-season.ts`

**Interfaces:**
- Produces: `LAST_SEASON: SeasonSnapshot` consumido por `comparison.ts` y la página.
- Tipos (definidos en este archivo, sin tocar `types.ts`):

```ts
export type SeasonTeam = { id: string; name: string };
export type SeasonMatchday = { number: number; points: { teamId: string; points: number }[] };
export type SeasonSnapshot = { label: string; teams: SeasonTeam[]; matchdays: SeasonMatchday[] };
```

- [ ] **Step 1: Crear `src/lib/domain/last-season.ts` con los datos**

```ts
export type SeasonTeam = { id: string; name: string };
export type SeasonMatchday = { number: number; points: { teamId: string; points: number }[] };
export type SeasonSnapshot = { label: string; teams: SeasonTeam[]; matchdays: SeasonMatchday[] };

const teams: SeasonTeam[] = [
  { id: "nacho", name: "Nacho" },
  { id: "checho", name: "Checho" },
  { id: "dani", name: "Dani" },
  { id: "mati", name: "Mati" },
  { id: "sca", name: "Sca" },
  { id: "seba", name: "Seba" },
  { id: "casso", name: "Casso" },
];

// Helper para declarar una fecha en el orden de `teams` (nacho, checho, dani, mati, sca, seba, casso).
function md(number: number, pts: [number, number, number, number, number, number, number]): SeasonMatchday {
  const ids = teams.map((t) => t.id);
  return { number, points: pts.map((points, i) => ({ teamId: ids[i], points })) };
}

export const LAST_SEASON: SeasonSnapshot = {
  label: "Temporada pasada",
  teams,
  matchdays: [
    md(1, [45, 57, 45, 52, 42, 33, 32]),
    md(2, [61, 28, 50, 38, 17, 36, 20]),
    md(3, [53, 57, 33, 47, 38, 25, 32]),
    md(4, [61, 48, 73, 48, 37, 46, 53]),
    md(5, [52, 33, 37, 41, 52, 35, 30]),
    md(6, [30, 38, 37, 35, 25, 41, 58]),
    md(7, [49, 35, 44, 54, 48, 30, 40]),
    md(8, [26, 30, 52, 55, 35, 43, 49]),
    md(9, [59, 37, 39, 48, 52, 46, 48]),
    md(10, [42, 41, 50, 59, 49, 37, 57]),
    md(11, [35, 52, 36, 34, 67, 55, 38]),
    md(12, [23, 62, 39, 70, 25, 56, 55]),
    md(13, [28, 34, 34, 48, 47, 24, 34]),
    md(14, [45, 55, 48, 52, 30, 35, 21]),
    md(15, [65, 37, 39, 33, 61, 59, 60]),
    md(16, [40, 37, 41, 31, 73, 72, 38]),
    md(17, [62, 22, 63, 45, 52, 48, 42]),
    md(18, [57, 36, 25, 31, 45, 50, 47]),
    md(19, [22, 68, 28, 53, 44, 46, 49]),
    md(20, [33, 47, 42, 55, 53, 41, 29]),
    md(21, [28, 47, 66, 40, 44, 29, 39]),
    md(22, [23, 47, 24, 26, 42, 25, 40]),
    md(23, [39, 62, 27, 21, 41, 42, 41]),
    md(24, [48, 48, 43, 45, 54, 55, 37]),
    md(25, [58, 33, 64, 44, 59, 50, 39]),
    md(26, [64, 40, 22, 53, 48, 38, 28]),
    md(27, [31, 38, 61, 45, 44, 39, 47]),
    md(28, [38, 47, 45, 36, 59, 38, 48]),
    md(29, [56, 45, 41, 46, 66, 29, 52]),
    md(30, [49, 26, 46, 41, 52, 33, 50]),
    md(31, [24, 60, 47, 47, 44, 46, 36]),
    md(32, [45, 48, 34, 46, 90, 52, 31]),
    // Fecha 33: valores del 9° CORTE (la grilla TOTALES los tiene en 0 por error de carga).
    md(33, [68, 79, 52, 75, 75, 51, 66]),
    md(34, [41, 34, 48, 31, 41, 38, 43]),
    md(35, [41, 38, 48, 51, 37, 48, 55]),
    md(36, [0, 0, 0, 0, 0, 0, 0]),
    md(37, [0, 0, 0, 0, 0, 0, 0]),
    md(38, [0, 0, 0, 0, 0, 0, 0]),
  ],
};

// Alias explícito (nombre temporada pasada normalizado) -> nombre actual normalizado.
// La comparación real se hace normalizando (trim, lower, sin acentos); este mapa documenta
// los sobrenombres de la temporada pasada frente a los nombres reales de la DB actual.
export const LAST_SEASON_ALIASES: Record<string, string> = {
  nacho: "ignacio abboud",
  checho: "agustin di nardo",
  dani: "daniel ron",
  mati: "matias pasiha",
  sca: "tomas scalella",
  casso: "lautaro casso",
  // seba: sin par en la temporada actual
};
```

- [ ] **Step 2: Verificar que el archivo compila con TypeScript**

Run: `npx tsc --noEmit --pretty false 2>&1 | tail -20`
Expected: sin errores relacionados a `last-season.ts` (puede haber 0 errores en total).

- [ ] **Step 3: Commit**

```bash
git add src/lib/domain/last-season.ts
git commit -m "feat: add last season snapshot data"
```

### Task 2: Logica de comparacion (dominio) + tests

**Files:**
- Create: `src/lib/domain/comparison.ts`
- Test: `src/lib/domain/comparison.test.ts`

- [ ] **Step 1: Escribir el test que falla** (crear `src/lib/domain/comparison.test.ts` con los casos: normalizeName, countPlayedMatchdays, buildLeagueComparison [avg/leader recortado a N, N=0], buildPersonComparisons [alias checho->agustin di nardo, seba sin par, N=0]). Ver el spec para los valores exactos.

- [ ] **Step 2: Correr el test para ver que falla**
Run: `npx vitest run src/lib/domain/comparison.test.ts`
Expected: FAIL (no resuelve ./comparison).

- [ ] **Step 3: Implementar `src/lib/domain/comparison.ts`** con: `normalizeName` (NFD, strip accents, lower, trim, colapsar espacios); `countPlayedMatchdays` (cuenta points.length>0); `round2`; `cumulativeSeries` por equipo hasta N; `buildLeagueComparison` (devuelve `{matchdaysCount, current:{label,points:[{matchday,avgTotal,leaderTotal}]}, previous:{...}}`, avg = suma acumulados / cantidad equipos de ESA temporada); `buildPersonComparisons` (indexa pasado por nombre normalizado y por alias, empareja, genera series 1..N, devuelve `{paired, onlyCurrent, onlyPrevious}`).

- [ ] **Step 4: Correr el test** Run: `npx vitest run src/lib/domain/comparison.test.ts` Expected: PASS (4 tests).

- [ ] **Step 5: Correr todos los tests** Run: `npm test` Expected: PASS.

- [ ] **Step 6: Commit**
```bash
git add src/lib/domain/comparison.ts src/lib/domain/comparison.test.ts
git commit -m "feat: add season comparison domain logic"
```

### Task 3: Dashboard UI + ruta + nav

**Files:**
- Create: `src/components/ComparisonDashboard.tsx`
- Create: `src/app/comparativa/page.tsx`
- Modify: `src/components/NavLinks.tsx`

**Interfaces:**
- `ComparisonDashboard` (client component) props: `{ league: LeagueComparison; paired: PersonComparison[]; onlyCurrent: string[]; onlyPrevious: string[]; matchdaysCount: number; }` (tipos de `comparison.ts`).
- Page server component lee `getTeams()` y `getMatchdays()` de `@/lib/data`, importa `LAST_SEASON, LAST_SEASON_ALIASES` de `@/lib/domain/last-season`, arma la comparación y renderiza `<ComparisonDashboard ... />`.

- [ ] **Step 1: Crear `src/components/ComparisonDashboard.tsx`**

Componente `"use client"` con:
- estado `tab: "liga" | "personas"` (default "liga") y `selected` (key del primer paired).
- **Tab Liga**: gráfico SVG responsive (viewBox 720x360, padding) con 4 polilíneas: promedio actual (cian `#2dd4ff`, sólido, strokeWidth 2.5), promedio anterior (magenta `#f472d0`, sólido), líder actual (cian, punteado `stroke-dasharray="5 4"`), líder anterior (magenta, punteado). Ejes simples (líneas grises, labels de fecha en X, pts en Y), leyenda, y etiquetas con el valor final de cada serie. Debajo tarjetas resumen: promedio a esta altura (actual vs anterior, delta con signo) y líder a esta altura (actual vs anterior, delta). Si `matchdaysCount===0` mostrar mensaje vacío.
- **Tab Cara a cara**: selector (<select>) de personas con par; gráfico SVG 2 líneas (actual cian, anterior magenta) del acumulado del seleccionado + delta final. Debajo bloque “Sin par” listando `onlyCurrent` ("Solo esta temporada") y `onlyPrevious` ("Solo temporada pasada", incluye Seba).
- SVG accesible: `role="img"`, `aria-label` descriptivo, y una `<title>`/texto sr-only con resumen (no depender solo del color). Colores con suficiente contraste sobre fondo oscuro.
- Estilos: panel/border/line del sitio, tipografía existente, sin librerías. Usar `text-accent`, `border-line`, `bg-panel`, `text-muted`.

- [ ] **Step 2: Crear `src/app/comparativa/page.tsx`**

```ts
import { getTeams, getMatchdays } from "@/lib/data";
import { LAST_SEASON, LAST_SEASON_ALIASES } from "@/lib/domain/last-season";
import { buildLeagueComparison, buildPersonComparisons } from "@/lib/domain/comparison";
import { ComparisonDashboard } from "@/components/ComparisonDashboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Comparativa",
  description: "Ritmo de la temporada actual comparado con la temporada pasada, fecha a fecha.",
};

export default async function ComparativaPage() {
  const [teams, matchdays] = await Promise.all([getTeams(), getMatchdays()]);
  const league = buildLeagueComparison({
    currentLabel: "Temporada actual",
    currentTeams: teams,
    currentMatchdays: matchdays,
    previous: LAST_SEASON,
  });
  const { paired, onlyCurrent, onlyPrevious } = buildPersonComparisons({
    currentTeams: teams,
    currentMatchdays: matchdays,
    previous: LAST_SEASON,
    aliases: LAST_SEASON_ALIASES,
  });

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-muted">Temporadas</p>
        <h1 className="mt-2 text-3xl font-black uppercase tracking-tight md:text-4xl">Comparativa</h1>
        <p className="mt-3 max-w-[60ch] leading-relaxed text-muted">
          Ritmo de esta temporada contra la anterior, fecha a fecha.
        </p>
        {league.matchdaysCount > 0 && (
          <p className="mt-2 font-mono text-xs text-muted">
            Comparando hasta la fecha {league.matchdaysCount}.
          </p>
        )}
      </header>
      <ComparisonDashboard
        league={league}
        paired={paired}
        onlyCurrent={onlyCurrent}
        onlyPrevious={onlyPrevious}
        matchdaysCount={league.matchdaysCount}
      />
    </div>
  );
}
```

- [ ] **Step 3: Agregar link en `src/components/NavLinks.tsx`**

Agregar la entrada de comparativa después de Cortes:

```ts
const links = [
  ["/", "Portada"],
  ["/noticias", "Noticias"],
  ["/tabla", "Tabla"],
  ["/cortes", "Cortes"],
  ["/comparativa", "Comparativa"],
] as const;
```

- [ ] **Step 4: Lint + build**

Run: `npm run lint`
Expected: sin errores.

Run: `npm run build`
Expected: build OK, ruta `/comparativa` generada.

- [ ] **Step 5: Test manual rápido (si hay DB local)**

Run: `npm run dev` y abrir /comparativa. Confirmar: N coincide con tabla; tab Liga muestra 4 líneas; tab Cara a cara empareja Agustín Di Nardo↔Checho y lista a Seba como "Solo temporada pasada".

- [ ] **Step 6: Commit**

```bash
git add src/components/ComparisonDashboard.tsx src/app/comparativa/page.tsx src/components/NavLinks.tsx
git commit -m "feat: add season comparison dashboard page"
```

### Task 4: Verificación final

- [ ] **Step 1:** `npm test` (todo verde).
- [ ] **Step 2:** `npm run lint` (sin errores).
- [ ] **Step 3:** `npm run build` (OK).
- [ ] **Step 4:** Confirmar en el diff que NO se tocó `prisma/`, `package.json`, ni rutas admin.
