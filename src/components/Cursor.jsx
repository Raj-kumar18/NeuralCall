import { useEffect, useRef } from 'react';
import { gsap, reduceMotion } from '../lib/motion.js';

/* A soft ring that trails the pointer and swells over anything clickable. Desktop only.
   It is drawn in plain white (ink on the paper-coloured cost section), with no blend mode,
   so it never changes the colour of what is under it. */
export default function Cursor() {
  const ring = useRef(null);
  const dot = useRef(null);

  useEffect(() => {
    if (reduceMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const r = ring.current;
    const d = dot.current;
    gsap.set([r, d], { xPercent: -50, yPercent: -50, opacity: 0 });
    const rx = gsap.quickTo(r, 'x', { duration: 0.55, ease: 'power3.out' });
    const ry = gsap.quickTo(r, 'y', { duration: 0.55, ease: 'power3.out' });
    const dx = gsap.quickTo(d, 'x', { duration: 0.12, ease: 'power2.out' });
    const dy = gsap.quickTo(d, 'y', { duration: 0.12, ease: 'power2.out' });
    let seen = false;
    const move = (e) => {
      if (!seen) {
        seen = true;
        gsap.to([r, d], { opacity: 1, duration: 0.4 });
        gsap.set(r, { x: e.clientX, y: e.clientY });
        gsap.set(d, { x: e.clientX, y: e.clientY });
      }
      rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY);
    };
    const over = (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      r.classList.toggle('is-hot', !!t.closest('a, button, summary, label, input, select, textarea, [data-cursor]'));
      const ink = !!t.closest('.cost');
      r.classList.toggle('is-ink', ink);
      d.classList.toggle('is-ink', ink);
    };
    const leave = () => gsap.to([r, d], { opacity: 0, duration: 0.3 });
    const enter = () => { if (seen) gsap.to([r, d], { opacity: 1, duration: 0.3 }); };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerover', over, { passive: true });
    document.documentElement.addEventListener('mouseleave', leave);
    document.documentElement.addEventListener('mouseenter', enter);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerover', over);
      document.documentElement.removeEventListener('mouseleave', leave);
      document.documentElement.removeEventListener('mouseenter', enter);
    };
  }, []);

  return (
    <>
      <div className="cur-ring" ref={ring} aria-hidden="true"><span /></div>
      <div className="cur-dot" ref={dot} aria-hidden="true" />
    </>
  );
}
