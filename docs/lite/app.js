/* Voice Fraud Loss Calculator: model, loophole rules and rendering.
   Student concept for The Next Bet x Neural Defend. Runs entirely in the browser.
   The "analysis" is rule-based and transparent. Nothing is sent anywhere. */
(() => {
'use strict';

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const num = (v, d = 0) => { const n = parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) ? n : d; };
const trim0 = (s) => (s.includes('.') ? s.replace(/\.?0+$/, '') : s);
function inr(n) {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  if (a >= 1e7) { const c = a / 1e7; return sign + '₹' + trim0(c.toFixed(c >= 100 ? 0 : c >= 10 ? 1 : 2)) + ' crore'; }
  if (a >= 1e5) { const l = a / 1e5; return sign + '₹' + trim0(l.toFixed(l >= 100 ? 0 : l >= 10 ? 1 : 2)) + ' lakh'; }
  return sign + '₹' + Math.round(a).toLocaleString('en-IN');
}
const pct = (x, d = 0) => trim0((x * 100).toFixed(d)) + '%';
const int = (n) => Math.round(n).toLocaleString('en-IN');
const dec = (n) => (n >= 100 ? int(n) : trim0(n.toFixed(1)));

/* ---------- data ---------- */
const ACTIONS = [
  { id: 'mobile', label: 'Change mobile number, email or address', hint: 'Often the first step of an account takeover', w: 1.0 },
  { id: 'reset',  label: 'Reset a PIN, password or MFA; unblock a card', hint: 'Help-desk and card-services resets', w: 1.0 },
  { id: 'limit',  label: 'Raise transaction or credit limits', hint: '', w: 0.7 },
  { id: 'payee',  label: 'Add or change payout or bank details', hint: 'Payees, refund accounts, maturity or claim payouts', w: 1.0 },
  { id: 'funds',  label: 'Release money', hint: 'Transfers, loan top-ups, refunds, claim or surrender payouts', w: 1.0 },
  { id: 'device', label: 'Enrol a new device or re-bind the account', hint: '', w: 0.9 },
  { id: 'sim',    label: 'Replace a SIM or port out a number', hint: 'Telecom', w: 1.0 },
  { id: 'info',   label: 'Share balances or account details', hint: 'Lower risk, but it feeds later attacks', w: 0.2 }
];
const VERIFY = [
  { id: 'kba',        label: 'Date of birth or personal details', hint: 'Knowledge-based questions' },
  { id: 'otp',        label: 'OTP to the registered mobile', hint: '' },
  { id: 'voiceprint', label: 'Voice biometrics (voiceprint)', hint: '' },
  { id: 'callback',   label: 'Callback to the number on file', hint: '' },
  { id: 'stepup',     label: 'Extra check or manual review for high-risk requests', hint: '' },
  { id: 'judgement',  label: 'The agent’s judgement of the caller', hint: '“Sounds like them”' }
];
const INDUSTRIES = {
  bank:      { label: 'Bank or small-finance bank',        actions: ['mobile', 'reset', 'limit', 'payee', 'funds', 'info'], verify: ['kba', 'otp'] },
  nbfc:      { label: 'NBFC or digital lender',            actions: ['mobile', 'payee', 'funds', 'limit', 'info'],          verify: ['kba', 'otp'] },
  fintech:   { label: 'Fintech, wallet or payments app',   actions: ['mobile', 'device', 'reset', 'limit', 'funds', 'info'], verify: ['kba', 'otp'] },
  insurance: { label: 'Insurance company',                 actions: ['mobile', 'payee', 'funds', 'info'],                   verify: ['kba', 'judgement'] },
  telecom:   { label: 'Telecom operator',                  actions: ['sim', 'mobile', 'device', 'info'],                    verify: ['kba', 'otp'] },
  helpdesk:  { label: 'Enterprise IT help desk or BPO',    actions: ['reset', 'device'],                                    verify: ['kba', 'judgement'] },
  ecom:      { label: 'E-commerce or marketplace',         actions: ['mobile', 'payee', 'funds', 'info'],                   verify: ['kba', 'judgement'] },
  other:     { label: 'Something else with a phone line',  actions: ['mobile', 'reset', 'info'],                            verify: ['kba'] }
};
const SCENARIOS = {
  cautious:   { label: 'Cautious',   per100k: 0.2 },
  likely:     { label: 'Likely',     per100k: 0.5 },
  aggressive: { label: 'Aggressive', per100k: 1.5 }
};
const KEYWORDS = [
  ['telecom',   /telecom|\bsim\b|port.?out|broadband|\bisp\b|mobile operator/i],
  ['insurance', /insur|policy|premium|surrender|maturity/i],
  ['helpdesk',  /help ?desk|it support|service desk|\bbpo\b|outsourc/i],
  ['nbfc',      /nbfc|micro ?finance|gold loan|housing finance/i],
  ['bank',      /\bbank\b|banking|small finance|co-?operative/i],
  ['fintech',   /fintech|wallet|\bupi\b|payments? app|neo ?bank/i],
  ['nbfc',      /lender|lending|\bloans?\b/i],
  ['ecom',      /e-?commerce|marketplace|retail|shop|refund|delivery/i]
];
const SEV = { High: 3, Medium: 2, Low: 1 };
const FIT = { strong: 'Strong fit', partial: 'Partial fit', support: 'Complements your controls', none: 'Not covered' };
const state = { analysed: false, loopsKey: null, timers: [] };

/* ---------- model ---------- */
function model(p) {
  const w = ACTIONS.reduce((s, a) => s + (p.actions[a.id] ? a.w : 0), 0);
  const exposure = clamp(0.2 + 0.2 * w, 0.2, 1);
  let success = 0.60;
  if (p.verify.otp) success -= 0.12;
  if (p.verify.callback) success -= 0.18;
  if (p.verify.stepup) success -= 0.15;
  if (p.verify.voiceprint) success -= 0.03;
  success = clamp(success, 0.10, 0.80);
  const callsYear = p.calls * 365;
  const rate = SCENARIOS[p.scenario].per100k / 100000;
  const costPer = p.value + p.handling;
  let attempts, successful;
  if (p.known > 0) { successful = p.known; attempts = successful / success; }
  else { attempts = callsYear * rate * exposure; successful = attempts * success; }
  const lossToday = successful * costPer;
  const prevented = successful * p.catchRate;
  const gross = prevented * costPer;
  const friction = callsYear * p.fpRate * p.fpCost;
  const net = gross - friction;
  const withNeuro = lossToday - net;
  const score = Math.round(100 * (0.5 * (success - 0.10) / 0.70 + 0.5 * (exposure - 0.2) / 0.8));
  return { w, exposure, success, callsYear, costPer, attempts, successful, lossToday, prevented, gross, friction, net, withNeuro, score };
}
function scoreLabel(s) { return s < 30 ? 'Low' : s < 55 ? 'Moderate' : s < 80 ? 'High' : 'Critical'; }

/* ---------- loophole rules ---------- */
function findLoopholes(p) {
  const A = p.actions, V = p.verify, out = [];
  const risky = ['mobile', 'reset', 'limit', 'payee', 'funds', 'device', 'sim'].some(k => A[k]);
  const oob = V.callback || V.stepup;
  const add = (o) => out.push(o);

  if (A.mobile || A.payee) add({ score: 9, sev: oob ? 'Medium' : 'High',
    title: 'Contact or payout details can be changed on a call',
    how: 'A cloned voice plus a few breached details gets the registered mobile, email or payout account changed. After that, every OTP and alert goes to the fraudster.',
    why: oob ? 'You have a callback or step-up check, but nothing tells the agent the voice itself may be synthetic, so a convincing caller can still talk past it.'
             : 'Nothing stands between a convincing caller and the change except questions a fraudster can answer.',
    fix: 'No detail change on voice alone. Confirm in the app or by callback to the number already on file, and add a cooling-off period before the first payout to a new account.',
    fit: { k: 'strong', t: 'The agent sees a cloned-voice signal before the change is made, and your policy can force a step-up.' } });

  if (A.funds || A.limit) add({ score: 9, sev: V.callback ? 'Medium' : 'High',
    title: 'Money and limits can move on a voice request',
    how: 'After a takeover, the fraudster asks for a transfer, a loan top-up, a refund or a higher limit, in a voice that sounds like the account owner.',
    why: V.callback ? 'A callback helps, but only if it goes to a number that was on file before the call, and that number may already have been changed.'
                    : 'There is no out-of-band confirmation before value moves.',
    fix: 'Hold first-time payees, require dual approval above a set amount, and confirm by callback to a number that was on file before the call.',
    fit: { k: A.funds ? 'strong' : 'partial', t: 'The signal gives the agent a reason to pause before value moves.' } });

  if (A.reset || A.device) add({ score: 8, sev: V.stepup ? 'Medium' : 'High',
    title: 'Credentials and devices can be reset by phone',
    how: 'The caller says they are locked out and asks for a new PIN, an MFA reset or a new device. A cloned voice of the real customer or employee makes it sound routine.',
    why: V.stepup ? 'You have a step-up check, but it only helps if the agent knows when to use it.' : 'Nothing forces extra proof before a reset; the agent decides alone.',
    fix: 'Approve resets through a registered app or a manager, never on a voice alone.',
    fit: { k: 'strong', t: 'The signal gives the agent a reason to step up before the reset goes through.' } });

  if (A.sim) add({ score: 8, sev: 'High',
    title: 'A SIM can be replaced or a number ported out on a call',
    how: 'A cloned voice of the account holder asks for a new SIM or a port-out. Whoever holds the SIM then receives every OTP.',
    why: 'SMS OTP cannot be the safety net here, because the SIM is the OTP.',
    fix: 'Step-up verification, a notification on a second channel and a cooling-off period before the swap completes.',
    fit: { k: 'strong', t: 'The agent can be warned before the swap is processed.' } });

  if (V.kba && !V.otp && !V.callback && !V.stepup) add({ score: 8, sev: 'High',
    title: 'Caller checks rely on facts a fraudster can buy',
    how: 'Date of birth, address and last transactions show up in breached data. A cloned voice adds the human trust a script cannot.',
    why: 'Your checks are knowledge-based only, so the voice is doing the persuading.',
    fix: 'Add an out-of-band check (OTP to a number on file, in-app approval or callback) for anything beyond information.',
    fit: { k: 'strong', t: 'It gives you a check knowledge questions cannot: whether the voice itself looks synthetic.' } });

  if (V.judgement || (!V.kba && !V.otp && !V.callback && !V.stepup && !V.voiceprint)) add({ score: 7, sev: 'High',
    title: 'Agents are the last line of defence, by ear',
    how: 'Staff are trained to be helpful, and a familiar voice lowers their guard.',
    why: 'In McAfee’s 2023 survey, 69% of Indian adults were not confident they could tell a cloned voice from the real one. There is no guarantee that trained agents do better.',
    fix: 'Write scripts that never rely on recognising a voice, and make “I’ll call you back” the default for risky requests.',
    fit: { k: 'strong', t: 'It gives agents a machine signal they cannot get by listening.' } });

  if (risky && !V.stepup) add({ score: 7, sev: 'High',
    title: 'No extra check for high-risk requests',
    how: 'Every request is treated the same, so the riskiest ones get the same light touch as a balance enquiry.',
    why: 'You do not apply a step-up or manual review when the request is high-risk.',
    fix: 'Define which requests are high-risk and require a step-up for each, whatever the caller sounds like.',
    fit: { k: 'strong', t: 'The signal can be the trigger that sends a call into step-up.' } });

  if (V.voiceprint) add({ score: 6, sev: 'Medium',
    title: 'Voice biometrics can give false comfort',
    how: 'A good clone is built to match the target’s voice, so a voiceprint can pass it.',
    why: 'Neural Defend’s guidance notes that NIST SP 800-63B-4 (2025) says voice biometric comparison shall not be used for authentication.',
    fix: 'Treat the voiceprint as one weak signal, not a gate, and pair it with an out-of-band check.',
    fit: { k: 'support', t: 'It checks whether the voice is synthetic, which a voiceprint match does not tell you.' } });

  if (risky && !V.callback) add({ score: 5, sev: 'Medium',
    title: 'No out-of-band confirmation',
    how: 'The whole decision happens inside one phone call, so a fraudster controls both the voice and the channel.',
    why: 'You do not call back on a number that was on file before the call.',
    fix: 'Call back on the number on file, or ask for approval in the app, before acting on a risky request.',
    fit: { k: 'support', t: 'It does not replace a callback. It tells you which calls need one.' } });

  if (p.calls >= 5000) add({ score: 4, sev: 'Medium',
    title: 'Bots can probe your IVR at scale',
    how: 'Automated callers test breached account numbers against the IVR to find live accounts. A targeted call to a live agent, often in a cloned voice, follows.',
    why: 'At ' + int(p.calls) + ' calls a day, short repeated calls rarely trip rules built for live-agent conversations.',
    fix: 'Rate-limit IVR lookups and alert on many short calls against different accounts from related numbers.',
    fit: { k: 'partial', t: 'It can score the audio at the IVR prompts. Patterns across accounts still need your fraud rules.' } });

  return out.sort((a, b) => (SEV[b.sev] - SEV[a.sev]) || (b.score - a.score)).slice(0, 7);
}

/* ---------- read form ---------- */
function readProfile() {
  const actions = {}, verify = {};
  $$('input[name="actions"]').forEach(i => { actions[i.value] = i.checked; });
  $$('input[name="verify"]').forEach(i => { verify[i.value] = i.checked; });
  const sc = $('input[name="scenario"]:checked');
  return {
    industry: $('#industry').value,
    calls: Math.max(0, num($('#calls').value, 0)),
    value: Math.max(0, num($('#risk').value, 385000)),
    handling: Math.max(0, num($('#handling').value, 10000)),
    known: Math.max(0, num($('#known').value, 0)),
    scenario: sc ? sc.value : 'likely',
    catchRate: clamp(num($('#catch').value, 60) / 100, 0.3, 0.95),
    fpRate: clamp(num($('#fp').value, 0.1) / 100, 0, 0.05),
    fpCost: Math.max(0, num($('#fpcost').value, 25)),
    price: Math.max(0, num($('#price').value, 0)),
    actions, verify
  };
}
const anyAction = (p) => Object.values(p.actions).some(Boolean);

/* ---------- render the result ---------- */
function renderValue(p, m) {
  const r = ['cautious', 'likely', 'aggressive'].map(k => model(Object.assign({}, p, { scenario: k })).lossToday);
  const range = p.known > 0 ? 'Based on your own incident count.' : 'Range ' + inr(r[0]) + ' to ' + inr(r[2]) + '.';
  $('#valuePanel').innerHTML =
    '<div class="ins-grid">' +
      '<div class="ins-cell"><div class="label">Loss today</div><div class="fig bad">' + inr(m.lossToday) + '</div><div class="sub">' + range + '</div></div>' +
      '<div class="ins-cell"><div class="label">With NeuroCall</div><div class="fig mix">' + inr(m.withNeuro) + '</div><div class="sub">Includes the cost of false alarms.</div></div>' +
      '<div class="ins-cell"><div class="label">Net saving</div><div class="fig ' + (m.net > 0 ? 'good' : 'bad') + '">' + inr(m.net) + '</div><div class="sub">' + pct(p.catchRate) + ' of successful attempts stopped.</div></div>' +
    '</div>';
}

function renderPoints(p, m, loops) {
  const level = scoreLabel(m.score);
  const high = loops.filter(l => l.sev === 'High').length;
  const pts = [];

  pts.push(['lv-' + level.toLowerCase(),
    '<b>Risk level: ' + level + ' (' + m.score + ' / 100).</b> Based on what callers can do by phone and how you verify them.']);

  pts.push(['', loops.length
    ? '<b>' + loops.length + ' loophole' + (loops.length === 1 ? '' : 's') + ' found' + (high ? ', ' + high + ' high severity' : '') + '.</b> Each one is listed below with the fix to make first.'
    : '<b>No loopholes found.</b> Nothing risky is available by phone, so a cloned voice has little to work with.']);

  pts.push(['', '<b>One successful fake call costs about ' + inr(m.costPer) + '.</b> That is ' + inr(p.value) + ' at risk plus ' + inr(p.handling) + ' for investigation and clean-up.']);

  pts.push(['', p.known > 0
    ? '<b>' + dec(m.successful) + ' successful cloned-voice calls a year</b> (your own count). At ' + pct(m.success) + ' success per attempt, that implies about ' + dec(m.attempts) + ' attempts.'
    : '<b>About ' + dec(m.attempts) + ' cloned-voice attempts a year</b> are likely, and <b>' + dec(m.successful) + ' get through</b> your current checks (' + pct(m.success) + ' success rate).']);

  pts.push(['', m.net > 0
    ? '<b>NeuroCall could stop about ' + dec(m.prevented) + ' of those</b> (' + pct(p.catchRate) + ' catch rate), saving <b>' + inr(m.net) + ' a year</b> after the cost of false alarms.'
    : '<b>NeuroCall could stop about ' + dec(m.prevented) + ' of those</b> (' + pct(p.catchRate) + ' catch rate), worth ' + inr(m.gross) + ', but false alarms would cost ' + inr(m.friction) + ' a year.']);

  let last;
  if (m.net <= 0) {
    last = '<b>At this volume NeuroCall would not pay for itself yet.</b> Fix the process loopholes first. NeuroCall pays off at higher call volumes or higher values at risk.';
  } else if (p.price > 0) {
    const after = m.net - p.price, months = p.price / (m.net / 12);
    last = '<b>At ' + inr(p.price) + ' a year, the net benefit is ' + inr(after) + ' a year</b>' +
      (after > 0 ? ' and it pays back in about ' + trim0(months.toFixed(1)) + ' months.' : '. On these assumptions it would not pay back.');
  } else {
    last = '<b>NeuroCall pays for itself if it costs less than ' + inr(m.net) + ' a year</b> for this profile. Add a price under the assumptions to see payback.';
  }
  pts.push(['', last]);

  $('#points').innerHTML = pts.map(x => '<li' + (x[0] ? ' class="' + x[0] + '"' : '') + '>' + x[1] + '</li>').join('');
}

function loopRow(l, i) {
  const sev = l.sev === 'High' ? 'high' : l.sev === 'Medium' ? 'med' : 'low';
  return '<li class="loop"><div class="loop-row"><span class="n">' + String(i + 1).padStart(2, '0') + '</span><div class="loop-body">' +
    '<div class="loop-title"><b>' + l.title + '</b><span class="pill ' + sev + '">' + l.sev + '</span></div>' +
    '<p class="fix"><i>Fix first:</i> ' + l.fix + '</p>' +
    '<details class="more"><summary><span>Why this works on you</span><span class="fit ' + l.fit.k + '">NeuroCall: ' + FIT[l.fit.k] + '</span></summary>' +
      '<ul><li><b>How the attack works:</b> ' + l.how + '</li>' +
      '<li><b>Why it works on you:</b> ' + l.why + '</li>' +
      '<li><b>Where NeuroCall helps:</b> ' + l.fit.t + '</li></ul>' +
    '</details></div></div></li>';
}

function renderMath(p, m) {
  const sc = SCENARIOS[p.scenario];
  const rows = [
    'Calls a year = ' + int(p.calls) + ' a day × 365 = <b>' + int(m.callsYear) + '</b>',
    'Phone exposure = 0.2 + 0.2 × (risk weight of what callers can do, ' + trim0(m.w.toFixed(1)) + '), capped at 1 = <b>' + trim0(m.exposure.toFixed(2)) + '</b>',
    'Cloned-voice attempts a year = calls × attempt rate (' + sc.per100k + ' per 100,000 calls, ' + sc.label.toLowerCase() + ') × exposure = <b>' + dec(m.attempts) + '</b>' + (p.known > 0 ? ' (replaced by your own incident count)' : ''),
    'Chance an attempt gets through = 60% minus your controls (OTP 12 points, callback 18, step-up 15, voiceprint 3), never below 10% = <b>' + pct(m.success) + '</b>',
    'Successful attacks a year = attempts × chance = <b>' + dec(m.successful) + '</b>',
    'Cost of one = money at risk + handling = ' + inr(p.value) + ' + ' + inr(p.handling) + ' = <b>' + inr(m.costPer) + '</b>',
    'Loss today = successful attacks × cost of one = <b>' + inr(m.lossToday) + '</b>',
    'Stopped with NeuroCall = successful attacks × catch rate (' + pct(p.catchRate) + ') = <b>' + dec(m.prevented) + '</b> attacks = <b>' + inr(m.gross) + '</b>',
    'False-alarm cost = calls × ' + trim0((p.fpRate * 100).toFixed(2)) + '% × ' + inr(p.fpCost) + ' = <b>' + inr(m.friction) + '</b>',
    'Net saving = stopped − false-alarm cost = <b>' + inr(m.net) + '</b>'
  ];
  $('#math').innerHTML = rows.map(r => '<li>' + r + '</li>').join('');
}

function renderAll() {
  const p = readProfile();
  const m = model(p);
  const loops = findLoopholes(p);

  $('#catch-out').textContent = Math.round(p.catchRate * 100) + '%';
  $('#res-for').textContent = 'For: ' + INDUSTRIES[p.industry].label + ', about ' + int(p.calls) + ' calls a day.';
  renderValue(p, m);
  renderPoints(p, m, loops);

  /* The loophole list only depends on the answers, so skip it while the user moves a slider or toggles a
     scenario. That keeps any "Why this works on you" they have opened from snapping shut. */
  const key = JSON.stringify([p.actions, p.verify, p.calls]);
  if (key !== state.loopsKey) {
    state.loopsKey = key;
    $('#loops').innerHTML = loops.length ? loops.map(loopRow).join('')
      : '<li class="loop"><p class="fix">Nothing risky is available by phone, so a cloned voice has little to work with. Select what callers can do to see where it can get in.</p></li>';
  }
  renderMath(p, m);
}

/* ---------- views: form -> loading -> result ---------- */
const VIEWS = { form: '#view-form', loading: '#view-loading', result: '#results' };

function jump(el) {
  try { if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' }); else window.scrollTo({ top: 0, behavior: 'instant' }); }
  catch (e) { if (el) el.scrollIntoView(); else window.scrollTo(0, 0); }
}
function showView(name) { Object.keys(VIEWS).forEach(k => { $(VIEWS[k]).hidden = (k !== name); }); }
function cancelLoading() { state.timers.forEach(clearTimeout); state.timers = []; }
function showForm(id) { cancelLoading(); showView('form'); jump(document.getElementById(id || 'check')); }

function showResult() {
  cancelLoading();
  renderAll();
  showView('result');
  jump(null);
  $('#res-h').focus({ preventScroll: true });
}

/* A short "analysing" screen. The maths is instant; this is only presentation, and it is skipped
   almost entirely for people who ask their system for reduced motion. */
function startLoading() {
  cancelLoading();
  showView('loading');
  jump(null);
  const steps = $$('#view-loading .load-steps li');
  const bar = $('#view-loading .load-bar i');
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const per = reduce ? 90 : 480;
  steps.forEach(li => { li.className = ''; });
  bar.style.transition = 'none';
  bar.style.width = '0';
  void bar.offsetWidth;
  bar.style.transition = 'width ' + (per * steps.length) + 'ms linear';
  bar.style.width = '100%';
  steps.forEach((li, i) => {
    state.timers.push(setTimeout(() => { if (i > 0) steps[i - 1].className = 'done'; li.className = 'active'; }, i * per));
  });
  state.timers.push(setTimeout(() => { steps[steps.length - 1].className = 'done'; }, steps.length * per - 120));
  state.timers.push(setTimeout(showResult, steps.length * per + 220));
}

function analyse() {
  const p = readProfile();
  if (!anyAction(p)) {
    $('#actions-err').hidden = false;
    $('#actions').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  $('#actions-err').hidden = true;
  state.analysed = true;
  state.loopsKey = null;
  try { if (!(history.state && history.state.v === 'result')) history.pushState({ v: 'result' }, '', '#result'); } catch (e) { /* history is optional */ }
  startLoading();
}

/* Back / Forward and the nav links switch views without reloading. */
function route() {
  const onResult = history.state && history.state.v === 'result';
  if (onResult && state.analysed) { showResult(); return; }
  const id = location.hash.slice(1);
  showForm(id && id !== 'result' ? id : 'check');
}
function editAnswers() {
  if (history.state && history.state.v === 'result') history.back(); else showForm('check');
}

/* ---------- form helpers ---------- */
function buildOptions(el, items, name) {
  el.innerHTML = items.map(it =>
    '<label class="opt"><input type="checkbox" name="' + name + '" value="' + it.id + '"><span><b>' + it.label + '</b>' +
    (it.hint ? '<small>' + it.hint + '</small>' : '') + '</span></label>').join('');
}
function applyPreset(key) {
  const pr = INDUSTRIES[key] || INDUSTRIES.other;
  $$('input[name="actions"]').forEach(i => { i.checked = pr.actions.includes(i.value); });
  $$('input[name="verify"]').forEach(i => { i.checked = pr.verify.includes(i.value); });
}
function refresh() {
  if (state.analysed && !$('#results').hidden) renderAll();
}

function quickFill() {
  const d = $('#desc').value.trim();
  const note = $('#qf-note');
  if (!d) { note.textContent = 'Type a sentence about your business first.'; return; }
  const hit = KEYWORDS.find(k => k[1].test(d));
  const vol = d.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|thousand)?\s*calls?\s*(?:a|per|each)?\s*day/i);
  if (vol) {
    let n = num(vol[1]);
    if (/k|thousand/i.test(vol[2] || '')) n *= 1000;
    $('#calls').value = Math.round(n);
  }
  if (!hit) { note.textContent = 'No industry matched. Pick yours from the list.'; return; }
  $('#industry').value = hit[0];
  applyPreset(hit[0]);
  note.textContent = 'Picked “' + INDUSTRIES[hit[0]].label + '”' + (vol ? ' and ' + int($('#calls').value) + ' calls a day' : '') + '.';
}

function loadExample() {
  $('#desc').value = 'Mid-size private bank. Customers call our care line to change their mobile number, reset PINs, raise limits and ask for transfers.';
  $('#industry').value = 'bank';
  applyPreset('bank');
  $('#calls').value = 20000;
  $('#risk').value = 385000;
  $('#qf-note').textContent = '';
  analyse();
}

function init() {
  buildOptions($('#actions'), ACTIONS, 'actions');
  buildOptions($('#verify'), VERIFY, 'verify');
  $('#industry').innerHTML = Object.keys(INDUSTRIES).map(k => '<option value="' + k + '">' + INDUSTRIES[k].label + '</option>').join('');
  applyPreset('bank');

  $('#industry').addEventListener('change', () => applyPreset($('#industry').value));
  $('#quickfill').addEventListener('click', quickFill);
  $('#example').addEventListener('click', loadExample);
  $('#form').addEventListener('submit', (e) => { e.preventDefault(); analyse(); });
  $('#form').addEventListener('input', () => { if (!$('#actions-err').hidden && anyAction(readProfile())) $('#actions-err').hidden = true; });
  $('#results').addEventListener('input', refresh);
  $('#results').addEventListener('change', refresh);
  $('#edit').addEventListener('click', editAnswers);
  $('#print').addEventListener('click', () => window.print());

  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);
  /* A reload on #result has nothing to show (the answers live in memory), so drop the hash. */
  if (location.hash === '#result') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }

  /* Report: stamp the date and open every "details" while printing (also covers Cmd/Ctrl+P). */
  let opened = [];
  window.addEventListener('beforeprint', () => {
    const when = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    $('#print-meta').textContent = 'Voice Fraud Loss Calculator · illustrative estimate generated on ' + when +
      ' · student concept for The Next Bet × Neural Defend, not an official Neural Defend product';
    opened = $$('#results details').map(d => [d, d.open]);
    opened.forEach(x => { x[0].open = true; });
  });
  window.addEventListener('afterprint', () => { opened.forEach(x => { x[0].open = x[1]; }); opened = []; });
}
init();
})();
