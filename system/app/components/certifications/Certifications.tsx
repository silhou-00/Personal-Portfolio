import certs from '../../data/certifications.json';

type Cert = (typeof certs)[number];

const yr = (d: string) => d.match(/\d{4}/)?.[0] ?? d;
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/* natural sizes of the badge files, for the aspect ratio only */
const SIZE: Record<string, [number, number]> = {
  '/certs/MICROSOFT/microsoft-certified-associate-badge.svg': [300, 300],
  '/certs/badges/oracle-oci-professional.png': [310, 330],
  '/certs/badges/tesda.png': [337, 334],
  '/certs/badges/isc2.png': [240, 217],
  '/certs/badges/google-cybersecurity.png': [298, 282],
};

/* Icon-only credential (template-b-v15.html, rev 9o). Name, issuer and year live in the aria-label, the
   hover and focus tooltip, and the modal caption. Rendering is server-side; CertModal opens the image
   from the data-img / data-cap / data-verify attributes.
   The badge is a plain <img>: its height is set by --h in CSS (an optical size per issuer) with the width
   following the badge's own ratio, which next/image's fixed-size output would fight. width/height attributes
   still reserve the space while it lazy-loads. */
function Tile({ c }: { c: Cert }) {
  const label = `${c.title}, ${c.issuer}, ${yr(c.date)}`;
  const [w, h] = SIZE[c.badge] ?? [1, 1];
  return (
    <button
      type="button"
      className={`cred cred--ico cred--${slug(c.issuer)}`}
      aria-label={label}
      data-img={c.image[0]}
      data-cap={`${c.title} · ${c.issuer} · ${yr(c.date)}`}
      data-verify={c.verify || undefined}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- see the note above */}
      <img className="cred__img" src={c.badge} alt="" width={w} height={h} loading="lazy" decoding="async" />
      <span className="cred__tip" aria-hidden="true">
        {c.short}
      </span>
    </button>
  );
}

export default function Certifications() {
  const groups = [
    { name: 'Certifications', items: certs.filter((c) => c.type === 'certification') },
    { name: 'Micro-credentials', items: certs.filter((c) => c.type === 'micro') },
  ];
  return (
    <div className="split2">
      {groups.map((g) => (
        <div key={g.name}>
          <h3 className="sub">
            {g.name} <span className="n">{g.items.length}</span>
          </h3>
          <div className="creds">
            {g.items.map((c) => (
              <Tile key={c.id} c={c} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
