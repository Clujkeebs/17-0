import { NextResponse } from 'next/server';
import { assetLinks } from '@/lib/android-app';

export const dynamic = 'force-dynamic';

/** Served at /.well-known/assetlinks.json (rewrite in next.config.ts). Lets the Android app open the site full screen, without a browser bar. */
export function GET() {
  return NextResponse.json(assetLinks(), { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
