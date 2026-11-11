import { describe, expect, it } from 'vitest';
import { matchName, nbaCategoryFor, top100Games } from '@/lib/minigames/top100/games';
import { NBA_CATS, statLists } from '@/lib/minigames/top100/data';
import type { TopData, TopEntry } from '@/lib/minigames/top100/data';

const list: TopEntry[] = Array.from({ length: 100 }, (_, i) => ({ rank: i + 1, name: `Player Number${i}`, hint: 'QB · KC', value: 99 - i * 0.1 }));
list[0] = { rank: 1, name: 'Patrick Mahomes II', hint: 'QB · KC', value: 99 };
list[1] = { rank: 2, name: 'Josh Allen', hint: 'QB · BUF', value: 98 };
list[2] = { rank: 3, name: 'Josh Allen', hint: 'EDGE · JAX', value: 97.9 };
list[3] = { rank: 4, name: 'Nikola Jokić', hint: 'C', value: 97 };
const data = { 'nfl-now': list, 'nfl-all': list, 'nba-now': list, 'nba-all': list, 'mlb-now': list, 'mlb-all': list } as TopData;

describe('Top 100', () => {
  it('matches full names, unique last names, accents and suffixes; refuses shared last names', () => {
    expect(matchName(list, 'patrick mahomes')).toBe(1);
    expect(matchName(list, 'Mahomes')).toBe(1);
    expect(matchName(list, 'jokic')).toBe(4);
    expect(matchName(list, 'Allen')).toBe('ambiguous');
    expect(matchName(list, 'Josh Allen')).toBe(2);
    expect(matchName(list, 'Brady')).toBeNull();
    expect(matchName(list, 'al')).toBeNull();
  });
  it('scores players found, then time; hints never include names', () => {
    const g = top100Games[0];
    const p = g.generate('x', data);
    expect(JSON.stringify(g.publicView(p))).not.toContain('Mahomes');
    const fast = g.score(p, { guesses: ['Mahomes', 'jokic', 'nobody'] }, { elapsedMs: 60_000 });
    const slow = g.score(p, { guesses: ['Mahomes', 'jokic'] }, { elapsedMs: 600_000 });
    const more = g.score(p, { guesses: ['Mahomes', 'jokic', 'Player Number50'] }, { elapsedMs: 900_000 });
    expect(fast.summary).toBe('2/100 · 1:00');
    expect(fast.score).toBeGreaterThan(slow.score);
    expect(more.score).toBeGreaterThan(fast.score);
    expect(g.check!(p, { name: 'Allen' }, data)).toMatchObject({ hit: false });
    expect(g.check!(p, { name: 'Mahomes' }, data)).toEqual({ hit: true, rank: 1, name: 'Patrick Mahomes II' });
  });
});

describe('Top 100 NBA categories', () => {
  const rows = Array.from({ length: 130 }, (_, i) => ({ playerId: i, name: `Hooper ${i}`, pos: 'G', season: 2020 + (i % 5), gp: 60, ppg: 10 + (i % 23), rpg: 2 + (i % 11), apg: 1 + (i % 9), spg: 0.5 + (i % 4) * 0.3, bpg: 0.2 + (i % 6) * 0.3 }));
  // Hooper 7 has a second, better scoring season: only his best counts.
  rows.push({ ...rows[7], season: 2026, ppg: 40 });
  const lists = statLists(rows, (r) => `${r.pos} · ${r.season}`);
  const nbaData = { ...data, nbaCats: { now: { rating: list, ...lists }, all: { rating: list, ...lists } } } as TopData;

  it('walks the six categories one a day for Today, the same for everyone', () => {
    const days = ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16'].map((d) => nbaCategoryFor(`mini:top-100-nba-all:${d}`));
    expect(new Set(days).size).toBe(6);
    expect(nbaCategoryFor('mini:top-100-nba-all:2026-11-17')).toBe(days[0]);
    expect(nbaCategoryFor('casual:top-100-nba-all:abc')).toBe(nbaCategoryFor('casual:top-100-nba-all:abc'));
    expect(NBA_CATS.map((c) => c.key)).toEqual(['rating', 'ppg', 'rpg', 'apg', 'spg', 'bpg']);
  });
  it('ranks each player once, by his best season in the stat, and puts the stat in the hint', () => {
    expect(lists.ppg).toHaveLength(100);
    expect(lists.ppg![0]).toMatchObject({ rank: 1, name: 'Hooper 7', value: 40, hint: 'G · 2026 · 40 PPG' });
    expect(new Set(lists.ppg!.map((e) => e.name)).size).toBe(100);
  });
  it('shows the day\'s category and uses its list; other leagues are unchanged', () => {
    const g = top100Games.find((x) => x.slug === 'top-100-nba-all')!;
    const seed = ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16'].map((d) => `mini:top-100-nba-all:${d}`).find((x) => nbaCategoryFor(x) === 'ppg')!;
    const p = g.generate(seed, nbaData) as { list: { name: string }[]; category?: { label: string } };
    expect(p.category?.label).toBe('Points per game');
    expect(p.list[0].name).toBe('Hooper 7');
    expect(g.publicView(p as never)).toMatchObject({ category: 'Points per game' });
    expect(JSON.stringify(g.publicView(p as never))).not.toContain('Hooper');
    // A short category falls back to the overall list.
    const short = { ...nbaData, nbaCats: { now: {}, all: { ppg: lists.ppg!.slice(0, 50) } } } as TopData;
    expect((g.generate(seed, short) as { category?: { label: string } }).category?.label).toBe('Best overall');
    const nfl = top100Games.find((x) => x.slug === 'top-100-nfl-now')!;
    expect((nfl.generate(seed, nbaData) as { category?: unknown }).category).toBeUndefined();
  });
});
