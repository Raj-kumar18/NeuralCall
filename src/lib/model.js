/* The loss model and the loophole rules, ported unchanged from the static calculator
   (public/lite/app.js). Rule-based and transparent: no AI, nothing leaves the browser. */
import { clamp, num } from './format.js';

export const ACTIONS = [
  { id: 'mobile', label: 'Change mobile number, email or address', hint: 'Often the first step of an account takeover', w: 1.0 },
  { id: 'reset', label: 'Reset a PIN, password or MFA; unblock a card', hint: 'Help-desk and card-services resets', w: 1.0 },
  { id: 'limit', label: 'Raise transaction or credit limits', hint: '', w: 0.7 },
  { id: 'payee', label: 'Add or change payout or bank details', hint: 'Payees, refund accounts, maturity or claim payouts', w: 1.0 },
  { id: 'funds', label: 'Release money', hint: 'Transfers, loan top-ups, refunds, claim or surrender payouts', w: 1.0 },
  { id: 'device', label: 'Enrol a new device or re-bind the account', hint: '', w: 0.9 },
  { id: 'sim', label: 'Replace a SIM or port out a number', hint: 'Telecom', w: 1.0 },
  { id: 'info', label: 'Share balances or account details', hint: 'Lower risk, but it feeds later attacks', w: 0.2 },
];

export const VERIFY = [
  { id: 'kba', label: 'Date of birth or personal details', hint: 'Knowledge-based questions' },
  { id: 'otp', label: 'OTP to the registered mobile', hint: '' },
  { id: 'voiceprint', label: 'Voice biometrics (voiceprint)', hint: '' },
  { id: 'callback', label: 'Callback to the number on file', hint: '' },
  { id: 'stepup', label: 'Extra check or manual review for high-risk requests', hint: '' },
  { id: 'judgement', label: 'The agent’s judgement of the caller', hint: '“Sounds like them”' },
];

export const INDUSTRIES = {
  bank: { label: 'Bank or small-finance bank', actions: ['mobile', 'reset', 'limit', 'payee', 'funds', 'info'], verify: ['kba', 'otp'] },
  nbfc: { label: 'NBFC or digital lender', actions: ['mobile', 'payee', 'funds', 'limit', 'info'], verify: ['kba', 'otp'] },
  fintech: { label: 'Fintech, wallet or payments app', actions: ['mobile', 'device', 'reset', 'limit', 'funds', 'info'], verify: ['kba', 'otp'] },
  insurance: { label: 'Insurance company', actions: ['mobile', 'payee', 'funds', 'info'], verify: ['kba', 'judgement'] },
  telecom: { label: 'Telecom operator', actions: ['sim', 'mobile', 'device', 'info'], verify: ['kba', 'otp'] },
  helpdesk: { label: 'Enterprise IT help desk or BPO', actions: ['reset', 'device'], verify: ['kba', 'judgement'] },
  ecom: { label: 'E-commerce or marketplace', actions: ['mobile', 'payee', 'funds', 'info'], verify: ['kba', 'judgement'] },
  other: { label: 'Something else with a phone line', actions: ['mobile', 'reset', 'info'], verify: ['kba'] },
};

export const SCENARIOS = {
  cautious: { label: 'Cautious', per100k: 0.2 },
  likely: { label: 'Likely', per100k: 0.5 },
  aggressive: { label: 'Aggressive', per100k: 1.5 },
};

const KEYWORDS = [
  ['telecom', /telecom|\bsim\b|port.?out|broadband|\bisp\b|mobile operator/i],
  ['insurance', /insur|policy|premium|surrender|maturity/i],
  ['helpdesk', /help ?desk|it support|service desk|\bbpo\b|outsourc/i],
  ['nbfc', /nbfc|micro ?finance|gold loan|housing finance/i],
  ['bank', /\bbank\b|banking|small finance|co-?operative/i],
  ['fintech', /fintech|wallet|\bupi\b|payments? app|neo ?bank/i],
  ['nbfc', /lender|lending|\bloans?\b/i],
  ['ecom', /e-?commerce|marketplace|retail|shop|refund|delivery/i],
];

export const SEV = { High: 3, Medium: 2, Low: 1 };
export const FIT = { strong: 'Strong fit', partial: 'Partial fit', support: 'Complements your controls', none: 'Not covered' };

const toMap = (ids, all) => Object.fromEntries(all.map((a) => [a.id, ids.includes(a.id)]));
export const presetActions = (key) => toMap((INDUSTRIES[key] || INDUSTRIES.other).actions, ACTIONS);
export const presetVerify = (key) => toMap((INDUSTRIES[key] || INDUSTRIES.other).verify, VERIFY);

export const defaultForm = () => ({
  desc: '',
  industry: 'bank',
  calls: '20000',
  value: '385000',
  handling: '10000',
  known: '',
  scenario: 'likely',
  catchPct: 60,
  fpPct: '0.1',
  fpCost: '25',
  price: '',
  actions: presetActions('bank'),
  verify: presetVerify('bank'),
});

