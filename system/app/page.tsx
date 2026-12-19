import site from './data/site.json';
import Rail from './components/site/Rail';

/* Skeleton from template-b-v15.html: same ids, wrappers and hidden headings.
   Section content arrives phase by phase. */
export default function Home() {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <Rail />

      <main className="main" id="content">
        <section className="hero hero--v2" id="top" data-enter aria-labelledby="hero-h">
          <h1 className="sr" id="hero-h">{site.name}</h1>
          {/* Phase 2: hero */}
        </section>

        <section className="section" id="experience" aria-labelledby="h-exp">
          <div className="wrap">
            <h2 className="sr" id="h-exp">Experience</h2>
            {/* Phase 2: experience */}
          </div>
        </section>

        <section className="section" id="projects" aria-labelledby="h-proj">
          <div className="wrap">
            <h2 className="sr" id="h-proj">Projects</h2>
            {/* Phase 2: projects */}
          </div>
        </section>

        <section className="section" id="certifications" aria-labelledby="h-cert">
          <div className="wrap">
            <h2 className="sr" id="h-cert">Certifications</h2>
            {/* Phase 2: certifications */}
          </div>
        </section>

        <section className="section" id="community" aria-labelledby="h-com">
          <div className="wrap">
            <h2 className="sr" id="h-com">Community</h2>
            {/* Phase 2: community */}
          </div>
        </section>

        <section className="section" id="activity" aria-labelledby="h-act">
          <div className="wrap">
            <h2 className="sr" id="h-act">Activity</h2>
            {/* Phase 2: activity */}
          </div>
        </section>

        <section className="section" id="stack" aria-labelledby="h-stack">
          <div className="wrap">
            <h2 className="sr" id="h-stack">Stack</h2>
            {/* Phase 2: stack */}
          </div>
        </section>

        {/* v15 shows this heading ("Let's talk.", classes "big rv"); it turns visible with the contact styles */}
        <section className="contact4" id="contact" aria-labelledby="h-con">
          <div className="wrap">
            <h2 className="sr" id="h-con">Let&apos;s talk.</h2>
            {/* Phase 2: contact */}
          </div>
        </section>
      </main>

      <footer className="main foot2" aria-labelledby="f-h">
        <div className="wrap">
          <p className="sr" id="f-h">{site.name}</p>
          {/* Phase 2: footer */}
        </div>
      </footer>
    </>
  );
}
