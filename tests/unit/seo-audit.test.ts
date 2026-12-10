import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS script without types
import { inspect, duplicates } from '../../scripts/seo-audit.mjs';

const page = (head: string, body: string) => `<html><head>${head}</head><body>${body}</body></html>`;
const GOOD_HEAD = '<title>82-0: Draft an NBA Team and Chase a Perfect Season</title><meta name="description" content="Spin a franchise and an era, draft five starters, and see if your team can go 82-0. Free, no sign-up needed."><link rel="canonical" href="https://x.com/games/82-0"><meta property="og:title" content="82-0">';

describe('SEO audit', () => {
  it('passes a well-formed page', () => {
    expect(inspect('https://x.com/games/82-0', 200, page(GOOD_HEAD, '<h1>82-0</h1><img src="a" alt="">')).issues).toEqual([]);
  });
  it('flags the usual problems', () => {
    const r = inspect('https://x.com/a', 200, page('<title>Hi</title><meta name="robots" content="noindex">', '<h1>a</h1><h1>b</h1><img src="x">'));
    expect(r.issues.map((i: { code: string }) => i.code)).toEqual(['title-short', 'description-missing', 'noindex-in-sitemap', 'canonical-missing', 'h1-multiple', 'img-no-alt', 'og-missing']);
  });
  it('reports a bad status and stops', () => {
    expect(inspect('https://x.com/a', 404, '').issues).toEqual([{ code: 'status', detail: '404' }]);
  });
  it('finds shared titles', () => {
    expect(duplicates([{ url: 'a', title: 'T', description: 'D1' }, { url: 'b', title: 'T', description: 'D2' }])).toEqual([{ code: 'title-duplicate', text: 'T', urls: ['a', 'b'] }]);
  });
});
