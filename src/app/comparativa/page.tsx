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
