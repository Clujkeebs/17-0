import { expect, test } from '@playwright/test';
import postgres from 'postgres';
import Redis from 'ioredis';

// The Undefeated view ranks who has gone undefeated the most in a draft game (17-0, 82-0, 162-0, 44-0). Rows are written
// straight to the database so every case is exact: the Casual cap, flagged results, a hidden player and Hard. Boards are
// cached in Redis under `cache:lb:...`, so the specs clear those keys after seeding.
test.describe.configure({ mode: 'serial' });
const sql = postgres(process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/gridiron', { max: 1 });

const stamp = String(Date.now()).slice(-7);
const P = `ud${stamp}`;
const names = { a: `${P}_ann`, b: `${P}_bo`, c: `${P}_cy`, d: `${P}_dee`, e: `${P}_eve` };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
// Noon Eastern on a day offset from today, so a day's results never straddle midnight.
const noon = (daysAgo: number) => sql`((date_trunc('day', now() at time zone 'America/New_York') - make_interval(days => ${daysAgo}) + interval '12 hours') at time zone 'America/New_York')`;

async function result(user: string, game: string, wins: number, opts: { daily?: boolean; hard?: boolean; flagged?: boolean; daysAgo?: number; minute?: number } = {}) {
  const [u] = await sql`select id from user_accounts where username = ${user}`;
  await sql`insert into game_results (user_id, username, game_type, is_daily, daily_date, result_data, score, flagged, created_at)
    values (${u.id}, ${user}, ${game}, ${!!opts.daily}, ${opts.daily ? today() : null}, ${sql.json({ wins, hard: !!opts.hard })}, ${wins * 1000},
      ${!!opts.flagged}, ${noon(opts.daysAgo ?? 0)} + make_interval(mins => ${opts.minute ?? 0}))`;
}

async function mini(user: string, game: string, perfect: boolean, opts: { daily?: boolean; minute?: number } = {}) {
  const [u] = await sql`select id from user_accounts where username = ${user}`;
  await sql`insert into game_results (user_id, username, game_type, is_daily, daily_date, result_data, score, flagged, created_at)
    values (${u.id}, ${user}, ${game}, ${!!opts.daily}, ${opts.daily ? today() : null}, ${sql.json({ summary: perfect ? '5/5' : '3/5', detail: {}, perfect })}, 5,
      false, ${noon(0)} + make_interval(mins => ${opts.minute ?? 0}))`;
}

test.beforeAll(async () => {
  for (const n of Object.values(names)) await sql`insert into user_accounts (username, email, display_name) values (${n}, ${n + '@x.test'}, ${n})`;
  await sql`update user_accounts set lb_hidden = true where username = ${names.e}`;
  // Ann: three perfect 17-0 seasons on three days (one on Hard), a 16-1, and one perfect 82-0.
  await result(names.a, '17-0', 17, { daysAgo: 2, hard: true });
  await result(names.a, '17-0', 17, { daysAgo: 1 });
  await result(names.a, '17-0', 17, { daysAgo: 0 });
  await result(names.a, '17-0', 16, { daysAgo: 0, minute: 5 });
  await result(names.a, '82-0', 82, { daysAgo: 0 });
  // Bo: seven Casual perfects in one day (only five count) and a ranked Today perfect: six in all.
  for (let i = 0; i < 7; i++) await result(names.b, '17-0', 17, { minute: i });
  await result(names.b, '17-0', 17, { daily: true, minute: 30 });
  // Cy: four perfect seasons on four days, two of them on Hard.
  for (let d = 0; d < 4; d++) await result(names.c, '17-0', 17, { daysAgo: d + 3, hard: d < 2 });
  // Dee's perfect seasons are flagged, and Eve is hidden from boards: neither appears.
  for (let i = 0; i < 3; i++) await result(names.d, '17-0', 17, { flagged: true, daysAgo: i });
  for (let i = 0; i < 10; i++) await result(names.e, '17-0', 17, { daysAgo: i });
  // Cy's mini games, for the Overall Perfect column only: seven Casual perfects in one day across different games (five
  // count, the cap is shared by the mini games), a Today perfect, a mini that was not perfect, and a Build a Player row
  // carrying a stray perfect flag (never counts). The Undefeated boards and his profile still say four.
  const minis = ['higher-lower', 'rank-em', 'connections', 'top-ten', 'grid', 'name-that-team', 'mystery-player'];
  for (let i = 0; i < minis.length; i++) await mini(names.c, minis[i], true, { minute: i });
  await mini(names.c, 'higher-lower', true, { daily: true, minute: 30 });
  await mini(names.c, 'rank-em', false, { minute: 40 });
  await mini(names.c, 'build-a-player', true, { minute: 50 });
  // Ann's Build a Player: one that matched its board's best build (counts on Overall) and one that fell short.
  for (const [rating, best, minute] of [[88.4, 88.4, 20], [80.2, 88.4, 25]]) {
    const [u] = await sql`select id from user_accounts where username = ${names.a}`;
    await sql`insert into game_results (user_id, username, game_type, is_daily, daily_date, result_data, score, flagged, created_at)
      values (${u.id}, ${names.a}, 'build-a-player', false, null, ${sql.json({ rating, best, position: 'QB' })}, ${Math.round(rating * 10)}, false, ${noon(0)} + make_interval(mins => ${minute}))`;
  }
  const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
  for (const k of [...await redis.keys('cache:lb:perfect:*'), ...await redis.keys('cache:lb:all:*')]) await redis.del(k);
  redis.disconnect();
});

test.afterAll(async () => {
  await sql`delete from game_results where username like ${P + '%'}`;
  await sql`delete from user_accounts where username like ${P + '%'}`;
  const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
  for (const k of await redis.keys('cache:lb:perfect:*')) await redis.del(k);
  redis.disconnect();
  await sql.end();
});

/** Rank, name and count for this run's players only, in board order. */
async function board(page: import('@playwright/test').Page, url: string) {
  await page.goto(url);
  const rows = page.locator('.lb-table tbody tr').filter({ hasText: P });
  return rows.evaluateAll((trs) => trs.map((tr) => ({ name: tr.querySelector('.nm')?.textContent?.trim() ?? '', count: Number(tr.querySelector('td.num strong')?.textContent) })));
}

test('17-0 Undefeated ranks perfect seasons, Casual capped at five a day, and leaves out flagged and hidden players', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('gl-cookie-ack', '1'); });
  const rows = await board(page, '/leaderboard?game=17-0&period=undefeated');
  // Bo 5 + 1 Today, Cy 4, Ann 3. Dee (flagged) and Eve (hidden) are absent.
  expect(rows.map((r) => [r.name.replace(P + '_', ''), r.count])).toEqual([['bo', 6], ['cy', 4], ['ann', 3]]);
  await expect(page.locator('.eyebrow').first()).toContainText('17-0 · Undefeated');
  await expect(page.getByRole('navigation', { name: 'Period' }).getByRole('link', { name: 'Undefeated' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText(/capped at 5 a day/)).toBeVisible();
});

