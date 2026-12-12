import { useRef } from 'react';
import { gsap, SplitText, useGSAP, reduceMotion } from '../lib/motion.js';
import useReveal from '../lib/useReveal.js';

const FACTS = [
  ['Country', 'India'],
  ['Business', 'Retail banks, on the customer-care line'],
  ['The moment', 'A caller who sounds exactly like the customer passes the security questions and asks for one routine change.'],
  ['The buyer', 'Head of Fraud Risk, Retail Banking'],
];

export default function Moment() {
  const root = useRef(null);
  const para = useRef(null);
  useReveal(root);

  /* the paragraph "lights up" word by word as you scroll */
  useGSAP(
    () => {
      if (reduceMotion()) return;
      SplitText.create(para.current, {
        type: 'words',
        wordsClass: 'w',
        autoSplit: true,
        onSplit: (self) =>
          gsap.fromTo(
            self.words,
            { opacity: 0.14 },
            {
              opacity: 1,
              ease: 'none',
              stagger: 0.12,
              scrollTrigger: { trigger: para.current, start: 'top 80%', end: 'bottom 48%', scrub: true },
            }
          ),
      });
    },
    { scope: root }
  );

  return (
    <section className="sec moment" id="moment" ref={root}>
      <div className="wrap">
        <p className="eyebrow" data-reveal><b>01</b> The moment</p>
        <p className="moment-p serif" ref={para}>
          In 2026, a cloned voice helped move <em>€95 million</em> out of an Italian bank. That attack went after executives. The same trick works on a customer-care line, where a caller who sounds exactly like your customer asks for <em>one routine change</em>.
        </p>

        <dl className="facts" data-reveal>
          {FACTS.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="src" data-reveal>
          Source for the €95 million: Reuters, 25 Sep 2026 (callers reportedly used AI to replicate a lawyer’s voice, after a WhatsApp message posing as the CEO). It is the most recent large case we found, not a customer-line attack. We do not claim NeuroCall would have stopped it.
        </p>
      </div>
    </section>
  );
}
