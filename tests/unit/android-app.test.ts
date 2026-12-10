import { describe, expect, it } from 'vitest';
import { androidFingerprints, androidPackage, assetLinks, DEFAULT_ANDROID_PACKAGE } from '@/lib/android-app';

const FP = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0').toUpperCase()).join(':');

describe('Android app links', () => {
  it('lists nothing until a fingerprint is set', () => {
    expect(assetLinks('com.playunbeaten.twa', [])).toEqual([]);
  });
  it('keeps valid fingerprints, uppercased, and drops junk', () => {
    expect(androidFingerprints(`${FP.toLowerCase()}, nope, AB:CD`)).toEqual([FP]);
  });
  it('falls back to the default package for a bad name', () => {
    expect(androidPackage('not a package')).toBe(DEFAULT_ANDROID_PACKAGE);
    expect(androidPackage(' com.example.app ')).toBe('com.example.app');
  });
  it('writes the statement Android expects', () => {
    expect(assetLinks('com.example.app', [FP])).toEqual([{
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: 'com.example.app', sha256_cert_fingerprints: [FP] },
    }]);
  });
});
