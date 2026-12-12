import { useRef } from 'react';
import Button from './Button.jsx';
import useReveal from '../lib/useReveal.js';

const A = ({ href, children }) => (
  <a className="inl" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

export default function Footer() {
  const root = useRef(null);
  useReveal(root);

  return (
    <footer className="foot" id="next" ref={root}>
      <div className="wrap">
        <p className="eyebrow" data-reveal><b>08</b> The next step</p>
        <h2 className="display foot-h" data-split>Test it on <em>one queue.</em></h2>
        <p className="lead" data-reveal>
          Our proposal: send Neural Defend a week of your call recordings, including the ones you know were fake, and see what NeuroCall finds. Fifteen minutes to set it up.
        </p>
        <div className="foot-cta" data-reveal>
          <Button href="https://neuraldefend.com/book-a-demo">Request a NeuroCall evaluation</Button>
          <Button href="./lite/" variant="ghost" arrow={false}>Light version, no animation</Button>
        </div>

        <div className="foot-cols" data-reveal>
          <div>
            <h4>About this page</h4>
            <p>A student concept built for The Next Bet × Neural Defend at upGrad School of Technology. It is not an official Neural Defend product. “Neural Defend” and “NeuroCall” belong to Neural Defend. The call simulator is scripted: no real audio is analysed, and every name and number in it is made up. Nothing you type here leaves your browser.</p>
          </div>
          <div>
            <h4>Sources</h4>
            <ul>
              <li><A href="https://rbidocs.rbi.org.in/rdocs/AnnualReport/PDFs/06REGULATION29052025B32EB726AB144B19B7D887E0324650BE.PDF">RBI Annual Report 2024-25, Table VI.3 (29 May 2025)</A></li>
              <li><A href="https://fonearena.com/blog/?p=392454">McAfee, “The Artificial Imposter” survey, India (2023), via FoneArena</A></li>
              <li><A href="https://tribune.com.pk/story/2631405/ai-messaging-scam-costs-italys-top-bank-intesa-millions-sources-say">Reuters via Express Tribune, 25 Sep 2026 (Fideuram)</A></li>
              <li><A href="https://neuraldefend.com/platform/neurocall">Neural Defend: NeuroCall, FAQ, deployment, data handling</A></li>
              <li><A href="https://www.podonos.com/blog/audio-deepfake-detection-benchmark-neural-defend-leads">Podonos audio-deepfake benchmark (Oct 2026)</A></li>
            </ul>
          </div>
        </div>

        <div className="foot-base">
          <span>© 2026 One Call · student concept</span>
          <span>Illustrative estimates. Not financial advice.</span>
        </div>
      </div>
    </footer>
  );
}
