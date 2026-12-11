import type { Metadata } from 'next';
import Link from 'next/link';

/**
 * The mini site: just a game, nothing around it (no header, banner, FAQ or footer). It installs as its own app
 * ("17-0") through /play.webmanifest. Results, sign-in and the rest still live on the full site.
 */
export const metadata: Metadata = { manifest: '/play.webmanifest' };

export default function MiniLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('gl-17-0-rules'))document.documentElement.dataset.rules='hidden'}catch(e){}" }} />
      {/* The root layout always renders the site footer; the mini site leaves it out. */}
      <style>{'.site-footer{display:none}'}</style>
      <main id="main" className="mini">
        {children}
        <p className="mini-foot"><Link href="/">More games on Unbeaten</Link></p>
      </main>
    </>
  );
}
