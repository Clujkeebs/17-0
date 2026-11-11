import { and, desc, eq, isNotNull, sql as dsql } from 'drizzle-orm';
import { db, schema } from '@/db';
import { currentLine, seasonLabel } from '@/lib/game/eightytwo';
import { MINI_FROM } from '@/lib/game/nba-history';
import { DATASET_TTL_MS, memoAsync } from '@/lib/memo';

/** One ranked entry: the name to find and a hint that does not give it away. */
export interface TopEntry { rank: number; name: string; hint: string; value: number }
export type TopKey = 'nfl-now' | 'nfl-all' | 'nba-now' | 'nba-all' | 'mlb-now' | 'mlb-all';
/**
 * The NBA lists change category every day: the list's own rating (our season value for All-time, the 2K overall for
 * Now) or one box-score stat. All-time is each player's best season in that stat since 1984-85 (40+ games); Now is
 * each 2K-rated player's current line (his latest season with 20+ games).
 */
export type NbaCat = 'rating' | 'ppg' | 'rpg' | 'apg' | 'spg' | 'bpg';
export const NBA_CATS: { key: NbaCat; label: string; unit: string }[] = [
  { key: 'rating', label: 'Best overall', unit: '' },
  { key: 'ppg', label: 'Points per game', unit: 'PPG' },
  { key: 'rpg', label: 'Rebounds per game', unit: 'RPG' },
  { key: 'apg', label: 'Assists per game', unit: 'APG' },
  { key: 'spg', label: 'Steals per game', unit: 'SPG' },
  { key: 'bpg', label: 'Blocks per game', unit: 'BPG' },
];
export type NbaCatLists = Partial<Record<NbaCat, TopEntry[]>>;
export type TopData = Record<TopKey, TopEntry[]> & { nbaCats?: { now: NbaCatLists; all: NbaCatLists } };
type StatRow = { name: string; pos: string; season: number; gp: number; ppg: number; rpg: number; apg: number; spg: number; bpg: number };
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Each player's best season in one stat, ranked: a top 100 for that stat. */
export function statLists<T extends StatRow & { playerId: number }>(rows: T[], hint: (r: T) => string): NbaCatLists {
  const out: NbaCatLists = {};
  for (const c of NBA_CATS) {
    if (c.key === 'rating') continue;
    const stat = c.key as Exclude<NbaCat, 'rating'>;
    const best = new Map<number, T>();
    for (const r of rows) { const b = best.get(r.playerId); if (!b || r[stat] > b[stat]) best.set(r.playerId, r); }
    out[c.key] = rank([...best.values()].filter((r) => r[stat] > 0).map((r) => ({ name: r.name, hint: `${hint(r)} · ${r1(r[stat])} ${c.unit}`, value: r[stat] })));
  }
  return out;
}

const rank = (rows: { name: string; hint: string; value: number }[]): TopEntry[] =>
  rows.sort((a, b) => b.value - a.value).slice(0, 100).map((r, i) => ({ rank: i + 1, ...r }));

/**
 * Six separate top-100 lists, never mixed: today's players and all-time, for each league.
 * NFL now: Madden overall. NFL all-time: retired players' best graded season (ESPN history, 1980+) and the
 * classic legends. NBA now: NBA 2K overall. NBA all-time: best season value since 1984-85. MLB now: this
 * season's value. MLB all-time: best season value since 1970. The two NBA lists also carry a list per category
 * (`nbaCats`), and the game picks one a day. In memory for an hour.
 */
