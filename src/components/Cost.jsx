import { useMemo, useRef } from 'react';
import Button from './Button.jsx';
import CountUp from './CountUp.jsx';
import useReveal from '../lib/useReveal.js';
import { defaultForm, model, readProfile } from '../lib/model.js';
import { inr, rupees, int, dec } from '../lib/format.js';

export default function Cost() {
  const root = useRef(null);
  useReveal(root);

  /* the example bank uses exactly the calculator's defaults, so the two always agree */
  const ex = useMemo(() => {
    const p = readProfile(defaultForm());
    return { p, m: model(p) };
  }, []);

  return (
    <section className="sec cost" id="cost" ref={root}>
      <div className="wrap">
        <div className="cost-grid">
          <div className="cost-copy">
            <p className="eyebrow" data-reveal><b>02</b> The cost</p>
            <h2 className="h2" data-split>The cost of one <em>fake call.</em></h2>
            <p className="lead" data-reveal>One number, with the working shown. Every figure has a source, or is labelled as our assumption.</p>
            <div data-reveal><Button href="#calc" variant="dark">Work it out for your bank</Button></div>
          </div>

          <article className="receipt" data-reveal aria-label="Cost of one successful fake call">
            <header>
              <span>One successful fake call</span>
              <span>₹ INR</span>
            </header>
            <div className="rc-row">
              <div>
                <b>Money at risk</b>
                <small>RBI Annual Report 2024-25, Table VI.3: ₹520 crore across 13,516 card and internet frauds of ₹1 lakh and above, so ₹3.85 lakh each.</small>
              </div>
              <span className="amt tnum"><CountUp value={385000} format={(v) => rupees(v)} /></span>
            </div>
            <div className="rc-row">
              <div>
                <b>Handling</b>
                <small>Our assumption: investigation and clean-up, 16 analyst hours at ₹600.</small>
              </div>
              <span className="amt tnum"><CountUp value={10000} format={(v) => rupees(v)} /></span>
            </div>
            <div className="rc-total">
              <span>Cost of one fake call</span>
              <span className="big tnum"><CountUp value={3.95} duration={2.2} format={(v) => '₹' + v.toFixed(2) + ' lakh'} /></span>
            </div>
            <p className="rc-note">
              RBI’s figure is the amount involved before recoveries, for the card and internet channel, not a per-victim loss in a voice attack. RBI’s later revision (13,332 cases, ₹517 crore) gives ₹3.88 lakh.
            </p>
          </article>
        </div>

        <div className="ex" data-reveal>
          <p className="ex-h">
            <b>Example:</b> a bank taking {int(ex.p.calls)} calls a day. About {dec(ex.m.successful)} cloned-voice calls a year get through its checks.
            <small>Illustrative. Assumptions are editable in the calculator below.</small>
          </p>
          <div className="ex-grid">
            <div className="ex-cell bad">
              <span>Loss today</span>
              <b className="tnum"><CountUp value={ex.m.lossToday} format={inr} /></b>
            </div>
            <div className="ex-cell">
              <span>With NeuroCall</span>
              <b className="tnum"><CountUp value={ex.m.withNeuro} format={inr} /></b>
            </div>
            <div className="ex-cell good">
              <span>Net saving a year</span>
              <b className="tnum"><CountUp value={ex.m.net} format={inr} /></b>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
