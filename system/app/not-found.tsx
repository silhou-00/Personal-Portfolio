import Link from 'next/link';

/* Framed as process output rather than an apology. Uses the same tokens and buttons as the page,
   but no rail: its links are in-page anchors, which would go nowhere from a dead URL.
   44 is the HTTP-status joke. The small script drops the scan-in flag set by the layout's head
   script, because there is no portrait here to play it over and the first screen would stay hidden. */
export const metadata = {
  title: 'exit code 44 · no such section',
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="main nf" id="content">
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.remove('scan')" }} />
      <div className="wrap">
        <p className="label label--accent">exit code 44</p>
        <h1 className="h2">No such section</h1>
        <p className="body">
          The path you asked for is not part of this build. Nothing was logged, nothing broke.
        </p>
        <div className="actions">
          <Link className="btn btn--primary" href="/">
            Back to home <span className="arr" aria-hidden="true">→</span>
          </Link>
          <Link className="btn btn--secondary" href="/#contact">
            Contact
          </Link>
        </div>
      </div>
    </main>
  );
}