/* Turn the text-field form state into numbers (same defaults and limits as the static version). */
export function readProfile(f) {
  return {
    industry: f.industry,
    calls: Math.max(0, num(f.calls, 0)),
    value: Math.max(0, num(f.value, 385000)),
    handling: Math.max(0, num(f.handling, 10000)),
    known: Math.max(0, num(f.known, 0)),
    scenario: f.scenario,
    catchRate: clamp(num(f.catchPct, 60) / 100, 0.3, 0.95),
    fpRate: clamp(num(f.fpPct, 0.1) / 100, 0, 0.05),
    fpCost: Math.max(0, num(f.fpCost, 25)),
    price: Math.max(0, num(f.price, 0)),
    actions: f.actions,
    verify: f.verify,
  };
}

export const anyAction = (f) => Object.values(f.actions).some(Boolean);

export function model(p) {
  const w = ACTIONS.reduce((s, a) => s + (p.actions[a.id] ? a.w : 0), 0);
  const exposure = clamp(0.2 + 0.2 * w, 0.2, 1);
  let success = 0.6;
  if (p.verify.otp) success -= 0.12;
  if (p.verify.callback) success -= 0.18;
  if (p.verify.stepup) success -= 0.15;
  if (p.verify.voiceprint) success -= 0.03;
  success = clamp(success, 0.1, 0.8);
  const callsYear = p.calls * 365;
  const rate = SCENARIOS[p.scenario].per100k / 100000;
  const costPer = p.value + p.handling;
  let attempts;
  let successful;
  if (p.known > 0) {
    successful = p.known;
    attempts = successful / success;
  } else {
    attempts = callsYear * rate * exposure;
    successful = attempts * success;
  }
  const lossToday = successful * costPer;
  const prevented = successful * p.catchRate;
  const gross = prevented * costPer;
  const friction = callsYear * p.fpRate * p.fpCost;
  const net = gross - friction;
  const withNeuro = lossToday - net;
  const score = Math.round(100 * ((0.5 * (success - 0.1)) / 0.7 + (0.5 * (exposure - 0.2)) / 0.8));
  return { w, exposure, success, callsYear, costPer, attempts, successful, lossToday, prevented, gross, friction, net, withNeuro, score };
}

export const scoreLabel = (s) => (s < 30 ? 'Low' : s < 55 ? 'Moderate' : s < 80 ? 'High' : 'Critical');

