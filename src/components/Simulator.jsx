import { useEffect, useMemo, useRef, useState } from 'react';
import Button from './Button.jsx';
import CountUp from './CountUp.jsx';
import SimCanvas from './SimCanvas.jsx';
import useReveal from '../lib/useReveal.js';
import { gsap, scrollToEl, reduceMotion } from '../lib/motion.js';
import { inr } from '../lib/format.js';
import { SCENARIOS, CHECKS, ACTIONS, LOSS, EXTRA_CHECK, stepMs, typeMs, outcomeOf, signalState } from '../sim/scenarios.js';

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/* the caller's words appear as if live-transcribed */
function LiveText({ text, typing, ms }) {
  const instant = reduceMotion();
  const [n, setN] = useState(typing && !instant ? 0 : text.length);
  useEffect(() => {
    if (!typing || instant) {
      setN(text.length);
      return undefined;
    }
    setN(0);
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= text.length) clearInterval(id);
    }, ms);
    return () => clearInterval(id);
  }, [typing, text, ms, instant]);
  return (
    <>
      {text.slice(0, n)}
      {typing && n < text.length && <span className="caret" aria-hidden="true" />}
    </>
  );
}

const SIGNAL_TEXT = {
  idle: ['Listening for the caller', 'NeuroCall scores the voice while the caller speaks.'],
  clear: ['No cloned-voice indicators so far', 'Carry on with your normal checks.'],
  watch: ['Analysing the voice…', 'Indicators are building. Keep the caller talking.'],
  flag: ['Cloned-voice indicators detected', 'Do not approve on voice alone. Use a step-up check, or call back on the number on file.'],
};
const SIGNAL_TAG = { idle: 'Listening', clear: 'Clear', watch: 'Analysing', flag: 'Flagged' };
const BADGE = { loss: 'Lost ' + inr(LOSS), saved: 'Stopped', served: 'Served', friction: 'Challenged' };

function outcomeCopy(sc, action, on, outcome) {
  const how = {
    stepup: 'You asked for approval in the app, and the fraudster could not give it.',
    callback: 'You called the number on file, and the fraudster was not on the line.',
    escalate: 'The fraud desk took over, and the fraudster could not get through.',
  }[action];

  if (outcome === 'loss') {
    return {
      tone: 'bad',
      head: 'The fake call succeeded',
      amount: '−' + inr(LOSS),
      sub: 'lost',
      pts: [
        'The voice was a clone of a real customer, and it passed all three identity checks.',
        sc.loss,
        on
          ? 'NeuroCall’s signal was on screen. Approving anyway overrides it; a real policy would force a step-up here.'
          : 'You had nothing to tell the voice from a real customer. Most people would not either: in McAfee’s 2023 survey, 69% of Indian adults were not confident they could tell.',
      ],
    };
  }
  if (outcome === 'saved') {
    return {
      tone: 'good',
      head: 'The fake call was stopped',
      amount: '+' + inr(LOSS),
      sub: 'saved',
      pts: [
        'The voice was a clone, and it had passed all three identity checks.',
        how,
        on
          ? 'NeuroCall flagged the voice early, so you knew which call needed the extra step.'
          : 'Careful, or lucky. With no signal, the only safe habit is to challenge every caller. The genuine call shows what that costs.',
      ],
    };
  }
  if (outcome === 'served') {
    return {
      tone: 'good',
      head: 'Genuine customer, served',
      amount: '0',
      sub: 'extra cost',
      pts: [
        'The right call: this was the real customer, and they were served in about 40 seconds.',
        on
          ? 'NeuroCall showed no cloned-voice indicators, so you could approve with confidence.'
          : 'You could not have known. The cloned callers sound just as natural and pass the same questions.',
      ],
    };
  }
  return {
    tone: 'warn',
    head: 'Genuine customer, challenged',
    amount: '−' + inr(EXTRA_CHECK),
    sub: 'extra check',
    pts: [
      'This was the real customer. They were safe, but they had to wait for an extra check.',
      `One extra check costs about ${inr(EXTRA_CHECK)} plus the customer’s patience. Across thousands of calls, it adds up.`,
      on
        ? 'NeuroCall showed no cloned-voice indicators, so the extra step was not needed.'
        : 'With no signal you cannot tell which calls need the extra step. Challenge everyone and annoy real customers, or trust everyone and lose money.',
    ],
  };
}

