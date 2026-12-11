import { describe, expect, it } from "vitest";
import {
  buildLeagueComparison,
  buildPersonComparisons,
  countPlayedMatchdays,
  normalizeName,
} from "./comparison";
import type { SeasonSnapshot } from "./last-season";

const previous: SeasonSnapshot = {
  label: "Temporada pasada",
  teams: [
    { id: "nacho", name: "Nacho" },
    { id: "checho", name: "Checho" },
    { id: "seba", name: "Seba" },
  ],
  matchdays: [
    { number: 1, points: [{ teamId: "nacho", points: 10 }, { teamId: "checho", points: 20 }, { teamId: "seba", points: 30 }] },
    { number: 2, points: [{ teamId: "nacho", points: 40 }, { teamId: "checho", points: 10 }, { teamId: "seba", points: 20 }] },
    { number: 3, points: [{ teamId: "nacho", points: 5 }, { teamId: "checho", points: 5 }, { teamId: "seba", points: 5 }] },
  ],
};

const currentTeams = [
  { id: "t1", name: "Equipo Nacho", manager: "Ignacio Abboud" },
  { id: "t2", name: "Equipo Checho", manager: "Agustín Di Nardo" },
  { id: "t3", name: "Equipo Nuevo", manager: "Nuevo Jugador" },
];

const currentMatchdays = [
  { points: [{ teamId: "t1", points: 60 }, { teamId: "t2", points: 30 }, { teamId: "t3", points: 15 }] },
  { points: [{ teamId: "t1", points: 10 }, { teamId: "t2", points: 20 }, { teamId: "t3", points: 25 }] },
  // fecha 3 sin puntos cargados -> no cuenta
  { points: [] },
];

const aliases = {
  nacho: "ignacio abboud",
  checho: "agustin di nardo",
};

describe("normalizeName", () => {
  it("lowercases, trims and strips accents", () => {
    expect(normalizeName("  Agustín  Di Nardo ")).toBe("agustin di nardo");
    expect(normalizeName("NACHO")).toBe("nacho");
  });
});

describe("countPlayedMatchdays", () => {
  it("counts matchdays that have any points regardless of played flag", () => {
    expect(countPlayedMatchdays(currentMatchdays)).toBe(2);
    expect(countPlayedMatchdays([])).toBe(0);
  });
});

describe("buildLeagueComparison", () => {
  it("computes avg and leader cumulative totals up to N current matchdays", () => {
    const result = buildLeagueComparison({
      currentLabel: "Temporada actual",
      currentTeams,
      currentMatchdays,
      previous,
    });
    expect(result.matchdaysCount).toBe(2);
    // current: md1 totals 60,30,15 (avg 35, leader 60); md2 cum 70,50,40 (avg 53.33, leader 70)
    expect(result.current.points).toEqual([
      { matchday: 1, avgTotal: 35, leaderTotal: 60 },
      { matchday: 2, avgTotal: 53.33, leaderTotal: 70 },
    ]);
    // previous recortado a 2 fechas, 3 equipos: md1 10,20,30 (avg 20, leader 30); md2 cum 50,30,50 (avg 43.33, leader 50)
    expect(result.previous.points).toEqual([
      { matchday: 1, avgTotal: 20, leaderTotal: 30 },
      { matchday: 2, avgTotal: 43.33, leaderTotal: 50 },
    ]);
  });

  it("returns empty series when current season has no played matchdays", () => {
    const result = buildLeagueComparison({
      currentLabel: "Temporada actual",
      currentTeams,
      currentMatchdays: [{ points: [] }],
      previous,
    });
    expect(result.matchdaysCount).toBe(0);
    expect(result.current.points).toEqual([]);
    expect(result.previous.points).toEqual([]);
  });
});

describe("buildPersonComparisons", () => {
  it("pairs by alias and lists unpaired on both sides", () => {
    const { paired, onlyCurrent, onlyPrevious } = buildPersonComparisons({
      currentTeams,
      currentMatchdays,
      previous,
      aliases,
    });
    expect(paired.map((p) => p.currentName)).toEqual(["Ignacio Abboud", "Agustín Di Nardo"]);
    expect(paired[0].previousName).toBe("Nacho");
    expect(paired[0].series).toEqual([
      { matchday: 1, currentTotal: 60, previousTotal: 10 },
      { matchday: 2, currentTotal: 70, previousTotal: 50 },
    ]);
    expect(paired[1].series).toEqual([
      { matchday: 1, currentTotal: 30, previousTotal: 20 },
      { matchday: 2, currentTotal: 50, previousTotal: 30 },
    ]);
    expect(onlyCurrent).toEqual(["Nuevo Jugador"]);
    expect(onlyPrevious).toEqual(["Seba"]);
  });

  it("returns no pairs when no matchdays played", () => {
    const { paired, onlyCurrent, onlyPrevious } = buildPersonComparisons({
      currentTeams,
      currentMatchdays: [{ points: [] }],
      previous,
      aliases,
    });
    expect(paired.every((p) => p.series.length === 0)).toBe(true);
    expect(onlyCurrent).toEqual(["Nuevo Jugador"]);
    expect(onlyPrevious).toEqual(["Seba"]);
  });
});
