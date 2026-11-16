import { eq, sql as dsql } from 'drizzle-orm';
import { db, schema } from '@/db';
import { coachRaw, type CoachInputs } from '@/lib/game/formulas';
import { invalidatePrefix } from './redis';

const HISTORY_CAP = 104; // two years of weekly recomputes

/** "7-2" or "5-3-1" from ESPN's recordSummary. */
export function parseRecord(summary: string | undefined): CoachInputs['season'] | undefined {
  const m = summary?.trim().match(/^(\d+)-(\d+)(?:-(\d+))?$/);
  return m ? { wins: +m[1], losses: +m[2], ties: m[3] ? +m[3] : 0 } : undefined;
}

/**
 * Each NFL team's record this season, from ESPN's public team endpoint (the same team codes the roster sync uses).
 * A team ESPN cannot answer for is left out, and its coach is scored without the season.
 */
export async function fetchTeamRecords(fetchImpl: typeof fetch = fetch): Promise<Map<number, NonNullable<CoachInputs['season']>>> {
  const teams = await db.select().from(schema.teams);
  const out = new Map<number, NonNullable<CoachInputs['season']>>();
  await Promise.all(teams.map(async (t) => {
    const code = t.logoUrl?.match(/\/nfl\/500\/([a-z]+)\.png/)?.[1] ?? t.abbreviation.toLowerCase();
    try {
      const res = await fetchImpl(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/${code}`, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) return;
      const body = (await res.json()) as { team?: { record?: { items?: { type?: string; summary?: string }[] } } };
      const rec = parseRecord(body.team?.record?.items?.find((i) => i.type === 'total')?.summary);
      if (rec) out.set(t.id, rec);
    } catch { /* scored without the season */ }
  }));
  return out;
}

/**
 * Turns raw composites into the 80-99 scores. The raw formula bunches up, so current head coaches are graded by rank,
 * evenly spread from 80 (worst) to 97 (best): a coach is part of the team you draft, so none reads as a liability.
 * Current coaches rank on `full` (this season included). Legends (no team, no season) rank on `base` against the
 * current coaches' `base`, as they always did, so a hot or cold season never moves them; above the best they get 99 at most.
 */
export function scoreCoaches(full: number[], base: number[], isCurrent: boolean[]): number[] {
  const rankIn = (pool: number[], v: number) => {
    const n = pool.length;
    if (n < 2) return 88;
    const below = pool.filter((x) => x < v).length, same = pool.filter((x) => x === v).length;
    const rank = (below + Math.max(0, same - 1) / 2) / (n - 1);
    const extra = v > pool[n - 1] ? 2 : 0;
    return Math.round(Math.min(99, 80 + Math.min(1, rank) * 17 + extra));
  };
  const curFull = full.filter((_, i) => isCurrent[i]).sort((x, y) => x - y);
  const curBase = base.filter((_, i) => isCurrent[i]).sort((x, y) => x - y);
  return full.map((v, i) => (isCurrent[i] ? rankIn(curFull, v) : rankIn(curBase, base[i])));
}

/**
 * Recompute every coach's impact score from current roster strength, stored record inputs and this season's record.
 * Coaches without a team (historical) are scored against the league-average roster.
 * Appends to impact_history and returns the number of coaches updated.
 */
export async function recomputeCoachImpact(fetchImpl: typeof fetch = fetch): Promise<number> {
  const avgRows = await db.select({ teamId: schema.players.teamId, avg: dsql<number>`avg(${schema.players.overallRating})::float` })
    .from(schema.players).where(eq(schema.players.isActive, true)).groupBy(schema.players.teamId);
  const avgs = new Map<number, number>();
  for (const r of avgRows) if (r.teamId != null) avgs.set(r.teamId, Number(r.avg));
  const leagueAvg = avgs.size ? [...avgs.values()].reduce((a, b) => a + b, 0) / avgs.size : 75;

  const coaches = await db.select().from(schema.coaches);
  const records = await fetchTeamRecords(fetchImpl).catch(() => new Map<number, NonNullable<CoachInputs['season']>>());
  const at = new Date().toISOString();
  const inputs = coaches.map((c): CoachInputs => ({
    teamRosterAvgOvr: c.teamId != null ? avgs.get(c.teamId) ?? leagueAvg : leagueAvg,
    recent3yrWinPct: c.recent3yrWinPct / 1000,
    playoffAppearances3yr: c.playoffAppearances3yr,
    superBowlWins: c.superBowlWins,
    yearsWithTeam: c.yearsWithTeam,
    season: c.teamId != null ? records.get(c.teamId) : undefined,
  }));
  const scores = scoreCoaches(inputs.map((x) => coachRaw(x)), inputs.map((x) => coachRaw({ ...x, season: undefined })), coaches.map((c) => c.teamId != null));
  const currentScores = scores.filter((_, i) => coaches[i].teamId != null);
  if (currentScores.length) {
    console.log(`[coaches] recomputed ${coaches.length}: current head coaches ${Math.min(...currentScores)}-${Math.max(...currentScores)} (n=${currentScores.length}), season records ${records.size}/32`);
  }
  for (const [i, c] of coaches.entries()) {
    const score = scores[i];
    const impactHistory = [...(c.impactHistory ?? []), { at, score }].slice(-HISTORY_CAP);
    await db.update(schema.coaches).set({ coachImpactScore: score, impactHistory }).where(eq(schema.coaches.id, c.id));
  }
  try { await invalidatePrefix('coaches:'); } catch { /* cache is best-effort */ }
  return coaches.length;
}
