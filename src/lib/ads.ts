/** Google AdSense publisher ID. Public by design (it is also in /ads.txt). Env vars can override it. */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || process.env.GOOGLE_ADSENSE_CLIENT || 'ca-pub-3526440256333845';

/** Numeric ID of the 160x600 display unit made in AdSense. Without it the side rail renders nothing. */
export const ADSENSE_SIDE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SIDE_SLOT || '';

/** Ads only appear beside content on screens at least this wide. Phones and tablets never get one. */
export const SIDE_AD_MIN_WIDTH = 1100;

/**
 * Journey by Mediavine (the ad network we are applying to after the AdSense denials) asks for Google Analytics 4
 * and its Grow script on the site before it reviews it. Both stay off until their IDs are set, and the privacy and
 * cookie pages only describe them when they are on. Both are build args (NEXT_PUBLIC_*), so set them and redeploy.
 */
const GA4_RE = /^G-[A-Z0-9]{4,16}$/;
const GROW_RE = /^[A-Za-z0-9+/=_-]{8,128}$/;

/** A valid GA4 measurement ID (G-XXXXXXX), or '' when unset or malformed. */
export function ga4Id(raw = process.env.NEXT_PUBLIC_GA4_ID || ''): string {
  const v = raw.trim();
  return GA4_RE.test(v) ? v : '';
}

/** A valid Grow by Mediavine site ID, or '' when unset or malformed. */
export function growSiteId(raw = process.env.NEXT_PUBLIC_GROW_SITE_ID || ''): string {
  const v = raw.trim();
  return GROW_RE.test(v) ? v : '';
}

export const GA4_ID = ga4Id();
export const GROW_SITE_ID = growSiteId();

/** gtag bootstrap. IP addresses are not stored by GA4; ad personalization signals stay off. */
export function ga4InitScript(id: string): string {
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(id)},{allow_google_signals:false,allow_ad_personalization_signals:false});`;
}

/** Mediavine's Grow loader, as published by Grow, with the site ID filled in. */
export function growInitScript(id: string): string {
  return `!(function(){window.growMe||((window.growMe=function(e){window.growMe._.push(e);}),(window.growMe._=[]));var e=document.createElement("script");(e.type="text/javascript"),(e.src="https://faves.grow.me/main.js"),(e.defer=!0),e.setAttribute("data-grow-faves-site-id",${JSON.stringify(id)});var t=document.getElementsByTagName("script")[0];t.parentNode.insertBefore(e,t);})();`;
}
