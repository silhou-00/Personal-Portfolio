import site from '../../data/site.json';
import BlockField from './BlockField';
import RequestForm from './RequestForm';
import ContactArt from './ContactArt';
import { SHOW_REQUEST_FORM } from './config';

/* Contact from template-b-v15.html: one screen tall, a block-field canvas behind it. The visible
   "Let's talk." is the section heading (h-con), so there is no second hidden heading. The request
   form is built but switched off (see ./config.ts); while it is off, a copy of the footer sketch
   sits in its place. Never render site.phone. */
export default function Contact() {
  return (
    <section
      className="contact4"
      id="contact"
      aria-labelledby="h-con"
    >
      <BlockField />
      <div className="wrap">
        <div className="contact4__top">
          <p className="kicker">Contact</p>
          <h2 className="big" id="h-con">Let&apos;s talk.</h2>
          <a className="contact__mail tlink" href={`mailto:${site.email}`}>
            {site.email} <span className="arr" aria-hidden="true">↗</span>
          </a>
          <div className="contact__row">
            <button className="btn btn--primary" type="button" data-resume>View résumé</button>
            <a className="btn btn--secondary" href={site.links.github} target="_blank" rel="noopener noreferrer">
              GitHub <span className="arr" aria-hidden="true">↗</span>
            </a>
            <a className="btn btn--secondary" href={site.links.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn <span className="arr" aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        {SHOW_REQUEST_FORM ? <RequestForm email={site.email} /> : <ContactArt />}
      </div>
    </section>
  );
}