test('Hard mode only counts Hard perfect seasons', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('gl-cookie-ack', '1'); });
  const rows = await board(page, '/leaderboard?game=17-0&period=undefeated&hard=1');
  expect(rows.map((r) => [r.name.replace(P + '_', ''), r.count])).toEqual([['cy', 2], ['ann', 1]]);
});

test('each draft game has its own board, and a game with no perfect season has no Undefeated view', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('gl-cookie-ack', '1'); });
  const rows = await board(page, '/leaderboard?game=82-0&period=undefeated');
  expect(rows.map((r) => [r.name.replace(P + '_', ''), r.count])).toEqual([['ann', 1]]);
  for (const g of ['162-0', '44-0']) {
    expect(await board(page, `/leaderboard?game=${g}&period=undefeated`), `${g} has none of this run's players`).toEqual([]);
    await expect(page.getByRole('navigation', { name: 'Period' }).getByRole('link', { name: 'Undefeated' })).toBeVisible();
  }
  await page.goto('/leaderboard?game=higher-lower&period=undefeated');
  await expect(page.getByRole('navigation', { name: 'Period' }).getByRole('link', { name: 'Undefeated' })).toHaveCount(0);
  // The other views are untouched.
  await expect(page.getByRole('navigation', { name: 'Period' }).getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
});

test('the profile counts perfect seasons in every draft game, the way the boards do', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('gl-cookie-ack', '1'); });
  await page.goto(`/u/${names.a}`);
  // Ann: three in 17-0 and one in 82-0.
  await expect(page.locator('.stat', { hasText: 'Perfect seasons' }).locator('.v')).toHaveText('4');
  await page.goto(`/u/${names.b}`);
  await expect(page.locator('.stat', { hasText: 'Perfect seasons' }).locator('.v')).toHaveText('6');
});

test('the Overall board counts each player\'s perfect games, draft seasons and mini games', async ({ request }) => {
  const found = new Map<string, number>();
  for (let page = 1; page <= 20 && found.size < 3; page++) {
    const body = await (await request.get(`/api/leaderboard/all-time?page=${page}`)).json() as { rows: { username: string; perfect: number }[] };
    for (const r of body.rows) if (r.username.startsWith(P)) found.set(r.username.replace(P + '_', ''), r.perfect);
    if (body.rows.length < 50) break;
  }
  // Ann three in 17-0, one in 82-0 and a best-possible Build a Player; Bo five Casual (the cap) and one Today; Cy four seasons plus five Casual minis and
  // one Today mini. Dee's are flagged, Eve is hidden.
  expect(Object.fromEntries(found)).toEqual({ ann: 5, bo: 6, cy: 10 });
});