export function findLoopholes(p) {
  const A = p.actions;
  const V = p.verify;
  const out = [];
  const risky = ['mobile', 'reset', 'limit', 'payee', 'funds', 'device', 'sim'].some((k) => A[k]);
  const oob = V.callback || V.stepup;
  const add = (o) => out.push(o);
  const callsTxt = Math.round(p.calls).toLocaleString('en-IN');

  if (A.mobile || A.payee) add({
    score: 9, sev: oob ? 'Medium' : 'High',
    title: 'Contact or payout details can be changed on a call',
    how: 'A cloned voice plus a few breached details gets the registered mobile, email or payout account changed. After that, every OTP and alert goes to the fraudster.',
    why: oob ? 'You have a callback or step-up check, but nothing tells the agent the voice itself may be synthetic, so a convincing caller can still talk past it.'
      : 'Nothing stands between a convincing caller and the change except questions a fraudster can answer.',
    fix: 'No detail change on voice alone. Confirm in the app or by callback to the number already on file, and add a cooling-off period before the first payout to a new account.',
    fit: { k: 'strong', t: 'The agent sees a cloned-voice signal before the change is made, and your policy can force a step-up.' },
  });

  if (A.funds || A.limit) add({
    score: 9, sev: V.callback ? 'Medium' : 'High',
    title: 'Money and limits can move on a voice request',
    how: 'After a takeover, the fraudster asks for a transfer, a loan top-up, a refund or a higher limit, in a voice that sounds like the account owner.',
    why: V.callback ? 'A callback helps, but only if it goes to a number that was on file before the call, and that number may already have been changed.'
      : 'There is no out-of-band confirmation before value moves.',
    fix: 'Hold first-time payees, require dual approval above a set amount, and confirm by callback to a number that was on file before the call.',
    fit: { k: A.funds ? 'strong' : 'partial', t: 'The signal gives the agent a reason to pause before value moves.' },
  });

  if (A.reset || A.device) add({
    score: 8, sev: V.stepup ? 'Medium' : 'High',
    title: 'Credentials and devices can be reset by phone',
    how: 'The caller says they are locked out and asks for a new PIN, an MFA reset or a new device. A cloned voice of the real customer or employee makes it sound routine.',
    why: V.stepup ? 'You have a step-up check, but it only helps if the agent knows when to use it.' : 'Nothing forces extra proof before a reset; the agent decides alone.',
    fix: 'Approve resets through a registered app or a manager, never on a voice alone.',
    fit: { k: 'strong', t: 'The signal gives the agent a reason to step up before the reset goes through.' },
  });

  if (A.sim) add({
    score: 8, sev: 'High',
    title: 'A SIM can be replaced or a number ported out on a call',
    how: 'A cloned voice of the account holder asks for a new SIM or a port-out. Whoever holds the SIM then receives every OTP.',
    why: 'SMS OTP cannot be the safety net here, because the SIM is the OTP.',
    fix: 'Step-up verification, a notification on a second channel and a cooling-off period before the swap completes.',
    fit: { k: 'strong', t: 'The agent can be warned before the swap is processed.' },
  });

  if (V.kba && !V.otp && !V.callback && !V.stepup) add({
    score: 8, sev: 'High',
    title: 'Caller checks rely on facts a fraudster can buy',
    how: 'Date of birth, address and last transactions show up in breached data. A cloned voice adds the human trust a script cannot.',
    why: 'Your checks are knowledge-based only, so the voice is doing the persuading.',
    fix: 'Add an out-of-band check (OTP to a number on file, in-app approval or callback) for anything beyond information.',
    fit: { k: 'strong', t: 'It gives you a check knowledge questions cannot: whether the voice itself looks synthetic.' },
  });

  if (V.judgement || (!V.kba && !V.otp && !V.callback && !V.stepup && !V.voiceprint)) add({
    score: 7, sev: 'High',
    title: 'Agents are the last line of defence, by ear',
    how: 'Staff are trained to be helpful, and a familiar voice lowers their guard.',
    why: 'In McAfee’s 2023 survey, 69% of Indian adults were not confident they could tell a cloned voice from the real one. There is no guarantee that trained agents do better.',
    fix: 'Write scripts that never rely on recognising a voice, and make “I’ll call you back” the default for risky requests.',
    fit: { k: 'strong', t: 'It gives agents a machine signal they cannot get by listening.' },
  });

  if (risky && !V.stepup) add({
    score: 7, sev: 'High',
    title: 'No extra check for high-risk requests',
    how: 'Every request is treated the same, so the riskiest ones get the same light touch as a balance enquiry.',
    why: 'You do not apply a step-up or manual review when the request is high-risk.',
    fix: 'Define which requests are high-risk and require a step-up for each, whatever the caller sounds like.',
    fit: { k: 'strong', t: 'The signal can be the trigger that sends a call into step-up.' },
  });

  if (V.voiceprint) add({
    score: 6, sev: 'Medium',
    title: 'Voice biometrics can give false comfort',
    how: 'A good clone is built to match the target’s voice, so a voiceprint can pass it.',
    why: 'Neural Defend’s guidance notes that NIST SP 800-63B-4 (2025) says voice biometric comparison shall not be used for authentication.',
    fix: 'Treat the voiceprint as one weak signal, not a gate, and pair it with an out-of-band check.',
    fit: { k: 'support', t: 'It checks whether the voice is synthetic, which a voiceprint match does not tell you.' },
  });

  if (risky && !V.callback) add({
    score: 5, sev: 'Medium',
    title: 'No out-of-band confirmation',
    how: 'The whole decision happens inside one phone call, so a fraudster controls both the voice and the channel.',
    why: 'You do not call back on a number that was on file before the call.',
    fix: 'Call back on the number on file, or ask for approval in the app, before acting on a risky request.',
    fit: { k: 'support', t: 'It does not replace a callback. It tells you which calls need one.' },
  });

  if (p.calls >= 5000) add({
    score: 4, sev: 'Medium',
    title: 'Bots can probe your IVR at scale',
    how: 'Automated callers test breached account numbers against the IVR to find live accounts. A targeted call to a live agent, often in a cloned voice, follows.',
    why: `At ${callsTxt} calls a day, short repeated calls rarely trip rules built for live-agent conversations.`,
    fix: 'Rate-limit IVR lookups and alert on many short calls against different accounts from related numbers.',
    fit: { k: 'partial', t: 'It can score the audio at the IVR prompts. Patterns across accounts still need your fraud rules.' },
  });

  return out.sort((a, b) => (SEV[b.sev] - SEV[a.sev]) || (b.score - a.score)).slice(0, 7);
}

/* "Describe it in a sentence" -> industry and calls a day. */
export function quickFill(text) {
  const d = (text || '').trim();
  if (!d) return { note: 'Type a sentence about your business first.' };
  const hit = KEYWORDS.find((k) => k[1].test(d));
  const vol = d.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|thousand)?\s*calls?\s*(?:a|per|each)?\s*day/i);
  let calls = null;
  if (vol) {
    let n = num(vol[1]);
    if (/k|thousand/i.test(vol[2] || '')) n *= 1000;
    calls = String(Math.round(n));
  }
  if (!hit) return { calls, note: 'No industry matched. Pick yours from the list.' };
  const label = INDUSTRIES[hit[0]].label;
  return {
    industry: hit[0],
    calls,
    note: `Picked “${label}”${calls ? ' and ' + Number(calls).toLocaleString('en-IN') + ' calls a day' : ''}.`,
  };
}

export const EXAMPLE_TEXT = 'Mid-size private bank. Customers call our care line to change their mobile number, reset PINs, raise limits and ask for transfers.';
