import skills from '../../data/skills.json';

/* Stack from template-b-v15.html: two groups (name and count), a grid of 44px tiles with a 20px icon.
   Icons stay in the muted ink colour and take the tool's brand colour on hover; each tool has a dark-
   and a paper-theme brand colour (empty means use the ink colour, so a near-black logo never vanishes).
   Icons are the SVG files in /public/stack drawn as a CSS mask, so they follow currentColor, which a
   plain <img> cannot do. They are decorative; the tool name sits beside each one. */
export default function Stack() {
  return (
    <div className="stack-groups" id="stack-root">
      {skills.groups.map((g) => (
        <div key={g.name}>
          <h3 className="sub">
            {g.name} <span className="n">{g.tools.length}</span>
          </h3>
          <ul className="tools">
            {g.tools.map((t) => (
              <li
                className="tool"
                key={t.name}
                style={{ '--brand': t.colorDark || 'var(--ink)', '--brand-l': t.colorLight || 'var(--ink)', '--icon': `url(${t.icon})` } as React.CSSProperties}
              >
                <i className="tool__icon" aria-hidden="true" />
                <span>{t.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
