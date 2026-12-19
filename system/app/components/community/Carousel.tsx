import Image from 'next/image';
import events from '../../data/events.json';

/* Event photo carousel from template-b-v15.html: photos in columns of two, the whole set repeated once,
   and a CSS animation (marquee) moving the track by exactly half its width, so the loop has no seam.
   Pure CSS motion: no per-frame script and no layout reads. Hover and focus pause it in CSS; CarouselPause
   pauses it off-screen. Under reduced motion it is a static, scrollable strip with the repeat hidden.
   The repeated columns are aria-hidden and out of the tab order. Photos have no captions in the data, so
   alt text is generic. Images load lazily and open in the shared viewer (data-img). */
const cols: (typeof events)[] = [];
for (let i = 0; i < events.length; i += 2) cols.push(events.slice(i, i + 2));

function Col({ items, start, dup }: { items: typeof events; start: number; dup: boolean }) {
  return (
    <div className="carousel__col" aria-hidden={dup || undefined}>
      {items.map((p, k) => (
        <button type="button" key={p.src} data-img={p.src} data-cap="Event photo" tabIndex={dup ? -1 : undefined}>
          <Image src={p.src} alt={dup ? '' : `Event photo ${start + k + 1}`} fill sizes="(min-width: 1240px) 248px, 20vw" loading="lazy" />
        </button>
      ))}
    </div>
  );
}

export default function Carousel() {
  return (
    <div className="carousel" id="carousel" aria-label="Photos from events I joined">
      <div className="carousel__track" style={{ '--dur': `${cols.length * 9}s` } as React.CSSProperties}>
        {cols.map((c, i) => (
          <Col key={i} items={c} start={i * 2} dup={false} />
        ))}
        {cols.map((c, i) => (
          <Col key={`d${i}`} items={c} start={i * 2} dup />
        ))}
      </div>
    </div>
  );
}
