"use client";

import { useState } from "react";
import type { LeagueComparison, LeagueSeries, PersonComparison } from "@/lib/domain/comparison";

const CURRENT_COLOR = "#2dd4ff";
const PREVIOUS_COLOR = "#f472d0";
const LEADER_CURRENT_COLOR = "#ffc21a";
const LEADER_PREVIOUS_COLOR = "#00e676";
const GRID_COLOR = "#c9b6ea";

const CHART = { width: 720, height: 360, left: 56, right: 84, top: 24, bottom: 44 };
const PLOT_WIDTH = CHART.width - CHART.left - CHART.right;
const PLOT_HEIGHT = CHART.height - CHART.top - CHART.bottom;

const numberFormat = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });
const formatNumber = (value: number) => numberFormat.format(value);

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

function xFor(matchday: number, count: number) {
  if (count <= 1) return CHART.left + PLOT_WIDTH / 2;
  return CHART.left + ((matchday - 1) / (count - 1)) * PLOT_WIDTH;
}

function yFor(value: number, max: number) {
  return CHART.top + PLOT_HEIGHT - (value / max) * PLOT_HEIGHT;
}

/** Redondea el máximo del eje Y a un valor "lindo" y devuelve el paso entre líneas. */
function niceScale(rawMax: number) {
  if (!Number.isFinite(rawMax) || rawMax <= 0) return { max: 10, step: 2 };
  const rough = rawMax / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  const niceResidual = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 2.5 ? 2.5 : residual <= 5 ? 5 : 10;
  const step = niceResidual * magnitude;
  return { max: Math.ceil(rawMax / step) * step, step };
}

function matchdayTicks(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [1];
  const stride = Math.max(1, Math.ceil(count / 10));
  const ticks: number[] = [];
  for (let day = 1; day <= count; day += stride) ticks.push(day);
  if (ticks[ticks.length - 1] !== count) ticks.push(count);
  return ticks;
}

function pathFor(values: (number | null)[], count: number, max: number) {
  const segments: { x: string; y: string }[][] = [];
  let current: { x: string; y: string }[] = [];

  values.forEach((value, index) => {
    if (value == null) {
      if (current.length > 0) segments.push(current);
      current = [];
      return;
    }
    current.push({
      x: xFor(index + 1, count).toFixed(1),
      y: yFor(value, max).toFixed(1),
    });
  });
  if (current.length > 0) segments.push(current);

  return segments
    .map((segment) => {
      const [first, ...rest] = segment;
      const start = `M${first.x} ${first.y}`;
      // Punto aislado: un trazo mínimo con linecap redondo lo dibuja como un punto.
      if (rest.length === 0) return `${start}l0.01 0`;
      return `${start} ${rest.map((point) => `L${point.x} ${point.y}`).join(" ")}`;
    })
    .join(" ");
}

function lastDefined(values: (number | null)[]): number | null {
  for (let index = values.length - 1; index >= 0; index--) {
    const value = values[index];
    if (value != null) return value;
  }
  return null;
}

type ChartLine = {
  key: string;
  label: string;
  color: string;
  dashed: boolean;
  values: (number | null)[];
};

