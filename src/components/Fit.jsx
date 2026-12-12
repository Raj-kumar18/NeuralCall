import { useRef } from 'react';
import useReveal from '../lib/useReveal.js';

export default function Fit() {
  const root = useRef(null);
  useReveal(root);

  return (
    <section className="sec fit" id="fit" ref={root}>
      <div className="wrap fit-grid">
        <div>
          <p className="eyebrow" data-reveal><b>04</b> Where NeuroCall fits</p>
          <h2 className="h2" data-split>A signal, <em>not a verdict.</em></h2>
          <p className="lead" data-reveal>
            NeuroCall listens to the call and tells your team when a voice looks synthetic. It does not make the final decision. Your policy does: step-up check, callback, or escalation.
          </p>

          <div className="fit-lists" data-reveal>
            <div>
              <h4>Where it helps</h4>
              <ul>
                <li>Contact or payout details changed on a call</li>
                <li>Money, limits and credential resets asked for by voice</li>
                <li>Agents who cannot tell a clone from a customer by ear</li>
              </ul>
            </div>
            <div>
              <h4>Not covered</h4>
              <ul>
                <li>Executive approvals by phone or WhatsApp</li>
                <li>Phishing and OTP scams</li>
                <li>Deepfaked KYC selfies and documents</li>
                <li>Any fraud with no voice call</li>
              </ul>
            </div>
          </div>
        </div>

        <figure className="flow" data-reveal>
          <svg viewBox="0 0 640 330" role="img" aria-label="The caller's audio reaches the agent desk. A copy goes to NeuroCall, which sends a signal to the agent desk. Your policy decides what happens next.">
            <defs>
              <linearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#3b82f6" />
                <stop offset="1" stopColor="#7c4dff" />
              </linearGradient>
              <marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M1 1 9 5 1 9" fill="none" stroke="#a0a6ba" strokeWidth="1.5" strokeLinecap="round" />
              </marker>
              <marker id="ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M1 1 9 5 1 9" fill="none" stroke="#b9a0ff" strokeWidth="1.5" strokeLinecap="round" />
              </marker>
            </defs>

            {/* paths */}
            <path className="flow-line" d="M168 72H250" markerEnd="url(#ah)" />
            <path className="flow-line" d="M424 72H486" markerEnd="url(#ah)" />
            <path className="flow-line alt" d="M88 108V252H250" markerEnd="url(#ah2)" />
            <path className="flow-line alt up" d="M337 218V110" markerEnd="url(#ah2)" />

            {/* nodes */}
            <g className="node">
              <rect x="8" y="40" width="160" height="68" rx="18" />
              <text x="88" y="70" textAnchor="middle" className="n1">Caller</text>
              <text x="88" y="90" textAnchor="middle" className="n2">sounds like your customer</text>
            </g>
            <g className="node">
              <rect x="250" y="40" width="174" height="68" rx="18" />
              <text x="337" y="70" textAnchor="middle" className="n1">Agent desk</text>
              <text x="337" y="90" textAnchor="middle" className="n2">sees the signal</text>
            </g>
            <g className="node">
              <rect x="486" y="40" width="146" height="68" rx="18" />
              <text x="559" y="70" textAnchor="middle" className="n1">Your policy</text>
              <text x="559" y="90" textAnchor="middle" className="n2">decides</text>
            </g>
            <g className="node nc">
              <rect x="250" y="218" width="174" height="68" rx="18" />
              <text x="337" y="248" textAnchor="middle" className="n1">NeuroCall</text>
              <text x="337" y="268" textAnchor="middle" className="n2">listens for synthetic voice</text>
            </g>

            {/* labels */}
            <text x="209" y="62" textAnchor="middle" className="lbl">call audio</text>
            <text x="455" y="62" textAnchor="middle" className="lbl">acts</text>
            <text x="98" y="196" className="lbl">audio copy</text>
            <text x="347" y="172" className="lbl lp">signal</text>

            {/* outputs */}
            <g className="outs">
              <text x="559" y="150" textAnchor="middle" className="out">step-up check</text>
              <text x="559" y="172" textAnchor="middle" className="out">callback on file number</text>
              <text x="559" y="194" textAnchor="middle" className="out">escalate to fraud desk</text>
            </g>
            <path d="M559 112V132" className="flow-line" markerEnd="url(#ah)" />
          </svg>
          <figcaption>Simplified. Neural Defend says NeuroCall connects to call streams in a vendor-neutral way; the exact set-up is scoped in an evaluation.</figcaption>
        </figure>
      </div>
    </section>
  );
}
