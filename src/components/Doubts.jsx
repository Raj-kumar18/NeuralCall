import { useRef, useState } from 'react';
import useReveal from '../lib/useReveal.js';
import { scrollToEl } from '../lib/motion.js';

const A = ({ href, children }) => (
  <a className="inl" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

const ITEMS = [
  {
    q: 'Will it flag genuine customers?',
    a: (
      <>
        <p>NeuroCall gives a signal, not a verdict. Neural Defend says the score should not auto-block by default; thresholds and manual review stay with you, and buyers are told to measure false positives themselves.</p>
        <p>On Neural Defend’s own phone-channel benchmark (simulated telephony, Podonos, Nov 2026), false positives on genuine clips were 0.4% to 1.5%. No live-call rate is published, so a pilot has to measure it. The calculator assumes 0.1% by default; it has a one-click switch to 1.5% so you can see how the saving moves.</p>
        <button type="button" className="link" onClick={() => scrollToEl(document.getElementById('calc'))}>Open the calculator</button>
      </>
    ),
    src: [['Neural Defend FAQ', 'https://neuraldefend.com/faq'], ['Podonos telephony results', 'https://github.com/podonos/audio-dfd-benchmark']],
  },
  {
    q: 'What happens to our call audio?',
    a: (
      <p>Neural Defend’s Zero Data Retention policy (v3.0, effective 9 Aug 2026) says call audio, recordings and voiceprints are not stored, and customer content is not used for training. It may keep the file name, size, score, timestamps, account IDs and logs.</p>
    ),
    src: [['Neural Defend data handling', 'https://neuraldefend.com/product-data-handling']],
  },
  {
    q: 'How long does set-up take?',
    a: (
      <>
        <p>Neural Defend lists managed cloud, private cloud or VPC, secure container, on-premises and air-gapped options, with a vendor-neutral connection to call streams. It names no specific telephony platform, and says telephony requirements are confirmed during evaluation.</p>
        <p>Its home page says go-live in under 24 hours; its FAQ ties that figure to the image SDK. So for a voice line, treat the timeline as “scoped in a pilot”.</p>
      </>
    ),
    src: [['Neural Defend deployment', 'https://neuraldefend.com/deployment'], ['Neural Defend FAQ', 'https://neuraldefend.com/faq']],
  },
  {
    q: 'How accurate is it?',
    a: (
      <p>Neural Defend’s Arcas models rank first of 28 systems (99.93% accuracy) on the Podonos audio-deepfake benchmark. The test uses English clips from about 25 voice-cloning tools, with predictions submitted by the vendors. A benchmark is not your call traffic, so we suggest testing on your own recordings.</p>
    ),
    src: [['Podonos benchmark write-up', 'https://www.podonos.com/blog/audio-deepfake-detection-benchmark-neural-defend-leads']],
  },
  {
    q: 'What will it cost?',
    a: (
      <p>Neural Defend does not publish a price. So the calculator works backwards: NeuroCall pays for itself if it costs less than the net saving it shows. Add a quote under “Adjust the assumptions” and it shows payback in months.</p>
    ),
    src: [],
  },
  {
    q: 'What does it not cover?',
    a: (
      <p>Executive approvals by phone or WhatsApp, phishing and OTP scams, deepfaked KYC selfies and documents, and any fraud with no voice call. The €95 million case targeted executives, so we do not claim NeuroCall would have stopped it.</p>
    ),
    src: [],
  },
];

export default function Doubts() {
  const root = useRef(null);
  const [open, setOpen] = useState(0);
  useReveal(root);

  return (
    <section className="sec doubts" id="doubts" ref={root}>
      <div className="wrap doubts-grid">
        <div className="doubts-head">
          <p className="eyebrow" data-reveal><b>07</b> Doubts</p>
          <h2 className="h2" data-split>Doubts, <em>answered honestly.</em></h2>
          <p className="lead" data-reveal>What Neural Defend publishes, what it does not, and where we are guessing.</p>
        </div>

        <ul className="acc" data-reveal>
          {ITEMS.map((it, i) => {
            const isOpen = open === i;
            return (
              <li key={it.q} className={isOpen ? 'is-open' : ''}>
                <h3>
                  <button type="button" aria-expanded={isOpen} aria-controls={`acc-${i}`} id={`acc-h-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                    <span className="acc-n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="acc-q">{it.q}</span>
                    <span className="acc-i" aria-hidden="true" />
                  </button>
                </h3>
                <div className="acc-p" id={`acc-${i}`} role="region" aria-labelledby={`acc-h-${i}`}>
                  <div>
                    <div className="acc-body">
                      {it.a}
                      {it.src.length > 0 && (
                        <p className="acc-src">
                          Sources: {it.src.map(([l, h], k) => (
                            <span key={h}>{k > 0 && ' · '}<A href={h}>{l}</A></span>
                          ))}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
