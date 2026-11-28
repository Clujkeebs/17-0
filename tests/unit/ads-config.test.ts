import { describe, expect, it } from 'vitest';
import { ga4Id, growSiteId, ga4InitScript, growInitScript } from '@/lib/ads';

describe('ad network config', () => {
  it('is off by default', () => {
    expect(ga4Id('')).toBe('');
    expect(growSiteId('')).toBe('');
  });
  it('accepts real-looking IDs and trims them', () => {
    expect(ga4Id(' G-AB12CD34EF ')).toBe('G-AB12CD34EF');
    expect(growSiteId('U2l0ZTo0Zjk1YjMx')).toBe('U2l0ZTo0Zjk1YjMx');
  });
  it('rejects anything that could break out of the script', () => {
    expect(ga4Id("G-1');alert(1)//")).toBe('');
    expect(ga4Id('UA-12345-1')).toBe('');
    expect(growSiteId('abc"></script><script>x')).toBe('');
  });
  it('puts the ID into the loaders as a string literal', () => {
    expect(ga4InitScript('G-AB12CD34EF')).toContain(`gtag('config',"G-AB12CD34EF"`);
    expect(ga4InitScript('G-AB12CD34EF')).toContain('allow_google_signals:false');
    expect(growInitScript('U2l0ZTo0Zjk1YjMx')).toContain('"data-grow-faves-site-id","U2l0ZTo0Zjk1YjMx"');
    expect(growInitScript('U2l0ZTo0Zjk1YjMx')).toContain('https://faves.grow.me/main.js');
  });
});
