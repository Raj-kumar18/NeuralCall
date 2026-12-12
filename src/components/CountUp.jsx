import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, reduceMotion } from '../lib/motion.js';

/* Counts to `value` when it scrolls into view (and tweens smoothly if `value` changes later). */
export default function CountUp({ value, format = (v) => String(Math.round(v)), duration = 1.8, start = 'top 88%', className }) {
  const el = useRef(null);
  const shown = useRef(null); // null until the first count has finished or started

  useEffect(() => {
    const node = el.current;
    if (!node) return undefined;
    const set = (v) => {
      shown.current = v;
      node.textContent = format(v);
    };
    if (reduceMotion()) {
      set(value);
      return undefined;
    }
    let tween;
    let st;
    const obj = { v: shown.current ?? 0 };
    const run = (d) => {
      if (tween) return;
      tween = gsap.to(obj, { v: value, duration: d, ease: 'power3.out', onUpdate: () => set(obj.v), onComplete: () => set(value) });
    };
    if (shown.current === null) {
      set(0);
      st = ScrollTrigger.create({ trigger: node, start, once: true, onEnter: () => run(duration) });
      /* already on screen, or already scrolled past, when it was created: count now */
      if (st.progress > 0) run(duration);
    } else {
      run(0.6);
    }
    return () => {
      if (tween) tween.kill();
      if (st) st.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span ref={el} className={className}>
      {format(value)}
    </span>
  );
}
