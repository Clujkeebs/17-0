import { describe, expect, it } from 'vitest';
import { SEASON_FULL_GAMES, coachImpact, coachRaw, seasonTerm } from '@/lib/game/formulas';
import { parseRecord, scoreCoaches } from '@/lib/server/coaches';

const base = { teamRosterAvgOvr: 80, recent3yrWinPct: 0.706, playoffAppearances3yr: 3, superBowlWins: 1, yearsWithTeam: 6 };

describe('coach ratings follow this season', () => {
  it('reads ESPN record summaries, ties included', () => {
    expect(parseRecord('2-7')).toEqual({ wins: 2, losses: 7, ties: 0 });
    expect(parseRecord('5-3-1')).toEqual({ wins: 5, losses: 3, ties: 1 });
    expect(parseRecord('')).toBeUndefined();
    expect(parseRecord(undefined)).toBeUndefined();
  });
  it('a losing season costs more than a Super Bowl and three playoff trips are worth', () => {
    const bad = seasonTerm({ wins: 2, losses: 7, ties: 0 });
    expect(bad).toBeLessThan(-(6 + 9));
    expect(seasonTerm({ wins: 7, losses: 2, ties: 0 })).toBeCloseTo(-bad);
    expect(seasonTerm(undefined)).toBe(0);
    expect(seasonTerm({ wins: 0, losses: 0, ties: 0 })).toBe(0);
    // One game in September moves a coach far less than a full half-season.
    expect(Math.abs(seasonTerm({ wins: 0, losses: 1, ties: 0 }))).toBeLessThan(Math.abs(seasonTerm({ wins: 0, losses: SEASON_FULL_GAMES, ties: 0 })) / 4);
    expect(coachRaw({ ...base, season: { wins: 2, losses: 7, ties: 0 } })).toBeLessThan(coachRaw(base));
    expect(coachImpact({ ...base, season: { wins: 9, losses: 0, ties: 0 } })).toBe(99);
  });
  it('ranks current coaches with the season, and leaves legends where they stood', () => {
    // Three current coaches; the best on paper is 2-7 this year. One legend with no team.
    const isCurrent = [true, true, true, false];
    const baseRaw = [70, 60, 50, 65];
    const full = [70 - 33, 60 + 30, 50 + 20, 65];
    const scores = scoreCoaches(full, baseRaw, isCurrent);
    expect(scores[0]).toBe(80);
    expect(scores[1]).toBe(97);
    // The legend sits between the two best coaches on paper, as before the season counted.
    expect(scores[3]).toBe(scoreCoaches(baseRaw, baseRaw, isCurrent)[3]);
  });
});
