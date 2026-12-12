import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/motion.js';

/* Counter + curtain. onReveal fires as the curtain starts to lift (hero intro starts then),
   onDone fires when it is gone. */
export default function Preloader({ onReveal, onDone }) {
  const root = useRef(null);
  const num = useRef(null);

  useGSAP(
    () => {
      const counter = { v: 0 };
      const tl = gsap.timeline({ onComplete: onDone });
      tl.to(counter, {
        v: 100,
        duration: 1.5,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (num.current) num.current.textContent = String(Math.round(counter.v)).padStart(3, '0');
        },
      })
        .to('.pre-bar i', { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, 0)
        .from('.pre-word span', { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.08 }, 0.1)
        .to('.pre-word span', { yPercent: -110, duration: 0.55, ease: 'power3.in', stagger: 0.04 }, '>0.05')
        .to('.pre-meta, .pre-bar', { opacity: 0, duration: 0.3 }, '<')
        .call(onReveal, null, '>-0.1')
        .to(root.current, { yPercent: -100, duration: 1, ease: 'power4.inOut' }, '<');
    },
    { scope: root }
  );

  return (
    <div className="pre" ref={root} role="status" aria-label="Loading">
      <div className="pre-word" aria-hidden="true">
        <span>One</span> <span><em>Call</em></span>
      </div>
      <div className="pre-meta">
        <span>Take the call. See the loss.</span>
        <span className="tnum" ref={num}>000</span>
      </div>
      <div className="pre-bar"><i /></div>
    </div>
  );
}
