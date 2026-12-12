import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

export const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lenis (smooth scroll), driven by the GSAP ticker ---------- */
let lenis = null;
let tick = null;
export const getLenis = () => lenis;

export function startLenis() {
  if (lenis || reduceMotion()) return lenis;
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  tick = (t) => lenis && lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function stopLenis() {
  if (!lenis) return;
  gsap.ticker.remove(tick);
  lenis.destroy();
  lenis = null;
}

export function scrollToEl(el, opts = {}) {
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, {
      offset: opts.offset ?? -8,
      duration: opts.duration ?? 1.5,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      immediate: !!opts.immediate,
    });
  } else {
    el.scrollIntoView({ behavior: opts.immediate ? 'auto' : 'smooth', block: 'start' });
  }
}

let refreshTimer;
export function refreshSoon(ms = 160) {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(), ms);
}

/* ---------- scroll reveals ----------
   [data-split]  -> headline lines slide up from a mask
   [data-reveal] -> block fades up
   Returns a cleanup function. Nothing is hidden when the user prefers reduced motion. */
export function revealOnScroll(scope) {
  const kills = [];

  scope.querySelectorAll('[data-split]').forEach((el) => {
    const s = SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'ln',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 112,
          duration: 1.15,
          ease: 'power4.out',
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        }),
    });
    kills.push(() => s.revert());
  });

  scope.querySelectorAll('[data-reveal]').forEach((el) => {
    const t = gsap.fromTo(
      el,
      { y: 42, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      }
    );
    kills.push(() => {
      if (t.scrollTrigger) t.scrollTrigger.kill();
      t.kill();
    });
  });

  return () => kills.forEach((k) => k());
}

export { gsap, ScrollTrigger, SplitText, useGSAP };
