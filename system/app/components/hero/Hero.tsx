import site from '../../data/site.json';
import projects from '../../data/projects.json';
import certifications from '../../data/certifications.json';
import portrait from '../../data/ascii/portrait.json';
import type { AsciiData } from '../../lib/ascii';
import AsciiPortrait from './AsciiPortrait';
import HeroMotion from './HeroMotion';

/* Hero from template-b-v15.html. A server component: static copy from site.json, with the client
   parts split out (portrait, count-up and scroll fade). The proof numbers come from the data files,
   except the hackathon count, which is fixed text. Never render site.phone. */
const PROOF: [n: number, suffix: string, label: string][] = [
  [4, '×', 'hackathon winner'],
  [projects.length, '', 'projects shipped'],
  [certifications.length, '', 'certifications and micro-credentials'],
];

export default function Hero() {
  return (
    <section className="hero hero--v2" id="top" data-enter aria-labelledby="hero-h">
      <div className="wrap">
        <div className="hero__copy">
          <p className="status">
            <span className="dot" aria-hidden="true">●</span>
            {site.role} · {site.status}
          </p>
          <h1 className="sr" id="hero-h">{site.name}</h1>
          <div className="hero__left" data-exit>
            <p className="lead">
              I&apos;m <b>{site.name}</b>. {site.summary}
            </p>
            <p className="side">
              On the side, I design and build landing websites.{' '}
              <a className="tlink" href="#contact" data-go>
                Request one <span aria-hidden="true">↓</span>
              </a>
            </p>
            <div className="actions">
              <a className="btn btn--primary" href="#projects" data-go>
                View projects <span className="arr" aria-hidden="true">→</span>
              </a>
              <button className="btn btn--secondary" type="button" data-resume>
                View résumé
              </button>
            </div>
            <div className="proof" id="proof">
              <dl className="proof__nums">
                {PROOF.map(([n, suffix, label]) => (
                  <div key={label}>
                    <dd>
                      <span className="num" data-n={n}>{n}</span>
                      {suffix}
                    </dd>
                    <dt>{label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
        <AsciiPortrait data={portrait as AsciiData} name={site.name} />
      </div>
      <HeroMotion />
    </section>
  );
}