export const loadTop100 = memoAsync(DATASET_TTL_MS, async (): Promise<TopData> => {
  const [nflNow, legends, madLegends, nbaNow, nbaAll, mlbLatest, nbaLines] = await Promise.all([
    db.select({ name: schema.players.fullName, pos: schema.players.position, ovr: schema.players.overallRating, team: schema.teams.abbreviation })
      .from(schema.players).innerJoin(schema.teams, eq(schema.teams.id, schema.players.teamId))
      .where(and(eq(schema.players.isActive, true), eq(schema.players.isAllTimeGreat, false))).orderBy(desc(schema.players.overallRating)).limit(150),
    db.select({ name: schema.nflLegends.fullName, pos: schema.nflLegends.group, season: schema.nflLegends.season, grade: schema.nflLegends.grade, team: schema.teams.abbreviation })
      .from(schema.nflLegends).innerJoin(schema.teams, eq(schema.teams.id, schema.nflLegends.teamId)).catch(() => []),
    db.select({ name: schema.players.fullName, pos: schema.players.position, ovr: schema.players.overallRating }).from(schema.players).where(eq(schema.players.isAllTimeGreat, true)),
    db.select({ name: schema.nbaPlayers.fullName, pos: schema.nbaPlayers.rating2kPosition, r: schema.nbaPlayers.rating2k }).from(schema.nbaPlayers).where(isNotNull(schema.nbaPlayers.rating2k)).orderBy(desc(schema.nbaPlayers.rating2k)).limit(150),
    db.execute<{ name: string; pos: string; season: number; value: number }>(dsql`
      select distinct on (p.id) p.full_name as name, p.position as pos, s.season, s.value from nba_player_seasons s join nba_players p on p.id = s.player_id
      where s.gp >= 40 and s.season >= ${MINI_FROM} order by p.id, s.value desc`).catch(() => []),
    db.select({ s: dsql<number>`max(${schema.mlbPlayerSeasons.season})::int` }).from(schema.mlbPlayerSeasons).catch(() => [{ s: 0 }]),
    db.execute<StatRow & { playerId: number; rated: boolean; pos2k: string | null }>(dsql`
      select p.id as "playerId", p.full_name as name, p.position as pos, p.rating_2k is not null as rated, p.rating_2k_position as pos2k,
             s.season, s.gp, s.ppg, s.rpg, s.apg, s.spg, s.bpg
      from nba_player_seasons s join nba_players p on p.id = s.player_id where s.season >= ${MINI_FROM}`).catch(() => []),
  ]);
  const latest = mlbLatest[0]?.s ?? 0;
  const [mlbNow, mlbAll] = await Promise.all([
    latest ? db.execute<{ name: string; pos: string; value: number }>(dsql`
      select distinct on (p.id) p.full_name as name, s.position as pos, s.value from mlb_player_seasons s join mlb_players p on p.id = s.player_id
      where s.season = ${latest} order by p.id, s.value desc`).catch(() => []) : [],
    db.execute<{ name: string; pos: string; season: number; value: number }>(dsql`
      select distinct on (p.id) p.full_name as name, s.position as pos, s.season, s.value from mlb_player_seasons s join mlb_players p on p.id = s.player_id
      order by p.id, s.value desc`).catch(() => []),
  ]);
  // A legend can be graded with several franchises; keep his best.
  const bestLegend = new Map<string, { name: string; hint: string; value: number }>();
  for (const l of legends) { const b = bestLegend.get(l.name); if (!b || l.grade > b.value) bestLegend.set(l.name, { name: l.name, hint: `${l.pos} · ${l.team} · ${l.season}`, value: l.grade }); }
  for (const m of madLegends) if (!bestLegend.has(m.name)) bestLegend.set(m.name, { name: m.name, hint: `${m.pos} · Legend`, value: m.ovr });
  const data: TopData = {
    'nfl-now': rank(nflNow.map((p) => ({ name: p.name, hint: `${p.pos} · ${p.team}`, value: p.ovr }))),
    'nfl-all': rank([...bestLegend.values()]),
    'nba-now': rank(nbaNow.map((p) => ({ name: p.name, hint: p.pos ?? '', value: p.r! }))),
    'nba-all': rank([...nbaAll].map((p) => ({ name: p.name, hint: `${p.pos} · ${seasonLabel(p.season)}`, value: p.value }))),
    'mlb-now': rank([...mlbNow].map((p) => ({ name: p.name, hint: `${p.pos} · ${latest}`, value: p.value }))),
    'mlb-all': rank([...mlbAll].map((p) => ({ name: p.name, hint: `${p.pos} · ${p.season}`, value: p.value }))),
  };
  // The NBA categories. A season stored under two teams carries the same line twice; the best-per-player pick keeps one.
  const lines = [...nbaLines];
  const allTime = statLists(lines.filter((r) => r.gp >= 40), (r) => `${r.pos} · ${seasonLabel(r.season)}`);
  const byPlayer = new Map<number, typeof lines>();
  for (const r of lines) if (r.rated) byPlayer.set(r.playerId, [...(byPlayer.get(r.playerId) ?? []), r]);
  const current = [...byPlayer.values()].flatMap((ls) => { const c = currentLine(ls); return c ? [c] : []; });
  const now = statLists(current, (r) => `${r.pos2k ?? r.pos} · ${seasonLabel(r.season)}`);
  data.nbaCats = { now: { rating: data['nba-now'], ...now }, all: { rating: data['nba-all'], ...allTime } };
  return data;
});
