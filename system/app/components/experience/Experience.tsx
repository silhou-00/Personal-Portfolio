import Image from 'next/image';
import experience from '../../data/experience.json';
import ExperienceTabs from './ExperienceTabs';

type Entry = (typeof experience.work)[number] & { logoTile?: string };

/* Experience from template-b-v15.html. A server component: the rows render here, the Work and
   Education tabs (fused tabs) are the client part. A current entry (status "active") gets the
   --live dot, ring and lit timeline segment, and ", current" for screen readers after its period. */
function Rows({ entries }: { entries: Entry[] }) {
  return entries.map((e) => {
    const now = e.status === 'active';
    return (
      <li className={`tl__row${now ? ' is-now' : ''}`} key={e.id}>
        <div className="tl__g" aria-hidden="true">
          <span className="tl__dot" />
          <span className="tl__bar" />
        </div>
        <div className="tl__body">
          <div className="tl__head">
            <span className={`tl__logo${e.logoTile ? '' : ' tl__logo--mono'}`} aria-hidden="true">
              {e.logoTile ? <Image src={e.logoTile} alt="" width={48} height={48} sizes="48px" /> : e.monogram}
            </span>
            <div className="tl__id">
              <h3 className="tl__org">{e.organization}</h3>
              <p className="tl__role">{e.role}</p>
            </div>
          </div>
          <p className="tl__when">
            {e.period}
            <span className="sr">{now ? ', current' : ''}</span>
          </p>
          <ul className="tl__pts">
            {e.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </li>
    );
  });
}

export default function Experience() {
  const work = experience.work as Entry[];
  const education = experience.education as Entry[];
  return (
    <ExperienceTabs
      tabs={[
        { key: 'work', label: 'Work', count: work.length },
        { key: 'education', label: 'Education', count: education.length },
      ]}
      panes={{
        work: (
          <ol className="tl tl--v6">
            <Rows entries={work} />
          </ol>
        ),
        education: (
          <ol className="tl tl--v6">
            <Rows entries={education} />
          </ol>
        ),
      }}
    />
  );
}
