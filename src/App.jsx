import { useCallback, useEffect, useState } from 'react';
import Preloader from './components/Preloader.jsx';
import Cursor from './components/Cursor.jsx';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import Marquee from './components/Marquee.jsx';
import Moment from './components/Moment.jsx';
import Cost from './components/Cost.jsx';
import How from './components/How.jsx';
import Fit from './components/Fit.jsx';
import Simulator from './components/Simulator.jsx';
import Calculator from './components/Calculator.jsx';
import Doubts from './components/Doubts.jsx';
import Footer from './components/Footer.jsx';
import { ScrollTrigger, reduceMotion, startLenis, stopLenis, getLenis } from './lib/motion.js';

export default function App() {
  const [loading, setLoading] = useState(true); // preloader mounted
  const [ready, setReady] = useState(false); // curtain lifting: hero intro may start

  /* smooth scroll for the lifetime of the page */
  useEffect(() => {
    startLenis();
    return () => stopLenis();
  }, []);

  /* lock scrolling while the preloader runs; skip the preloader if the user asks for less motion */
  useEffect(() => {
    document.documentElement.classList.toggle('is-loading', loading);
    const lenis = getLenis();
    if (lenis) (loading ? lenis.stop() : lenis.start());
    if (!loading) {
      window.scrollTo(0, 0);
      ScrollTrigger.refresh();
    }
  }, [loading]);

  useEffect(() => {
    if (reduceMotion()) {
      setReady(true);
      setLoading(false);
    }
  }, []);

  /* layout shifts (fonts, images) move the triggers: re-measure once everything has loaded */
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);
    return () => window.removeEventListener('load', refresh);
  }, []);

  const onReveal = useCallback(() => setReady(true), []);
  const onDone = useCallback(() => setLoading(false), []);

  return (
    <>
      {loading && !reduceMotion() && <Preloader onReveal={onReveal} onDone={onDone} />}
      <div className="grain" aria-hidden="true" />
      <Cursor />
      <Nav ready={ready} />
      <main>
        <Hero ready={ready} />
        <Marquee />
        <Moment />
        <Cost />
        <How />
        <Fit />
        <Simulator />
        <Calculator />
        <Doubts />
      </main>
      <Footer />
    </>
  );
}
