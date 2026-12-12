import { useEffect, useMemo, useRef, useState } from 'react';
import Button from './Button.jsx';
import CountUp from './CountUp.jsx';
import useReveal from '../lib/useReveal.js';
import { gsap, scrollToEl, reduceMotion } from '../lib/motion.js';
import {
  ACTIONS, VERIFY, INDUSTRIES, SCENARIOS, FIT,
  defaultForm, presetActions, presetVerify, readProfile, anyAction, model, findLoopholes, scoreLabel, quickFill, EXAMPLE_TEXT,
} from '../lib/model.js';
import { inr, pct, int, dec, trim0 } from '../lib/format.js';

/* ---------- small form pieces ---------- */
function Num({ id, label, value, onChange, hint, step, min, max, placeholder, optional, span }) {
  return (
    <div className={`field${span ? ' span-2' : ''}`}>
      <label htmlFor={id}>{label}{optional && <span className="opt-tag">optional</span>}</label>
      <input id={id} type="number" inputMode="decimal" min={min} max={max} step={step} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

function Options({ items, state, onToggle, name }) {
  return (
    <div className="opts">
      {items.map((it) => (
        <label className="opt" key={it.id}>
          <input type="checkbox" name={name} value={it.id} checked={!!state[it.id]} onChange={() => onToggle(it.id)} />
          <span><b>{it.label}</b>{it.hint && <small>{it.hint}</small>}</span>
        </label>
      ))}
    </div>
  );
}

/* ---------- result pieces ---------- */
function Points({ p, m, loops }) {
  const level = scoreLabel(m.score);
  const high = loops.filter((l) => l.sev === 'High').length;
  let last;
  if (m.net <= 0) {
    last = <><b>At this volume NeuroCall would not pay for itself yet.</b> Fix the process loopholes first. NeuroCall pays off at higher call volumes or higher values at risk.</>;
  } else if (p.price > 0) {
    const after = m.net - p.price;
    const months = p.price / (m.net / 12);
    last = (
      <>
        <b>At {inr(p.price)} a year, the net benefit is {inr(after)} a year</b>
        {after > 0 ? <> and it pays back in about {trim0(months.toFixed(1))} months.</> : <>. On these assumptions it would not pay back.</>}
      </>
    );
  } else {
    last = <><b>NeuroCall pays for itself if it costs less than {inr(m.net)} a year</b> for this profile. Add a price under the assumptions to see payback.</>;
  }
  return (
    <ul className="points">
      <li className={`lv-${level.toLowerCase()}`}>
        <b>Risk level: {level} ({m.score} / 100).</b> Based on what callers can do by phone and how you verify them.
      </li>
      <li>
        {loops.length ? (
          <><b>{loops.length} loophole{loops.length === 1 ? '' : 's'} found{high ? `, ${high} high severity` : ''}.</b> Each one is listed below with the fix to make first.</>
        ) : (
          <><b>No loopholes found.</b> Nothing risky is available by phone, so a cloned voice has little to work with.</>
        )}
      </li>
      <li><b>One successful fake call costs about {inr(m.costPer)}.</b> That is {inr(p.value)} at risk plus {inr(p.handling)} for investigation and clean-up.</li>
      <li>
        {p.known > 0 ? (
          <><b>{dec(m.successful)} successful cloned-voice calls a year</b> (your own count). At {pct(m.success)} success per attempt, that implies about {dec(m.attempts)} attempts.</>
        ) : (
          <><b>About {dec(m.attempts)} cloned-voice attempts a year</b> are likely, and <b>{dec(m.successful)} get through</b> your current checks ({pct(m.success)} success rate).</>
        )}
      </li>
      <li>
        {m.net > 0 ? (
          <><b>NeuroCall could stop about {dec(m.prevented)} of those</b> ({pct(p.catchRate)} catch rate), saving <b>{inr(m.net)} a year</b> after the cost of false alarms.</>
        ) : (
          <><b>NeuroCall could stop about {dec(m.prevented)} of those</b> ({pct(p.catchRate)} catch rate), worth {inr(m.gross)}, but false alarms would cost {inr(m.friction)} a year.</>
        )}
      </li>
      <li>{last}</li>
    </ul>
  );
}

function Loop({ l, i }) {
  const sev = l.sev === 'High' ? 'high' : l.sev === 'Medium' ? 'med' : 'low';
  return (
    <li className="loop">
      <span className="n">{String(i + 1).padStart(2, '0')}</span>
      <div className="loop-body">
        <div className="loop-title"><b>{l.title}</b><span className={`sev ${sev}`}>{l.sev}</span></div>
        <p className="fix"><i>Fix first:</i> {l.fix}</p>
        <details className="more">
          <summary><span>Why this works on you</span><span className={`fit ${l.fit.k}`}>NeuroCall: {FIT[l.fit.k]}</span></summary>
          <ul>
            <li><b>How the attack works:</b> {l.how}</li>
            <li><b>Why it works on you:</b> {l.why}</li>
            <li><b>Where NeuroCall helps:</b> {l.fit.t}</li>
          </ul>
        </details>
      </div>
    </li>
  );
}

function MathRows({ p, m }) {
  const sc = SCENARIOS[p.scenario];
  return (
    <ol className="math">
      <li>Calls a year = {int(p.calls)} a day × 365 = <b>{int(m.callsYear)}</b></li>
      <li>Phone exposure = 0.2 + 0.2 × (risk weight of what callers can do, {trim0(m.w.toFixed(1))}), capped at 1 = <b>{trim0(m.exposure.toFixed(2))}</b></li>
      <li>
        Cloned-voice attempts a year = calls × attempt rate ({sc.per100k} per 100,000 calls, {sc.label.toLowerCase()}) × exposure = <b>{dec(m.attempts)}</b>
        {p.known > 0 && ' (replaced by your own incident count)'}
      </li>
      <li>Chance an attempt gets through = 60% minus your controls (OTP 12 points, callback 18, step-up 15, voiceprint 3), never below 10% = <b>{pct(m.success)}</b></li>
      <li>Successful attacks a year = attempts × chance = <b>{dec(m.successful)}</b></li>
      <li>Cost of one = money at risk + handling = {inr(p.value)} + {inr(p.handling)} = <b>{inr(m.costPer)}</b></li>
      <li>Loss today = successful attacks × cost of one = <b>{inr(m.lossToday)}</b></li>
      <li>Stopped with NeuroCall = successful attacks × catch rate ({pct(p.catchRate)}) = <b>{dec(m.prevented)}</b> attacks = <b>{inr(m.gross)}</b></li>
      <li>False-alarm cost = calls × {trim0((p.fpRate * 100).toFixed(2))}% × {inr(p.fpCost)} = <b>{inr(m.friction)}</b></li>
      <li>Net saving = stopped − false-alarm cost = <b>{inr(m.net)}</b></li>
    </ol>
  );
}

const LOAD_STEPS = [
  'Reading what callers can do by phone',
  'Checking your caller verification against cloned-voice attacks',
  'Estimating the loss and what NeuroCall could save',
];

export default function Calculator() {
  const root = useRef(null);
  const resHead = useRef(null);
  const mounted = useRef(false);
  useReveal(root);

  const [form, setForm] = useState(defaultForm);
  const [view, setView] = useState('form'); // form | loading | result
  const [lstep, setLstep] = useState(0);
  const [err, setErr] = useState(false);
  const [qf, setQf] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (group) => (id) => setForm((f) => ({ ...f, [group]: { ...f[group], [id]: !f[group][id] } }));
  const setIndustry = (v) => setForm((f) => ({ ...f, industry: v, actions: presetActions(v), verify: presetVerify(v) }));

  const p = useMemo(() => readProfile(form), [form]);
  const m = useMemo(() => model(p), [p]);
  const loops = useMemo(() => findLoopholes(p), [p]);
  const range = useMemo(() => ['cautious', 'aggressive'].map((k) => model({ ...p, scenario: k }).lossToday), [p]);

  /* bring the section into view whenever the step changes (not on first paint) */
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    scrollToEl(root.current, { offset: -64, duration: 1.1 });
    if (view === 'result' && resHead.current) resHead.current.focus({ preventScroll: true });
  }, [view]);

  /* the short "analysing" screen: presentation only, the maths is instant */
  useEffect(() => {
    if (view !== 'loading') return undefined;
    const per = reduceMotion() ? 90 : 480;
    setLstep(0);
    const timers = [
      setTimeout(() => setLstep(1), per),
      setTimeout(() => setLstep(2), per * 2),
      setTimeout(() => setLstep(3), per * 3 - 120),
      setTimeout(() => setView('result'), per * 3 + 220),
    ];
    return () => timers.forEach(clearTimeout);
  }, [view]);

  const analyse = (f = form) => {
    if (!anyAction(f)) {
      setErr(true);
      scrollToEl(document.getElementById('calc-actions'), { offset: -120 });
      return;
    }
    setErr(false);
    setView('loading');
  };

  const doQuickFill = () => {
    const r = quickFill(form.desc);
    setQf(r.note);
    setForm((f) => {
      const next = { ...f };
      if (r.industry) { next.industry = r.industry; next.actions = presetActions(r.industry); next.verify = presetVerify(r.industry); }
      if (r.calls) next.calls = r.calls;
      return next;
    });
  };

  const loadExample = () => {
    const f = { ...defaultForm(), desc: EXAMPLE_TEXT };
    setForm(f);
    setQf('');
    analyse(f);
  };

  const fpStress = form.fpPct === '1.5';

  return (
    <section className="sec calc" id="calc" ref={root}>
      <div className="wrap">
        <div className="calc-head">
          <p className="eyebrow" data-reveal><b>06</b> Your number</p>
          <h2 className="h2" data-split>Now, <em>your bank’s</em> number.</h2>
          <p className="lead" data-reveal>Two minutes, no sign-up. Tell us how your phone lines work. We show where a cloned voice can get in, what it could cost in a year, and how much NeuroCall could save.</p>
          <div className="chips" data-reveal>
            <span>Runs in your browser. Nothing is sent.</span>
            <span>Voice-channel fraud only</span>
            <span>Every number is editable</span>
          </div>
        </div>

        {/* ---------- form ---------- */}
        {view === 'form' && (
          <form className="cform" data-reveal autoComplete="off" noValidate onSubmit={(e) => { e.preventDefault(); analyse(); }}>
            <div className="panel">
              <div className="panel-head"><span className="num">01</span>Your business</div>
              <div className="panel-body grid-2">
                <div className="field span-2">
                  <label htmlFor="c-desc">Describe it in a sentence<span className="opt-tag">optional</span></label>
                  <textarea id="c-desc" rows="2" value={form.desc} onChange={(e) => set('desc', e.target.value)} placeholder="e.g. We are a mid-size NBFC. Customers call our care line, about 20,000 calls a day, to change details and ask for loan top-ups." />
                  <p className="hint"><button type="button" className="link sm" onClick={doQuickFill}>Auto-fill from my description</button> It matches keywords to a typical setup; adjust anything below. {qf}</p>
                </div>
                <div className="field">
                  <label htmlFor="c-ind">Industry</label>
                  <select id="c-ind" value={form.industry} onChange={(e) => setIndustry(e.target.value)}>
                    {Object.keys(INDUSTRIES).map((k) => <option key={k} value={k}>{INDUSTRIES[k].label}</option>)}
                  </select>
                </div>
                <Num id="c-calls" label="Calls a day to your care or help-desk lines" value={form.calls} onChange={(v) => set('calls', v)} min="0" step="100" />
                <Num span id="c-value" label="Money at risk if one takeover succeeds (₹)" value={form.value} onChange={(v) => set('value', v)} min="0" step="1000"
                  hint="Default ₹3.85 lakh: the average amount involved per card or internet fraud of ₹1 lakh and above in RBI’s FY2024-25 data. Use your own figure if you have one." />
              </div>
            </div>

            <div className="panel" id="calc-actions">
              <div className="panel-head"><span className="num">02</span>What can a caller get done by phone?</div>
              <Options items={ACTIONS} state={form.actions} onToggle={toggle('actions')} name="actions" />
              {err && <p className="err" role="alert">Pick at least one thing a caller can do by phone.</p>}
            </div>

            <div className="panel">
              <div className="panel-head"><span className="num">03</span>How do you verify callers today?</div>
              <Options items={VERIFY} state={form.verify} onToggle={toggle('verify')} name="verify" />
            </div>

            <div className="form-actions">
              <Button type="submit" onClick={(e) => { e.preventDefault(); analyse(); }}>Analyse my exposure</Button>
              <button type="button" className="link" onClick={loadExample}>Load an example (mid-size bank)</button>
            </div>
          </form>
        )}

        {/* ---------- loading ---------- */}
        {view === 'loading' && (
          <div className="load" role="status" aria-live="polite">
            <div className="load-card">
              <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
              <h3 className="h3">Analysing your phone channel…</h3>
              <ul className="load-steps">
                {LOAD_STEPS.map((t, i) => (
                  <li key={t} className={lstep > i ? 'done' : lstep === i ? 'active' : ''}>{t}</li>
                ))}
              </ul>
              <div className="load-bar" aria-hidden="true"><i style={{ '--per': reduceMotion() ? '90ms' : '480ms' }} /></div>
            </div>
          </div>
        )}

        {/* ---------- result ---------- */}
        {view === 'result' && (
          <div className="res">
            <button type="button" className="link" onClick={() => setView('form')}>← Change my answers</button>
            <h3 className="h2 res-h" tabIndex={-1} ref={resHead}>Your <em>result</em></h3>
            <p className="res-for">For: {INDUSTRIES[p.industry].label}, about {int(p.calls)} calls a day.</p>

            <div className="ins">
              <div className="ins-head">
                <span>What a cloned voice could cost you · per year</span>
                <div className="seg" role="radiogroup" aria-label="How often attempts happen">
                  {Object.keys(SCENARIOS).map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={form.scenario === k} className={form.scenario === k ? 'is-on' : ''} onClick={() => set('scenario', k)}>{SCENARIOS[k].label}</button>
                  ))}
                </div>
              </div>
              <div className="ins-grid tnum">
                <div className="ins-cell">
                  <div className="label">Loss today</div>
                  <div className="fig bad"><CountUp value={m.lossToday} format={inr} duration={1.5} start="top 100%" /></div>
                  <div className="sub">{p.known > 0 ? 'Based on your own incident count.' : `Range ${inr(range[0])} to ${inr(range[1])}.`}</div>
                </div>
                <div className="ins-cell">
                  <div className="label">With NeuroCall</div>
                  <div className="fig mix"><CountUp value={m.withNeuro} format={inr} duration={1.5} start="top 100%" /></div>
                  <div className="sub">Includes the cost of false alarms.</div>
                </div>
                <div className="ins-cell">
                  <div className="label">Net saving</div>
                  <div className={`fig ${m.net > 0 ? 'good' : 'bad'}`}><CountUp value={m.net} format={inr} duration={1.5} start="top 100%" /></div>
                  <div className="sub">{pct(p.catchRate)} of successful attempts stopped.</div>
                </div>
              </div>
            </div>

            <details className="fold">
              <summary><span className="sum"><b>Adjust the assumptions</b><small>Catch rate, handling cost, false alarms, price. The result updates live.</small></span></summary>
              <div className="fold-body assump">
                <div className="field">
                  <label htmlFor="a-catch">Catch rate with NeuroCall: <output>{Math.round(p.catchRate * 100)}%</output></label>
                  <input id="a-catch" type="range" min="30" max="95" step="5" value={form.catchPct} onChange={(e) => set('catchPct', e.target.value)} />
                  <p className="hint">Share of cloned-voice attempts flagged in time and acted on. Neural Defend publishes no live phone-call accuracy figure, so confirm this in a pilot on your own recordings.</p>
                </div>
                <Num id="a-handling" label="Handling cost per incident (₹)" value={form.handling} onChange={(v) => set('handling', v)} min="0" step="500" hint="Investigation and clean-up: 16 analyst hours at ₹600." />
                <Num id="a-known" label="Your own count of voice-fraud incidents last year" optional value={form.known} onChange={(v) => set('known', v)} min="0" step="1" placeholder="e.g. 12" hint="If you know it, it replaces our attempt-rate scenario." />
                <div className="field">
                  <label htmlFor="a-fp">False alarms: % of calls flagged wrongly</label>
                  <input id="a-fp" type="number" inputMode="decimal" min="0" max="5" step="0.05" value={form.fpPct} onChange={(e) => set('fpPct', e.target.value)} />
                  <p className="hint">
                    Each one costs an extra check.{' '}
                    <button type="button" className="link sm" onClick={() => set('fpPct', fpStress ? '0.1' : '1.5')}>
                      {fpStress ? 'Back to 0.1%' : 'Stress test: 1.5%'}
                    </button>{' '}
                    <span>1.5% is the highest false-positive rate on Neural Defend’s own phone-channel benchmark (simulated 8 kHz telephony). Live rates are not published.</span>
                  </p>
                </div>
                <Num id="a-fpcost" label="Cost of one extra check (₹)" value={form.fpCost} onChange={(v) => set('fpCost', v)} min="0" step="5" />
                <Num id="a-price" label="NeuroCall annual price (₹)" optional value={form.price} onChange={(v) => set('price', v)} min="0" step="10000" placeholder="Leave empty if unknown" hint="Neural Defend does not publish a price. Add a quote to see payback." />
              </div>
            </details>

            <div className="card">
              <h4>Key points</h4>
              <Points p={p} m={m} loops={loops} />
            </div>

            <div className="card">
              <h4>Where a cloned voice can get in <span className="tag-r">Rule-based · runs on your device</span></h4>
              {loops.length ? (
                <ol className="loops">{loops.map((l, i) => <Loop key={l.title} l={l} i={i} />)}</ol>
              ) : (
                <p className="fix">Nothing risky is available by phone, so a cloned voice has little to work with. Select what callers can do to see where it can get in.</p>
              )}
              <p className="notcov"><b>Not covered by NeuroCall:</b> executive approvals by phone, phishing and OTP scams, deepfaked KYC selfies and documents (NeuroVerify’s job), and any fraud with no voice call.</p>
            </div>

            <details className="fold">
              <summary><span className="sum"><b>How we calculated, with your numbers</b></span></summary>
              <div className="fold-body"><MathRows p={p} m={m} /></div>
            </details>

            <details className="fold">
              <summary><span className="sum"><b>Where the defaults come from</b><small>Sources and our assumptions</small></span></summary>
              <div className="fold-body defaults">
                <ul>
                  <li><b>Money at risk, ₹3.85 lakh.</b> RBI Annual Report 2024-25, Table VI.3: ₹520 crore across 13,516 card and internet frauds of ₹1 lakh and above (amount involved, before recoveries; not a per-victim loss, and not specific to voice). A bank-wide average used as a proxy. Replace it with your own figure.</li>
                  <li><b>Handling cost, ₹10,000.</b> Our assumption: 16 analyst hours at ₹600 an hour.</li>
                  <li><b>Attempt rate.</b> No public figure exists for targeted cloned-voice takeover attempts per call. Our three scenarios (1 in 500,000, 1 in 200,000 and 1 in 66,667 calls) are assumptions. Replace them with your fraud team’s count, or find the real rate with a pilot on your own recordings.</li>
                  <li><b>Chance an attempt gets through.</b> Our heuristic: 60% if you rely on knowledge questions and the agent’s ear, reduced by out-of-band checks such as OTP, callback and step-up.</li>
                  <li><b>Catch rate, 60%.</b> Our assumption. Neural Defend publishes no live phone-call accuracy figure for NeuroCall, so confirm it in an evaluation.</li>
                  <li><b>False alarms, 0.1% at ₹25.</b> Our assumption, close to Neural Defend’s headline 0.1% on studio clips. Its phone-channel benchmark shows 0.4% to 1.5%, which is why the stress test above exists.</li>
                </ul>
              </div>
            </details>

            <div className="cta-band">
              <div>
                <h3 className="h3">Test it on <em>your own calls</em>.</h3>
                <p>Send Neural Defend a week of your call recordings, including the ones you know were fake, and see what NeuroCall finds.</p>
              </div>
              <Button href="https://neuraldefend.com/book-a-demo">Request an evaluation</Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
