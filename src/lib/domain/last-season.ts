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
