import { useRef } from 'react';
import HeroWave from './HeroWave.jsx';
import Button from './Button.jsx';
import { gsap, useGSAP, reduceMotion } from '../lib/motion.js';

export default function Hero({ ready }) {
  const root = useRef(null);

  /* initial hidden state (the preloader covers the page, so nothing flashes) */
  useGSAP(
    () => {
      if (reduceMotion()) return;
      gsap.set('.hl-in', { yPercent: 118 });
      gsap.set('[data-hero]', { opacity: 0, y: 26 });
      gsap.set('.hero-wave', { opacity: 0 });
    },
    { scope: root }
  );

  /* intro, once the curtain lifts */
  useGSAP(
    () => {
      if (!ready || reduceMotion()) return;
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.to('.hl-in', { yPercent: 0, duration: 1.5, stagger: 0.13 }, 0)
        .to('.hero-wave', { opacity: 1, duration: 2.4, ease: 'power2.out' }, 0)
        .to('[data-hero]', { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.4);

      /* the content drifts up and fades as you scroll away */
      gsap.to('.hero-in', {
        yPercent: -14,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 20%', scrub: true },
      });
      gsap.to('.hero-bg', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      });
    },
    { scope: root, dependencies: [ready] }
  );

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero-bg" aria-hidden="true">
        <div className="blob b1" />
        <div className="blob b2" />
        <HeroWave />
        <div className="hero-vig" />
      </div>

      <div className="hero-in wrap">
        <p className="pill" data-hero>
          <i /> Student concept · The Next Bet × Neural Defend · not an official Neural Defend tool
        </p>

        <h1 className="display hero-h1" aria-label="One call. ₹3.95 lakh.">
          <span className="hl" aria-hidden="true"><span className="hl-in">One call.</span></span>
          <span className="hl" aria-hidden="true"><span className="hl-in"><em>₹3.95 lakh.</em></span></span>
        </h1>

        <div className="hero-foot">
          <p className="lead" data-hero>
            A fraudster clones a customer’s voice, phones your bank’s care line and gets the registered mobile number changed. Take the call yourself, and see what it costs.
          </p>
          <div className="hero-cta" data-hero>
            <Button href="#call">Take the call</Button>
            <Button href="#calc" variant="ghost">Calculate your loss</Button>
          </div>
        </div>

        <div className="hero-meta" data-hero>
          <span className="scroll-cue"><i /> Scroll</span>
          <span>India · Retail banks · Cloned-voice fraud</span>
        </div>
      </div>
    </section>
  );
}