function ChartAxes({
  count,
  max,
  step,
  axisLabel,
}: {
  count: number;
  max: number;
  step: number;
  axisLabel: string;
}) {
  const yTicks: number[] = [];
  for (let value = 0; value <= max + step / 1000; value += step) yTicks.push(round2(value));

  return (
    <>
      <rect
        x={CHART.left}
        y={CHART.top}
        width={PLOT_WIDTH}
        height={PLOT_HEIGHT}
        fill="none"
        stroke={GRID_COLOR}
        strokeOpacity={0.3}
      />
      {yTicks.map((value) => {
        const y = yFor(value, max);
        return (
          <g key={value}>
            <line
              x1={CHART.left}
              x2={CHART.left + PLOT_WIDTH}
              y1={y}
              y2={y}
              stroke={GRID_COLOR}
              strokeOpacity={0.15}
            />
            <text
              x={CHART.left - 10}
              y={y + 4}
              textAnchor="end"
              fontSize={11}
              fontFamily="var(--font-plex)"
              fill={GRID_COLOR}
              fillOpacity={0.8}
            >
              {formatNumber(value)}
            </text>
          </g>
        );
      })}
      {matchdayTicks(count).map((day) => (
        <text
          key={day}
          x={xFor(day, count)}
          y={CHART.top + PLOT_HEIGHT + 20}
          textAnchor="middle"
          fontSize={11}
          fontFamily="var(--font-plex)"
          fill={GRID_COLOR}
          fillOpacity={0.8}
        >
          {day}
        </text>
      ))}
      <text x={CHART.left - 10} y={CHART.top - 10} textAnchor="end" fontSize={10} fill={GRID_COLOR} fillOpacity={0.7}>
        pts
      </text>
      <text
        x={CHART.left + PLOT_WIDTH}
        y={CHART.top + PLOT_HEIGHT + 38}
        textAnchor="end"
        fontSize={10}
        fill={GRID_COLOR}
        fillOpacity={0.7}
      >
        {axisLabel}
      </text>
    </>
  );
}

function EndLabels({ lines, count, max }: { lines: ChartLine[]; count: number; max: number }) {
  const placed = lines
    .map((line) => {
      const value = lastDefined(line.values);
      return value == null ? null : { key: line.key, value, color: line.color, y: yFor(value, max) };
    })
    .filter((entry): entry is { key: string; value: number; color: string; y: number } => entry !== null)
    .sort((a, b) => a.y - b.y);

  const minGap = 15;
  const top = CHART.top;
  const bottom = CHART.top + PLOT_HEIGHT;
  for (let index = 1; index < placed.length; index++) {
    if (placed[index].y - placed[index - 1].y < minGap) {
      placed[index].y = placed[index - 1].y + minGap;
    }
  }
  if (placed.length > 0) {
    const overflow = placed[placed.length - 1].y - bottom;
    if (overflow > 0) for (const entry of placed) entry.y -= overflow;
    const underflow = top - placed[0].y;
    if (underflow > 0) for (const entry of placed) entry.y += underflow;
  }

  const x = xFor(count, count) + 8;
  return (
    <>
      {placed.map((entry) => (
        <text
          key={entry.key}
          x={x}
          y={entry.y + 4}
          fontSize={11}
          fontWeight={600}
          fontFamily="var(--font-plex)"
          fill={entry.color}
        >
          {formatNumber(entry.value)}
        </text>
      ))}
    </>
  );
}

