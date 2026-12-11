import { NextResponse } from 'next/server';

/** Install manifest for the mini site (/play): opens straight into 17-0 and installs as its own app next to the full one. */
export function GET() {
  return NextResponse.json({
    id: '/play',
    name: '17-0 by Unbeaten',
    short_name: '17-0',
    description: 'Spin six teams, draft a perfect season.',
    start_url: '/play?source=app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0A0A0A',
    theme_color: '#0A0A0A',
    categories: ['games', 'sports'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' } });
}
