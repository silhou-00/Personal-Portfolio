import site from '../../data/site.json';
import { NAV } from './nav';
import NavSpy from './NavSpy';
import ThemeToggle from './ThemeToggle';
import TopBar from './TopBar';

const SHORT_NAME = (() => {
  const p = site.name.split(' ');
  return `${p[0]} ${p[p.length - 1]}`;
})();

/* Site shell from template-b-v15.html: the 220px sidebar (>=1024px) and, below that,
   the top bar with its menu sheet. Order in the rail: theme switch, name and role,
   nav, foot links, location. */
export default function Rail() {
  return (
    <>
      <aside className="rail" aria-label="Site">
        <ThemeToggle className="rail__theme" />
        <a className="rail__id" href="#top">
          <span className="rail__name">{SHORT_NAME}</span>
          <span className="rail__role">{site.role}</span>
        </a>
        <nav className="rail__nav" aria-label="Sections">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`}>
              <span className="g" aria-hidden="true">●</span>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="rail__foot">
          <a className="tlink" href={site.links.github} target="_blank" rel="noopener">
            GitHub <span aria-hidden="true">↗</span>
          </a>
          <a className="tlink" href={site.links.linkedin} target="_blank" rel="noopener">
            LinkedIn <span aria-hidden="true">↗</span>
          </a>
          {/* Phase 2: open résumé modal */}
          <a className="tlink" href={site.resume} target="_blank" rel="noopener">
            Résumé <span aria-hidden="true">↗</span>
          </a>
          <p className="rail__meta">{site.location}</p>
        </div>
      </aside>
      <TopBar />
      <NavSpy />
    </>
  );
}
