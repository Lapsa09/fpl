import type { SeasonSnapshot, SeasonTeam } from "./last-season";

export type LeaguePoint = { matchday: number; avgTotal: number; leaderTotal: number };
export type LeagueSeries = { label: string; points: LeaguePoint[] };
export type LeagueComparison = {
  matchdaysCount: number;
  current: LeagueSeries;
  previous: LeagueSeries;
};

export type PersonSeries = {
  matchday: number;
  currentTotal: number | null;
  previousTotal: number | null;
};
export type PersonComparison = {
  key: string;
  currentName: string;
  previousName: string | null;
  series: PersonSeries[];
};

type TeamLike = { id: string; name?: string };
type MatchdayLike = { points: { teamId: string; points: number }[] };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Normaliza un nombre: sin acentos, minúsculas, sin espacios sobrantes. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/** Cuenta fechas con al menos un punto cargado (ignora el flag `played`). */
export function countPlayedMatchdays(matchdays: { points: { points: number }[] }[]): number {
  return matchdays.filter((matchday) => matchday.points.length > 0).length;
}

/**
 * Totales acumulados por equipo hasta `count` fechas (índice 0 = fecha 1).
 * Las fechas sin puntos para un equipo suman 0.
 */
function cumulativeTotals(
  teams: TeamLike[],
  matchdays: MatchdayLike[],
  count: number,
): Map<string, number[]> {
  const series = new Map<string, number[]>();
  for (const team of teams) series.set(team.id, []);

  for (let i = 0; i < count; i++) {
    const matchday = matchdays[i];
    for (const team of teams) {
      const values = series.get(team.id)!;
      const previous = i > 0 ? values[i - 1] : 0;
      const row = matchday?.points.find((entry) => entry.teamId === team.id);
      values.push(previous + (row?.points ?? 0));
    }
  }

  return series;
}

function buildLeagueSeries(
  label: string,
  teams: TeamLike[],
  matchdays: MatchdayLike[],
  count: number,
): LeagueSeries {
  if (count === 0 || teams.length === 0) {
    return { label, points: [] };
  }

  const totals = cumulativeTotals(teams, matchdays, count);
  const points: LeaguePoint[] = [];

  for (let i = 0; i < count; i++) {
    let sum = 0;
    let leader = 0;
    for (const team of teams) {
      const value = totals.get(team.id)![i];
      sum += value;
      if (value > leader) leader = value;
    }
    points.push({
      matchday: i + 1,
      avgTotal: Math.round(sum / teams.length),
      leaderTotal: leader,
    });
  }

  return { label, points };
}

/**
 * Compara la liga actual con la temporada pasada "a esta altura" (N = fechas
 * jugadas en la temporada actual), devolviendo el promedio y el líder acumulados.
 */
export function buildLeagueComparison(args: {
  currentLabel: string;
  currentTeams: { id: string; name: string }[];
  currentMatchdays: { number?: number; points: { teamId: string; points: number }[] }[];
  previous: SeasonSnapshot;
}): LeagueComparison {
  const count = countPlayedMatchdays(args.currentMatchdays);

  return {
    matchdaysCount: count,
    current: buildLeagueSeries(args.currentLabel, args.currentTeams, args.currentMatchdays, count),
    previous: buildLeagueSeries(args.previous.label, args.previous.teams, args.previous.matchdays, count),
  };
}

/**
 * Empareja personas de la temporada actual con la pasada por nombre normalizado
 * o alias explícito, y arma las series acumuladas de cada par hasta N fechas.
 * El match se hace por nombre de participante (manager), no por nombre de equipo.
 */
export function buildPersonComparisons(args: {
  currentTeams: { id: string; name: string; manager: string }[];
  currentMatchdays: { points: { teamId: string; points: number }[] }[];
  previous: SeasonSnapshot;
  aliases: Record<string, string>;
}): { paired: PersonComparison[]; onlyCurrent: string[]; onlyPrevious: string[] } {
  const count = countPlayedMatchdays(args.currentMatchdays);
  const currentTotals = cumulativeTotals(args.currentTeams, args.currentMatchdays, count);
  const previousTotals = cumulativeTotals(args.previous.teams, args.previous.matchdays, count);

  const previousByName = new Map<string, SeasonTeam>();
  for (const team of args.previous.teams) {
    previousByName.set(normalizeName(team.name), team);
  }

  // alias (nombre pasado normalizado) -> equipo pasado, indexado por nombre de participante actual normalizado
  const aliasToPrevious = new Map<string, SeasonTeam>();
  for (const [pastName, currentName] of Object.entries(args.aliases)) {
    const team = previousByName.get(normalizeName(pastName));
    if (team) aliasToPrevious.set(normalizeName(currentName), team);
  }

  const paired: PersonComparison[] = [];
  const onlyCurrent: string[] = [];
  const matchedPreviousIds = new Set<string>();

  for (const team of args.currentTeams) {
    const key = normalizeName(team.manager);
    const previousTeam = previousByName.get(key) ?? aliasToPrevious.get(key);

    if (!previousTeam) {
      onlyCurrent.push(team.manager);
      continue;
    }

    matchedPreviousIds.add(previousTeam.id);
    const currentSeries = currentTotals.get(team.id)!;
    const previousSeries = previousTotals.get(previousTeam.id)!;
    const series: PersonSeries[] = [];

    for (let i = 0; i < count; i++) {
      series.push({
        matchday: i + 1,
        currentTotal: currentSeries[i],
        previousTotal: previousSeries[i],
      });
    }

    paired.push({
      key: team.id,
      currentName: team.manager,
      previousName: previousTeam.name,
      series,
    });
  }

  const onlyPrevious = args.previous.teams
    .filter((team) => !matchedPreviousIds.has(team.id))
    .map((team) => team.name);

  return { paired, onlyCurrent, onlyPrevious };
}
