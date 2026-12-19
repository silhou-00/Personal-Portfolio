import talks from '../../data/talks.json';
import achievements from '../../data/achievements.json';
import Hackathons from './Hackathons';
import Carousel from './Carousel';
import CarouselPause from './CarouselPause';

/* Community section from template-b-v15.html: hackathons on the left, the tech community on the right
   (intro sentence, talks, then the event photo carousel). */
export default function Community() {
  return (
    <div className="split2">
      <div>
        <h3 className="sub">
          Hackathons <span className="n">{achievements.length}</span>
        </h3>
        <Hackathons />
      </div>
      <div>
        <h3 className="sub">Tech community</h3>
        <p className="sub-intro">I joined tech communities across the Philippines to learn in public and share what I build.</p>
        <div className="talks" id="talks-root">
          {talks.map((t) => (
            <div className="talk" key={t.id}>
              <span className="talk__when">{t.date}</span>
              <span className="talk__title">{t.title}</span>
              <span className="talk__where">{t.role || 'Speaker'}</span>
            </div>
          ))}
        </div>
        <Carousel />
        <CarouselPause />
      </div>
    </div>
  );
}
