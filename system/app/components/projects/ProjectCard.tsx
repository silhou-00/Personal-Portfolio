import Image from 'next/image';
import { isUrl, type Project } from './types';

/* One project card from template-b-v15.html. A button, so Enter and Space open the project panel
   (ProjectModal listens for [data-project]). Thumbnails go through next/image: they are shown at
   card width only, so the optimizer's srcset sends a small file instead of the full screenshot.
   The sizes hint matches the grid: one column under 768px, two to 1279px, three above. */
export default function ProjectCard({ project: p, index }: { project: Project; index: number }) {
  const live = isUrl(p.links.demo);
  const repo = isUrl(p.links.github);
  const more = p.techStack.length - 3;
  const tid = `pc-t-${index}`;
  const did = `pc-d-${index}`;
  return (
    <button
      type="button"
      className="pcard"
      data-project={index}
      data-cat={p.category}
      data-extra={index >= 3 ? '' : undefined}
      aria-haspopup="dialog"
      aria-labelledby={tid}
      aria-describedby={did}
    >
      <div className="pcard__media">
        <div className="pcard__mat">
          <Image src={p.image[0]} alt="" fill sizes="(max-width: 767px) 92vw, (max-width: 1279px) 46vw, 30vw" />
        </div>
      </div>
      <div className="pcard__body">
        <div className="pcard__meta">
          <span>{p.category}</span>
          <span className="pcard__flags">
            {live && <span>Live</span>}
            {repo && <span>Source</span>}
          </span>
        </div>
        <h3 className="h3" id={tid}>
          {p.title}
        </h3>
        <p className="pcard__desc" id={did}>
          {p.shortDescription}
        </p>
        <p className="pcard__stack">
          {p.techStack.slice(0, 3).map((t) => (
            <span key={t}>{t}</span>
          ))}
          {more > 0 && <span className="more">+{more}</span>}
        </p>
      </div>
    </button>
  );
}
