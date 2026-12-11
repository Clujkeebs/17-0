import type { ReelTeam } from '@/components/game/Reel';
import type { Metadata } from 'next';
import { SeventeenGame } from '@/components/game/SeventeenGame';
import { getTeams } from '@/lib/server/data';
import { auth } from '@/auth';
import { fantasyReady, todaysResult } from '@/lib/server/games';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { absolute: '17-0 | Unbeaten' },
  description: 'Spin six teams, draft a perfect season. Just the game.',
  // Same game as /games/17-0, so search engines credit that page.
  alternates: { canonical: '/games/17-0' },
};

/** The mini version: 17-0 and nothing else. Same game, modes and scoring as /games/17-0. */
export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const sp = await searchParams;
  const session = await auth().catch(() => null);
  const userId = session?.user?.id ?? null;
  const playedTodayId = userId ? await todaysResult(userId, '17-0').catch(() => null) : null;
  const asked = sp.mode === 'casual' ? 'casual' : sp.mode === 'today' ? 'today' : null;
  const initialMode = asked ?? (userId && !playedTodayId ? 'today' : 'casual');
  let pool: ReelTeam[] = [];
  try { pool = (await getTeams()).map((t) => ({ id: t.id, abbreviation: t.abbreviation, city: t.city, name: t.name, color: t.primaryColor, logoUrl: t.logoUrl })); } catch { /* reel falls back */ }
  const fantasy = await fantasyReady().catch(() => false);
  return <SeventeenGame reelPool={pool} signedIn={!!userId} playedTodayId={playedTodayId} initialMode={initialMode} modeFromLink={!!asked} fantasyReady={fantasy} challenge={null} />;
}
