/**
 * The Android app is a Trusted Web Activity: a thin wrapper that opens playunbeaten.com full screen. Android only drops
 * the browser bar if the site lists the app's package name and signing-key fingerprint at /.well-known/assetlinks.json.
 * PWABuilder makes the app and prints both. Set ANDROID_PACKAGE and ANDROID_SHA256 (comma-separated when there is more than
 * one key, such as the upload key and Google Play's signing key) on the web service. Runtime variables, no rebuild needed.
 */
export const DEFAULT_ANDROID_PACKAGE = 'com.playunbeaten.twa';

const PACKAGE_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const SHA_RE = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export function androidFingerprints(raw = process.env.ANDROID_SHA256 || ''): string[] {
  return raw.split(',').map((s) => s.trim().toUpperCase()).filter((s) => SHA_RE.test(s));
}

export function androidPackage(raw = process.env.ANDROID_PACKAGE || ''): string {
  const v = raw.trim();
  return PACKAGE_RE.test(v) ? v : DEFAULT_ANDROID_PACKAGE;
}

export function assetLinks(pkg = androidPackage(), fingerprints = androidFingerprints()) {
  if (!fingerprints.length) return [];
  return [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: pkg, sha256_cert_fingerprints: fingerprints },
  }];
}
