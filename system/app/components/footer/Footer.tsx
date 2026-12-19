import site from '../../data/site.json';
import { NAV } from '../site/nav';
import FooterArt from './FooterArt';

/* Footer from template-b-v15.html: name and blurb, the Sections and Elsewhere columns, the ASCII
   art band, then the copyright row. The résumé opens the shared viewer through [data-resume].
   Never render site.phone. */
export default function Footer() {
  return (
    <footer className="main foot2" aria-labelledby="f-h">
      <div className="wrap">
        <div className="foot2__top">
          <div>
            <p className="foot2__name" id="f-h">{site.name}</p>
            <p className="foot2__line">
              Assembling a platform engineering career from Makati, one cluster at a time. Landing websites on the side.
            </p>
          </div>
          <nav aria-label="Footer sections">
            <h2>Sections</h2>
            <ul>
              {NAV.map((n) => (
                <li key={n.id}><a className="tlink" href={`#${n.id}`}>{n.label}</a></li>
              ))}
            </ul>
          </nav>
          <div>
            <h2>Elsewhere</h2>
            <ul>
              <li><a className="tlink" href={site.links.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a></li>
              <li><a className="tlink" href={site.links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></li>
              <li><a className="tlink" href={`mailto:${site.email}`}>Email ↗</a></li>
              <li><button className="tlink" type="button" data-resume>Résumé ↗</button></li>
            </ul>
          </div>
        </div>
        <FooterArt />
        <div className="foot2__legal"><span>© 2026 {site.name}</span></div>
      </div>
    </footer>
  );
}
