'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';

/* "Want something built?" from template-b-v15.html: a Website/App toggle, the idea, an email, and a
   live preview of the email the form writes. Switched off in Contact (see ./config.ts).

   Unlike the template, Send does not pretend. It opens the visitor's mail app with a ready message
   (a mailto: link to the site's email) and the done panel says so. Nothing is sent from the page. */

type Kind = 'Website' | 'App';
const KIND: Record<Kind, { help: string; ph: string }> = {
  Website: {
    help: 'Landing page, portfolio, or product site.',
    ph: 'What is it for, who visits it, and what should they do there? Links to sites you like help.',
  },
  App: {
    help: 'Mobile or web app, usually an MVP.',
    ph: 'What should it do, who uses it, and what is the one thing it must get right?',
  },
};
const MAX = 600;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* mailto: URL for a request. Subject "Website request" / "App request". Line breaks are CRLF per
   RFC 6068, and every part is URL-encoded. */
export function buildMailto(to: string, kind: Kind, idea: string, from: string): string {
  const subject = `${kind} request`;
  const body = [idea.trim().replace(/\r?\n/g, '\r\n'), '', `Request type: ${kind}`, `Reply to: ${from.trim()}`].join('\r\n');
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function RequestForm({ email: to }: { email: string }) {
  const [kind, setKind] = useState<Kind>('Website');
  const [helpOut, setHelpOut] = useState(false);
  const [help, setHelp] = useState(KIND.Website.help);
  const [idea, setIdea] = useState('');
  const [from, setFrom] = useState('');
  const [errIdea, setErrIdea] = useState('');
  const [errFrom, setErrFrom] = useState('');
  const [typing, setTyping] = useState(false);
  const [shake, setShake] = useState(false);
  const [phase, setPhase] = useState<'form' | 'opening' | 'done'>('form');
  const [swapSubj, setSwapSubj] = useState(false);
  const ideaRef = useRef<HTMLTextAreaElement>(null);
  const fromRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pickKind = (k: Kind) => {
    if (k === kind) return;
    setKind(k);
    if (reduced()) {
      setHelp(KIND[k].help);
    } else {
      setHelpOut(true);
      later(() => {
        setHelp(KIND[k].help);
        setHelpOut(false);
      }, 160);
      setSwapSubj(false);
      later(() => setSwapSubj(true), 0);
    }
  };

  const n = idea.length;
  const countState = n >= MAX ? 'full' : n > MAX * 0.85 ? 'near' : n >= 10 ? 'ok' : '';
  const trimmed = idea.trim();
  const sender = from.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (phase !== 'form') return;
    const badIdea = trimmed.length < 10 ? 'Tell me a little more: at least a sentence.' : '';
    const badFrom = EMAIL_RE.test(sender) ? '' : 'Add an email so I can reply.';
    setErrIdea(badIdea);
    setErrFrom(badFrom);
    if (badIdea || badFrom) {
      (badIdea ? ideaRef : fromRef).current?.focus();
      if (!reduced()) {
        setShake(false);
        later(() => setShake(true), 0);
      }
      return;
    }
    setPhase('opening');
    later(() => {
      window.location.href = buildMailto(to, kind, idea, from);
      setPhase('done');
      later(() => doneRef.current?.focus(), 30);
    }, 450);
  };

  const again = () => {
    setPhase('form');
    setIdea('');
    setFrom('');
    setErrIdea('');
    setErrFrom('');
    setKind('Website');
    setHelp(KIND.Website.help);
    later(() => ideaRef.current?.focus(), 30);
  };

  const mailState = phase === 'opening' ? 'Opening' : phase === 'done' ? 'In your mail app' : 'Draft';

  return (
    <div className="request" id="request">
      <div className="request__intro">
        <h3 className="request__h">Want something built?</h3>
        <p className="request__p">Landing websites and small apps, on the side. This is the email you are writing.</p>
        <figure
          className={`mail${typing ? ' is-typing' : ''}${phase === 'opening' ? ' is-sending' : ''}${phase === 'done' ? ' is-sent' : ''}`}
          id="mail"
          aria-label="Preview of the email this form writes"
        >
          <div className="mail__top">
            <span className="mail__dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="mail__state" id="mp-state">{mailState}</span>
          </div>
          <dl className="mail__head">
            <div><dt>From</dt><dd id="mp-from" className={sender ? '' : 'is-empty'}>{sender || 'you@company.com'}</dd></div>
            <div><dt>To</dt><dd>{to}</dd></div>
            <div>
              <dt>Subject</dt>
              <dd id="mp-subj" className={swapSubj ? 'is-swap' : ''} onAnimationEnd={() => setSwapSubj(false)}>
                {kind} request
              </dd>
            </div>
          </dl>
          <p id="mp-body" className={`mail__body${trimmed ? '' : ' is-empty'}`}>{trimmed ? idea : 'Your idea appears here as you type.'}</p>
        </figure>
      </div>

      <div id="request-root">
        {phase === 'done' ? (
          <div className="form__done" role="status" tabIndex={-1} ref={doneRef}>
            <svg className="done__mark" viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-16" />
            </svg>
            <p className="done__h">Opening your email app…</p>
            <p className="body">
              Your {kind.toLowerCase()} idea is in a draft to <strong>{to}</strong>, with your email so I can reply.
              Nothing is sent until you press send there. If no mail app opened,{' '}
              <a className="tlink" href={buildMailto(to, kind, idea, from)}>open the draft again</a>.
            </p>
            <blockquote className="done__quote">{trimmed.length > 140 ? `${trimmed.slice(0, 140)}…` : trimmed}</blockquote>
            <button className="btn btn--secondary" type="button" onClick={again}>Start another request</button>
          </div>
        ) : (
          <form
            className={`form form--v6${shake ? ' is-shake' : ''}`}
            id="request-form"
            noValidate
            onSubmit={submit}
            onAnimationEnd={(e) => e.target === e.currentTarget && setShake(false)}
          >
            <div className="field field--kind">
              <span id="kind-l" className="field__l">What to build</span>
              <div className="choice choice--v6" role="radiogroup" aria-labelledby="kind-l" aria-describedby="kind-help">
                <input type="radio" name="kind" id="k-web" value="Website" checked={kind === 'Website'} onChange={() => pickKind('Website')} />
                <label htmlFor="k-web">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M7 6.5h.01M10 6.5h.01" /></svg>
                  Website
                </label>
                <input type="radio" name="kind" id="k-app" value="App" checked={kind === 'App'} onChange={() => pickKind('App')} />
                <label htmlFor="k-app">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></svg>
                  App
                </label>
                <span className="choice__ind" aria-hidden="true" />
              </div>
              <p className={`field__help${helpOut ? ' is-out' : ''}`} id="kind-help" aria-live="polite">{help}</p>
            </div>

            <div className={`field field--idea${errIdea ? ' is-bad' : ''}`}>
              <div className="field__row">
                <label htmlFor="idea">The idea</label>
                <span className="count" id="idea-count" data-state={countState}>{n} / {MAX}</span>
              </div>
              <textarea
                ref={ideaRef}
                className="textarea"
                id="idea"
                name="idea"
                maxLength={MAX}
                placeholder={KIND[kind].ph}
                value={idea}
                aria-invalid={errIdea ? 'true' : 'false'}
                aria-describedby="idea-err idea-count"
                onChange={(e) => {
                  setIdea(e.target.value);
                  if (errIdea && e.target.value.trim().length >= 10) setErrIdea('');
                }}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
              />
              <span className="err" id="idea-err" aria-live="polite">{errIdea}</span>
            </div>

            <div className={`field field--email${errFrom ? ' is-bad' : ''}`}>
              <label htmlFor="email">Your email</label>
              <input
                ref={fromRef}
                className="input"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={from}
                aria-invalid={errFrom ? 'true' : 'false'}
                aria-describedby="email-err"
                onChange={(e) => {
                  setFrom(e.target.value);
                  if (errFrom && EMAIL_RE.test(e.target.value.trim())) setErrFrom('');
                }}
              />
              <span className="err" id="email-err" aria-live="polite">{errFrom}</span>
            </div>

            <div className="form__foot">
              <button
                className="send"
                id="send"
                type="submit"
                data-state={phase === 'opening' ? 'loading' : undefined}
                aria-busy={phase === 'opening' || undefined}
                disabled={phase === 'opening'}
              >
                <span className="send__t">Send request</span>
                <span className="send__i" aria-hidden="true">
                  <svg className="i-arr" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  <svg className="i-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg>
                  <svg className="i-ok" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </span>
              </button>
              <span className="form__note">Opens your email app with the message ready.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
