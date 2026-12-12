import { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion.js';
import useReveal from '../lib/useReveal.js';

const STEPS = [
  {
    n: '01',
    t: 'Clone',
    p: 'A short clip of someone speaking, from a video or an earlier call, can be enough for today’s cloning tools. The tools are easy to find.',
    icon: (
      <g>
        <rect x="14" y="40" width="9" height="20" rx="4.5" />
        <rect x="31" y="26" width="9" height="48" rx="4.5" />
        <rect x="48" y="12" width="9" height="76" rx="4.5" />
        <rect x="65" y="30" width="9" height="40" rx="4.5" />
        <rect x="82" y="42" width="9" height="16" rx="4.5" />
      </g>
    ),
  },
  {
    n: '02',
    t: 'Call',
    p: 'The caller reaches your care line and passes the usual questions with details from breached data: date of birth, address, last transaction. The voice does the persuading.',
    icon: (
      <path d="M30 14c-6 0-12 6-12 14 0 24 30 58 56 58 8 0 14-6 14-12l-14-10-10 8C48 64 36 52 32 40l8-10L30 14Z" />
    ),
  },
  {
    n: '03',
    t: 'Change',
    p: 'A routine request: update the registered mobile number. From this moment, every OTP and every alert goes to the fraudster.',
    icon: (
      <g>
        <rect x="30" y="10" width="40" height="80" rx="9" />
        <circle cx="50" cy="78" r="3.4" fill="#06070b" />
      </g>
    ),
  },
  {
    n: '04',
    t: 'Cash out',
    p: 'Limits go up, a new payee is added and money moves. The real customer finds out when it is gone. Average cost of one such call: ₹3.95 lakh.',
    icon: (
      <path d="M26 18h48v10H54c9 0 16 5 17 13H74v9H70c-2 14-12 22-28 22h-4v-9h4c8 0 13-3 15-9H28v-9h29c-1-5-6-8-14-8H26V18Z" />
    ),
  },
];

export default function How() {
  const root = useRef(null);
  const pin = useRef(null);
  const track = useRef(null);
  useReveal(root);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      /* desktop: pin the section and slide the four steps sideways as you scroll */
      mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const dist = () => Math.max(0, track.current.scrollWidth - window.innerWidth + 2 * parseFloat(getComputedStyle(track.current).paddingLeft));
        const tween = gsap.to(track.current, {
          x: () => -dist(),
          ease: 'none',
          scrollTrigger: {
            trigger: pin.current,
            pin: true,
            scrub: 0.8,
            start: 'top top',
            end: () => '+=' + dist(),
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });
        gsap.to('.how-bar i', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: pin.current, scrub: true, start: 'top top', end: () => '+=' + dist() },
        });
        /* numerals drift a little faster than the cards */
        gsap.utils.toArray('.how-num').forEach((el) => {
          gsap.fromTo(el, { xPercent: 14 }, {
            xPercent: -14,
            ease: 'none',
            scrollTrigger: { trigger: el, containerAnimation: tween, start: 'left 100%', end: 'right 0%', scrub: true },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section className="how" id="how" ref={root}>
      <div className="how-pin" ref={pin}>
        <div className="wrap how-head">
          <p className="eyebrow" data-reveal><b>03</b> How it happens</p>
          <h2 className="h2" data-split>How one call becomes <em>₹3.95 lakh.</em></h2>
        </div>
        <div className="how-track" ref={track}>
          {STEPS.map((s) => (
            <article className="how-card" key={s.n} data-reveal>
              <span className="how-num serif" aria-hidden="true">{s.n}</span>
              <svg className="how-ic" viewBox="0 0 100 100" aria-hidden="true">{s.icon}</svg>
              <h3 className="h3">{s.t}</h3>
              <p>{s.p}</p>
            </article>
          ))}
        </div>
        <div className="how-bar" aria-hidden="true"><i /></div>
      </div>
    </section>
  );
}