function ChartSvg({ lines, count, max, step, axisLabel, ariaLabel }: {
  lines: ChartLine[];
  count: number;
  max: number;
  step: number;
  axisLabel: string;
  ariaLabel: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={ariaLabel}
      className="block h-auto w-full"
    >
      <title>{ariaLabel}</title>
      <ChartAxes count={count} max={max} step={step} axisLabel={axisLabel} />
      {lines.map((line) => (
        <path
          key={line.key}
          d={pathFor(line.values, count, max)}
          fill="none"
          stroke={line.color}
          strokeWidth={2.5}
          strokeDasharray={line.dashed ? "5 4" : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <EndLabels lines={lines} count={count} max={max} />
    </svg>
  );
}

function LegendItem({ color, dashed, label }: { color: string; dashed: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <svg width={30} height={8} viewBox="0 0 30 8" aria-hidden="true" className="shrink-0">
        <line
          x1={1}
          y1={4}
          x2={29}
          y2={4}
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray={dashed ? "5 4" : undefined}
          strokeLinecap="round"
        />
      </svg>
      <span>{label}</span>
    </li>
  );
}

function ChartLegend({ lines, className }: { lines: ChartLine[]; className?: string }) {
  return (
    <ul className={className ?? "mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted"}>
      {lines.map((line) => (
        <LegendItem
          key={line.key}
          color={line.color}
          dashed={line.dashed}
          label={`${line.label} (${line.dashed ? "punteado" : "sólido"})`}
        />
      ))}
    </ul>
  );
}

function SummaryCard({
  title,
  current,
  previous,
  currentColor = CURRENT_COLOR,
  previousColor = PREVIOUS_COLOR,
}: {
  title: string;
  current: number;
  previous: number;
  currentColor?: string;
  previousColor?: string;
}) {
  const delta = round2(current - previous);
  const positive = delta >= 0;
  return (
    <div className="rounded-2xl border border-line bg-panel/40 p-5">
      <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted">{title}</p>
      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-3xl font-semibold" style={{ color: currentColor }}>
            {formatNumber(current)}
          </p>
          <p className="mt-1 text-xs text-muted">Actual</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-xl font-semibold" style={{ color: previousColor }}>
            {formatNumber(previous)}
          </p>
          <p className="mt-1 text-xs text-muted">Temporada pasada</p>
        </div>
      </div>
      <p className={`mt-4 text-sm font-semibold ${positive ? "text-prize" : "text-danger"}`}>
        {positive ? "+" : "−"}
        {formatNumber(Math.abs(delta))} vs temporada pasada
      </p>
    </div>
  );
}

function lastLeaguePoint(series: LeagueSeries) {
  return series.points[series.points.length - 1] ?? { matchday: 0, avgTotal: 0, leaderTotal: 0 };
}

function LeagueTab({ league, count }: { league: LeagueComparison; count: number }) {
  const lines: ChartLine[] = [
    {
      key: "avg-current",
      label: "Promedio actual",
      color: CURRENT_COLOR,
      dashed: false,
      values: league.current.points.map((point) => point.avgTotal),
    },
    {
      key: "avg-previous",
      label: "Promedio temporada pasada",
      color: PREVIOUS_COLOR,
      dashed: false,
      values: league.previous.points.map((point) => point.avgTotal),
    },
    {
      key: "leader-current",
      label: "Líder actual",
      color: LEADER_CURRENT_COLOR,
      dashed: true,
      values: league.current.points.map((point) => point.leaderTotal),
    },
    {
      key: "leader-previous",
      label: "Líder temporada pasada",
      color: LEADER_PREVIOUS_COLOR,
      dashed: true,
      values: league.previous.points.map((point) => point.leaderTotal),
    },
  ];

  const values = lines.flatMap((line) => line.values).filter((value): value is number => value != null);
  const { max, step } = niceScale(Math.max(0, ...values));
  const current = lastLeaguePoint(league.current);
  const previous = lastLeaguePoint(league.previous);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-panel/40 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">Ritmo acumulado</h2>
          <p className="font-mono text-xs text-muted">Fechas 1–{count}</p>
        </div>
        <ChartSvg
          lines={lines}
          count={count}
          max={max}
          step={step}
          axisLabel="Fecha"
          ariaLabel={`Puntos acumulados de la liga hasta la fecha ${count}: promedio y líder, temporada actual contra temporada pasada.`}
        />
        <ChartLegend lines={lines} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SummaryCard
          title="Promedio a esta altura"
          current={current.avgTotal}
          previous={previous.avgTotal}
          currentColor={CURRENT_COLOR}
          previousColor={PREVIOUS_COLOR}
        />
        <SummaryCard
          title="Líder a esta altura"
          current={current.leaderTotal}
          previous={previous.leaderTotal}
          currentColor={LEADER_CURRENT_COLOR}
          previousColor={LEADER_PREVIOUS_COLOR}
        />
      </div>
    </div>
  );
}

function PersonTab({
  paired,
  count,
  selected,
  onSelect,
}: {
  paired: PersonComparison[];
  count: number;
  selected: string;
  onSelect: (key: string) => void;
}) {
  const active = paired.find((person) => person.key === selected) ?? paired[0] ?? null;

  if (!active) {
    return (
      <div className="rounded-2xl border border-line bg-panel/40 p-6 text-sm text-muted">
        No hay jugadores para comparar en este momento.
      </div>
    );
  }

  const currentValues = active.series.map((point) => point.currentTotal);
  const previousValues = active.series.map((point) => point.previousTotal);
  const allValues = [...currentValues, ...previousValues].filter((value): value is number => value != null);
  const { max, step } = niceScale(Math.max(0, ...allValues));

  const lines: ChartLine[] = [
    { key: "current", label: "Actual", color: CURRENT_COLOR, dashed: false, values: currentValues },
    { key: "previous", label: "Temporada pasada", color: PREVIOUS_COLOR, dashed: false, values: previousValues },
  ];

  const finalCurrent = lastDefined(currentValues);
  const finalPrevious = lastDefined(previousValues);
  const delta =
    finalCurrent != null && finalPrevious != null ? round2(finalCurrent - finalPrevious) : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-panel/40 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <label className="flex flex-col gap-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-muted">
            Jugador
            <select
              value={active.key}
              onChange={(event) => onSelect(event.target.value)}
              className="rounded-xl border border-line bg-panel px-3 py-2 text-sm font-semibold normal-case tracking-normal text-foreground"
            >
              {paired.map((person) => (
                <option key={person.key} value={person.key}>
                  {person.currentName}
                </option>
              ))}
            </select>
          </label>
          <p className="font-mono text-xs text-muted">Fechas 1–{count}</p>
        </div>
        <h2 className="text-lg font-bold">{active.currentName}</h2>
        <ChartSvg
          lines={lines}
          count={count}
          max={max}
          step={step}
          axisLabel="Fecha"
          ariaLabel={`Puntos acumulados de ${active.currentName} hasta la fecha ${count}, temporada actual contra temporada pasada.`}
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ChartLegend
            lines={lines}
            className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted"
          />
          {delta != null && (
            <p className={`text-sm font-semibold ${delta >= 0 ? "text-prize" : "text-danger"}`}>
              Diferencia final: {delta >= 0 ? "+" : "−"}
              {formatNumber(Math.abs(delta))} pts
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function NameList({ names, empty }: { names: string[]; empty: string }) {
  if (names.length === 0) return <p className="mt-2 text-sm text-muted">{empty}</p>;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {names.map((name) => (
        <li key={name} className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted">
          {name}
        </li>
      ))}
    </ul>
  );
}

export function ComparisonDashboard({
  league,
  paired,
  onlyCurrent,
  onlyPrevious,
  matchdaysCount,
}: {
  league: LeagueComparison;
  paired: PersonComparison[];
  onlyCurrent: string[];
  onlyPrevious: string[];
  matchdaysCount: number;
}) {
  const [tab, setTab] = useState<"liga" | "personas">("liga");
  const [selected, setSelected] = useState(paired[0]?.key ?? "");

  if (matchdaysCount === 0) {
    return (
      <div className="rounded-2xl border border-line bg-panel/40 p-8 text-center">
        <p className="text-muted">Todavía no hay fechas cargadas esta temporada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-full border border-line bg-panel/40 p-1" role="group" aria-label="Vista de la comparativa">
        {(
          [
            ["liga", "Liga"],
            ["personas", "Cara a cara"],
          ] as const
        ).map(([value, label]) => {
          const active = tab === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(value)}
              className={
                active
                  ? "rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-ink"
                  : "rounded-full px-4 py-1.5 text-sm font-semibold text-muted transition-colors hover:bg-white/10 hover:text-foreground"
              }
            >
              {label}
            </button>
          );
        })}
      </div>

      {tab === "liga" ? (
        <LeagueTab league={league} count={matchdaysCount} />
      ) : (
        <PersonTab
          paired={paired}
          count={matchdaysCount}
          selected={selected}
          onSelect={setSelected}
        />
      )}

      <div className="grid gap-4 rounded-2xl border border-line bg-panel/40 p-5 sm:grid-cols-2">
        <div>
          <h2 className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted">Solo esta temporada</h2>
          <NameList names={onlyCurrent} empty="Todos tienen par." />
        </div>
        <div>
          <h2 className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted">Solo temporada pasada</h2>
          <NameList names={onlyPrevious} empty="Todos tienen par." />
        </div>
        <p className="text-xs text-muted sm:col-span-2">
          Sin par: no aparecen en la otra temporada, por eso quedan fuera del cara a cara.
        </p>
      </div>
    </div>
  );
}
