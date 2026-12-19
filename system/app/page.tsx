import site from './data/site.json';
import projects from './data/projects.json';
import Rail from './components/site/Rail';
import Hero from './components/hero/Hero';
import Experience from './components/experience/Experience';
import Projects from './components/projects/Projects';
import ProjectModal from './components/projects/ProjectModal';
import Certifications from './components/certifications/Certifications';
import CertModal from './components/certifications/CertModal';
import Community from './components/community/Community';
import Activity from './components/activity/Activity';
import Stack from './components/stack/Stack';
import Reveal from './components/site/Reveal';

/* Skeleton from template-b-v15.html: same ids, wrappers and hidden headings.
   Section content arrives phase by phase. */
export default function Home() {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <Rail />
      <Reveal />

      <main className="main" id="content">
        <Hero />

        <section className="section" id="experience" aria-labelledby="h-exp">
          <div className="wrap">
            <h2 className="sr" id="h-exp">Experience</h2>
            <Experience />
          </div>
        </section>

        <section className="section" id="projects" aria-labelledby="h-proj">
          <div className="wrap">
            <h2 className="sr" id="h-proj">Projects</h2>
            <Projects />
          </div>
        </section>

        <section className="section" id="certifications" aria-labelledby="h-cert">
          <div className="wrap">
            <h2 className="sr" id="h-cert">Certifications</h2>
            <Certifications />
          </div>
        </section>

        <section className="section" id="community" aria-labelledby="h-com">
          <div className="wrap">
            <h2 className="sr" id="h-com">Community</h2>
            <Community />
          </div>
        </section>

        <section className="section" id="activity" aria-labelledby="h-act">
          <div className="wrap">
            <h2 className="sr" id="h-act">Activity</h2>
            <Activity />
          </div>
        </section>

        <section className="section" id="stack" aria-labelledby="h-stack">
          <div className="wrap">
            <h2 className="sr" id="h-stack">Stack</h2>
            <Stack />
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

      <ProjectModal projects={projects} />
      <CertModal />
    </>
  );
}