export default function Simulator() {
  const root = useRef(null);
  const tx = useRef(null);
  const out = useRef(null);
  const stage = useRef(null);
  const decideRef = useRef(null);
  const live = useRef({ speaking: null, level: 0, on: false, listening: false });
  useReveal(root);

  const [sid, setSid] = useState('genuine');
  const [on, setOn] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | ringing | live | done
  const [step, setStep] = useState(0);
  const [secs, setSecs] = useState(0);
  const [picked, setPicked] = useState(null);
  const [results, setResults] = useState({});

  const idx = SCENARIOS.findIndex((s) => s.id === sid);
  const sc = SCENARIOS[idx];
  const holdIdx = sc.steps.findIndex((s) => s.hold);
  const current = sc.steps[Math.min(step, sc.steps.length - 1)];
  const upTo = phase === 'idle' || phase === 'ringing' ? -1 : step;
  const seen = sc.steps.slice(0, upTo + 1);
  const lines = seen.filter((s) => !s.hold);
  const passed = new Set(seen.flatMap((s) => s.checks || []));
  let signal = 0;
  seen.forEach((s) => { if (typeof s.signal === 'number') signal = s.signal; });
  const callerHeard = lines.some((l) => l.who === 'caller');
  const sstate = signalState(signal, callerHeard);
  const atRequest = phase === 'live' && !!current.hold;
  const speaking = phase === 'live' && !current.hold ? current.who : null;

  /* feed the canvases */
  useEffect(() => {
    live.current = { speaking, level: signal, on, listening: phase === 'live' && callerHeard };
  });

  /* ringing -> live */
  useEffect(() => {
    if (phase !== 'ringing') return undefined;
    const t = setTimeout(() => { setStep(0); setSecs(0); setPhase('live'); }, reduceMotion() ? 200 : 1100);
    return () => clearTimeout(t);
  }, [phase]);

  /* the scripted call advances step by step */
  useEffect(() => {
    if (phase !== 'live') return undefined;
    const s = sc.steps[step];
    if (!s || s.hold) return undefined;
    const t = setTimeout(() => setStep((n) => n + 1), stepMs(s));
    return () => clearTimeout(t);
  }, [phase, step, sc]);

  /* call timer */
  useEffect(() => {
    if (phase !== 'live') return undefined;
    const id = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  /* keep the newest line in view inside the transcript */
  useEffect(() => {
    if (tx.current) tx.current.scrollTop = tx.current.scrollHeight;
  }, [step, phase]);

  /* when the request arrives, make sure the decision buttons are on screen (phones especially) */
  useEffect(() => {
    if (!atRequest || !decideRef.current) return undefined;
    const t = setTimeout(() => {
      const el = decideRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top >= 80 && r.bottom <= window.innerHeight - 16) return;
      scrollToEl(el, { offset: -Math.max(90, window.innerHeight - r.height - 24), duration: 1 });
    }, 500);
    return () => clearTimeout(t);
  }, [atRequest]);

  /* result card: slide in and bring it on screen */
  useEffect(() => {
    if (phase !== 'done' || !out.current) return undefined;
    if (!reduceMotion()) gsap.fromTo(out.current, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' });
    const t = setTimeout(() => {
      const r = out.current && out.current.getBoundingClientRect();
      if (r && r.top > window.innerHeight * 0.62) scrollToEl(out.current, { offset: -Math.round(window.innerHeight * 0.18) });
    }, 350);
    return () => clearTimeout(t);
  }, [phase]);

  const start = (id = sid, nextOn = on) => {
    setSid(id);
    setOn(nextOn);
    setStep(0);
    setSecs(0);
    setPicked(null);
    setPhase('ringing');
    /* bring the call back on screen if the result card had scrolled it away */
    const r = stage.current && stage.current.getBoundingClientRect();
    if (r && (r.top < 40 || r.top > window.innerHeight * 0.5)) scrollToEl(stage.current, { offset: -88, duration: 1 });
  };
  const pick = (id) => {
    setSid(id);
    setStep(0);
    setSecs(0);
    setPicked(null);
    setPhase('idle');
  };
  const decide = (action) => {
    setPicked(action);
    setResults((r) => ({ ...r, [sid]: { action, on } }));
    setPhase('done');
  };

  const tally = useMemo(() => {
    let lost = 0;
    let saved = 0;
    let challenged = 0;
    let done = 0;
    SCENARIOS.forEach((s) => {
      const r = results[s.id];
      if (!r) return;
      done += 1;
      const o = outcomeOf(s, r.action);
      if (o === 'loss') lost += LOSS;
      if (o === 'saved') saved += LOSS;
      if (o === 'friction') challenged += 1;
    });
    return { lost, saved, challenged, done };
  }, [results]);

  const outcome = phase === 'done' ? outcomeOf(sc, picked) : null;
  const copy = outcome ? outcomeCopy(sc, picked, on, outcome) : null;
  const nextSc = SCENARIOS[(idx + 1) % SCENARIOS.length];
  const phoneTitle = { idle: 'Customer care line', ringing: 'Incoming call…', live: 'Call in progress', done: 'Call ended' }[phase];
  const hasResult = !!results[sid];

  /* the NeuroCall on/off switch is shown in the desk on wide screens, above the call on phones */
  const sw = (cls) => (
    <button type="button" role="switch" aria-checked={on} className={`sw ${cls}${on ? ' on' : ''}`} onClick={() => setOn((v) => !v)}>
      <span className="sw-t">NeuroCall</span>
      <i aria-hidden="true"><u /></i>
      <span className="sw-s">{on ? 'On' : 'Off'}</span>
    </button>
  );

  return (
    <section className="sec sim" id="call" ref={root}>
      <div className="wrap">
        <div className="sim-head">
          <p className="eyebrow" data-reveal><b>05</b> Take the call</p>
          <h2 className="h2" data-split>You are the agent. <em>Three calls</em> are waiting.</h2>
          <p className="lead" data-reveal>
            Not every caller is who they sound like. Take each call, check the caller, and decide. Start with NeuroCall off, then switch it on and replay.
          </p>
        </div>

        <div className="sim-bar" data-reveal>
          <div className="tabs" role="tablist" aria-label="Calls">
            {SCENARIOS.map((s) => {
              const r = results[s.id];
              const o = r ? outcomeOf(s, r.action) : null;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={sid === s.id}
                  className={`tab${sid === s.id ? ' is-on' : ''}`}
                  onClick={() => pick(s.id)}
                >
                  <span className="tn">{s.n}</span>
                  <span className="tt">{s.title}</span>
                  <span className={`tb ${o || ''}`}>{o ? BADGE[o] : 'Waiting'}</span>
                </button>
              );
            })}
          </div>
          {sw('sw-mobile')}
          <div className="shift tnum" aria-label="Your shift so far">
            <span>Your shift</span>
            <b className={tally.lost ? 'bad' : ''}>Lost {inr(tally.lost)}</b>
            <b className={tally.saved ? 'good' : ''}>Saved {inr(tally.saved)}</b>
            <b>{tally.challenged} genuine {tally.challenged === 1 ? 'caller' : 'callers'} challenged</b>
          </div>
        </div>

        <div className="stage" ref={stage} data-reveal>
          {/* ---------- the call ---------- */}
          <div className={`phone ph-${phase}`}>
            <div className="ph-top">
              <span className="ph-state"><i /> {phoneTitle}</span>
              <span className="ph-time tnum">{mmss(secs)}</span>
            </div>
            <div className="ph-who">
              <div className="avatar" aria-hidden="true">{phase === 'idle' ? '3' : sc.name.split(' ').map((w) => w[0]).join('')}</div>
              <div>
                <b>{phase === 'idle' ? '3 calls waiting' : sc.name}</b>
                <small>{phase === 'idle' ? 'Pick one, or start with the first' : `Caller ID ${sc.mobile}`}</small>
              </div>
            </div>
            {on && phase !== 'idle' && (
              <div className={`ph-nc ${sstate}`} aria-hidden="true">
                <i /><b>NeuroCall</b><span>{SIGNAL_TEXT[sstate][0]}</span>
              </div>
            )}
            <SimCanvas mode="voice" live={live} className="wave" />
            <ol className="tx" ref={tx} data-lenis-prevent aria-label="Live transcript">
              {lines.map((l, i) => (
                <li key={`${sid}-${i}`} className={`msg ${l.who}`}>
                  <span className="who">{l.who === 'agent' ? 'You' : sc.name.split(' ')[0]}</span>
                  <p><LiveText text={l.text} typing={phase === 'live' && i === lines.length - 1 && i === step} ms={typeMs(l)} /></p>
                </li>
              ))}
            </ol>

            {phase === 'idle' && (
              <div className="ph-cta">
                <p>{`Call ${sc.n}: “${sc.title}”`}</p>
                <Button onClick={() => start()}>{hasResult ? 'Take the call again' : 'Take the call'}</Button>
              </div>
            )}
            {phase === 'ringing' && (
              <div className="ph-cta ring"><span className="rings" aria-hidden="true"><i /><i /><i /></span><p>Connecting…</p></div>
            )}
            {phase === 'done' && (
              <div className="ph-end">
                <span>Call ended</span>
                <b className={sc.clone ? 'bad' : 'good'}>{sc.clone ? 'That caller was a cloned voice' : 'That caller was the real customer'}</b>
              </div>
            )}
          </div>

          {/* ---------- the agent desk ---------- */}
          <div className="desk">
            <div className="desk-top">
              <div className="rec">
                <span className="lbl">Customer record</span>
                <b>{sc.name}</b>
                <small>Account {sc.account} · Registered mobile {sc.mobile}</small>
              </div>
              {sw('sw-desk')}
            </div>

            <div className="block chk">
              <h4>Identity checks on this call</h4>
              <ul className="checks">
                {CHECKS.map((c) => (
                  <li key={c.id} className={passed.has(c.id) ? 'ok' : ''}><i aria-hidden="true" />{c.label}</li>
                ))}
              </ul>
              <p className="note" aria-live="polite">{passed.size === CHECKS.length ? 'All three checks passed.' : 'The caller is answering your questions.'}</p>
            </div>

            <div className={`block nc ${on ? 'is-on' : 'is-off'}`}>
              <div className="nc-head">
                <h4>NeuroCall signal</h4>
                {on && <span className={`tag ${sstate}`}>{SIGNAL_TAG[sstate]}</span>}
              </div>
              {on ? (
                <>
                  <SimCanvas mode="spectrum" live={live} className="spec" />
                  <div className={`meter ${sstate}`} style={{ '--lv': signal }} aria-hidden="true">
                    <i />
                    <span>Clear</span><span>Analysing</span><span>Flagged</span>
                  </div>
                  <div className={`banner ${sstate}`} role="status" aria-live="polite">
                    <b>{SIGNAL_TEXT[sstate][0]}</b>
                    <p>{SIGNAL_TEXT[sstate][1]}</p>
                  </div>
                </>
              ) : (
                <p className="nc-off">NeuroCall is off. You have the usual checks and your own ears.</p>
              )}
              <p className="fine">Scripted for this demo: no audio is analysed. The real NeuroCall gives a signal; your policy decides.</p>
            </div>

            <div className="block decide" ref={decideRef}>
              <h4>Your decision</h4>
              <p className="ask">
                {atRequest || phase === 'done' ? <><b>Request:</b> {sc.ask}</> : phase === 'live' ? 'Waiting for the caller’s request…' : 'Take the call to begin.'}
              </p>
              <div className="acts">
                {ACTIONS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className={`act${a.id === 'approve' ? ' warn' : ''}${picked === a.id ? ' picked' : ''}`}
                    disabled={!atRequest}
                    onClick={() => decide(a.id)}
                  >
                    <b>{a.label}</b>
                    <small>{a.hint}</small>
                  </button>
                ))}
              </div>
              {phase === 'live' && !atRequest && (
                <button type="button" className="link skip" onClick={() => setStep(holdIdx)}>Skip to the request</button>
              )}
            </div>
          </div>
        </div>

        {/* ---------- result ---------- */}
        {copy && (
          <div className={`outcome ${copy.tone}`} ref={out} role="status" aria-live="polite">
            <div className="oc-top">
              <div>
                <span className="oc-k">{sc.clone ? 'Cloned voice' : 'Real customer'} · NeuroCall {on ? 'on' : 'off'}</span>
                <h3 className="h3">{copy.head}</h3>
              </div>
              <div className="oc-amt tnum">
                {copy.amount === '0' ? '₹0' : <CountUp value={copy.tone === 'warn' ? EXTRA_CHECK : LOSS} duration={1} start="top 100%" format={(v) => copy.amount[0] + inr(v)} />}
                <small>{copy.sub}</small>
              </div>
            </div>
            <ul className="oc-pts">
              {copy.pts.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <div className="oc-acts">
              {!on && outcome === 'loss' ? (
                <>
                  <Button onClick={() => start(sid, true)}>Replay with NeuroCall on</Button>
                  <Button variant="ghost" arrow={false} onClick={() => start(nextSc.id, on)}>Next call: {nextSc.title}</Button>
                </>
              ) : (
                <>
                  <Button onClick={() => start(nextSc.id, on)}>Next call: {nextSc.title}</Button>
                  <Button variant="ghost" arrow={false} onClick={() => start(sid, !on)}>Replay with NeuroCall {on ? 'off' : 'on'}</Button>
                </>
              )}
              {tally.done >= 2 && (
                <Button variant="ghost" href="#calc">Work out the number for your bank</Button>
              )}
            </div>
          </div>
        )}

        <p className="sim-note" data-reveal>
          A scripted simulation. Names, numbers and voices are made up, no real audio is analysed, and the screen is not Neural Defend’s actual NeuroCall interface. A callback to the number on file also stops this fraud; NeuroCall tells you which calls need one.
        </p>
      </div>
    </section>
  );
}
