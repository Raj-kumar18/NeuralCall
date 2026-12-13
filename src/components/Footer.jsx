import { useRef } from 'react';
import Button from './Button.jsx';
import useReveal from '../lib/useReveal.js';
import { getLenis, scrollToEl } from '../lib/motion.js';

const A = ({ href, children }) => (
  <a className="inl" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

export default function Footer() {
  const root = useRef(null);
  const list = useRef(null);
  useReveal(root);

  /* The fold opens at the very bottom of the page. Re-measure for Lenis, then scroll just far enough to show the whole list. */
  const onToggle = (e) => {
    if (!e.currentTarget.open) return;
    setTimeout(() => {
      const l = getLenis();
      if (l) l.resize();
      const el = list.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 24) {
        scrollToEl(el, { offset: Math.min(-8, r.height - window.innerHeight + 140), duration: 0.9 });
      }
    }, 60);
  };

  return (
    <footer className="foot" id="next" ref={root}>
      <div className="wrap">
        <p className="eyebrow" data-reveal><b>08</b> The next step</p>
        <h2 className="display foot-h" data-split>Test it on <em>one queue.</em></h2>
        <p className="lead" data-reveal>
          Our proposal: send Neural Defend a week of your call recordings, including the ones you know were fake, and see what NeuroCall finds.
        </p>
        <div className="foot-cta" data-reveal>
          <Button href="https://neuraldefend.com/book-a-demo">Request a NeuroCall evaluation</Button>
        </div>

        <div className="foot-cols" data-reveal>
          <div>
            <h4>About this page</h4>
            <p>Built for The Next Bet × Neural Defend at upGrad School of Technology. This is independent work, not an official Neural Defend product. “Neural Defend” and “NeuroCall” belong to Neural Defend. The call simulator is scripted: no real audio is analysed, and every name and number in it is made up. Nothing you type here leaves your browser.</p>
          </div>
          <div>
            <details className="srcs" onToggle={onToggle}>
              <summary>
                <h4>Sources</h4>
                <span>5 links</span>
              </summary>
              <ul ref={list}>
                <li><A href="https://rbidocs.rbi.org.in/rdocs/AnnualReport/PDFs/06REGULATION29052025B32EB726AB144B19B7D887E0324650BE.PDF">RBI Annual Report 2024-25, Table VI.3 (29 May 2025)</A></li>
                <li><A href="https://fonearena.com/blog/?p=392454">McAfee, “The Artificial Imposter” survey, India (2023), via FoneArena</A></li>
                <li><A href="https://tribune.com.pk/story/2631405/ai-messaging-scam-costs-italys-top-bank-intesa-millions-sources-say">Reuters via Express Tribune, 25 Sep 2026 (Fideuram)</A></li>
                <li><A href="https://neuraldefend.com/platform/neurocall">Neural Defend: NeuroCall, FAQ, deployment, data handling</A></li>
                <li><A href="https://www.podonos.com/blog/audio-deepfake-detection-benchmark-neural-defend-leads">Podonos audio-deepfake benchmark (Oct 2026)</A></li>
              </ul>
            </details>
          </div>
        </div>

        <div className="foot-base">
          <span>© 2026 One Call</span>
          <span>Illustrative estimates. Not financial advice.</span>
        </div>
      </div>
    </footer>
  );
}
