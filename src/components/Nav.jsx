import { useEffect, useRef } from 'react';
import Button from './Button.jsx';
import { gsap, scrollToEl, reduceMotion } from '../lib/motion.js';

const LINKS = [
  ['moment', 'The moment'],
  ['cost', 'The cost'],
  ['call', 'Take the call'],
  ['calc', 'Your number'],
  ['doubts', 'Doubts'],
];

export default function Nav({ ready }) {
  const bar = useRef(null);
  const prog = useRef(null);

  /* hide on scroll down, show on scroll up; thin progress line */
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (prog.current) prog.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      const hide = y > last && y > 240;
      if (Math.abs(y - last) > 6) bar.current && bar.current.classList.toggle('is-hidden', hide);
      bar.current && bar.current.classList.toggle('is-solid', y > 40);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!ready || reduceMotion()) return;
    /* clearProps: the hide-on-scroll class uses transform too, so GSAP must not leave inline styles behind */
    gsap.fromTo(
      bar.current,
      { yPercent: -110, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 1.1, ease: 'power4.out', delay: 0.5, clearProps: 'transform,opacity' }
    );
  }, [ready]);

  const go = (id) => (e) => {
    e.preventDefault();
    scrollToEl(document.getElementById(id));
  };

  return (
    <header className="nav" ref={bar}>
      <div className="nav-in wrap">
        <a className="brand" href="#top" onClick={go('top')} aria-label="One Call, back to top">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id="bm" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#4f8dff" />
                <stop offset="1" stopColor="#7c4dff" />
              </linearGradient>
            </defs>
            <g fill="url(#bm)">
              <rect x="10" y="26" width="7" height="12" rx="3.5" />
              <rect x="21" y="17" width="7" height="30" rx="3.5" />
              <rect x="32" y="9" width="7" height="46" rx="3.5" />
              <rect x="43" y="20" width="7" height="24" rx="3.5" />
            </g>
          </svg>
          <span>One <em>Call</em></span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={go(id)}>{label}</a>
          ))}
        </nav>
        <div className="nav-cta">
          <span className="nav-cta-long"><Button small variant="ghost" href="#call">Take the call</Button></span>
        </div>
      </div>
      <div className="nav-prog" aria-hidden="true"><i ref={prog} /></div>
    </header>
  );
}
