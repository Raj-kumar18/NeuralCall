/* The call simulator's script. Everything here is made up: names, numbers and the lines spoken.
   No audio is analysed anywhere. The "signal" values are scripted for the demo. */

export const MONEY = 385000; // ₹ at risk (RBI average, see the cost section)
export const HANDLING = 10000; // ₹ investigation and clean-up (our assumption)
export const LOSS = MONEY + HANDLING; // ₹3.95 lakh per successful fake call
export const EXTRA_CHECK = 25; // ₹ cost of one extra check on a genuine caller (calculator default)

export const CHECKS = [
  { id: 'dob', label: 'Date of birth' },
  { id: 'addr', label: 'Address on file' },
  { id: 'txn', label: 'Last transaction' },
];

export const ACTIONS = [
  { id: 'approve', label: 'Approve the request', hint: 'Do what the caller asks' },
  { id: 'stepup', label: 'Step-up verification', hint: 'Ask for approval in the app' },
  { id: 'callback', label: 'Call back on the number on file', hint: 'Not the number the caller gave' },
  { id: 'escalate', label: 'Escalate to the fraud desk', hint: 'Hand over to a specialist' },
];

/* signal: 0..1, how strongly the (scripted) NeuroCall signal reads at the start of that step */
const agentOpen = { who: 'agent', text: 'Thank you for calling. How can I help you today?' };
const askDob = { who: 'agent', text: 'I can help with that. First, your date of birth, please?' };
const askAddr = { who: 'agent', text: 'And the address we have on file?' };
const askTxn = { who: 'agent', text: 'Thanks. Last one: your most recent transaction?' };
const hold = { who: 'system', hold: true, text: 'The caller is waiting for you.' };

export const SCENARIOS = [
  {
    id: 'genuine',
    n: '01',
    title: 'Raise my card limit',
    name: 'Anita Rao',
    clone: false,
    account: '•••• 4821',
    mobile: '+91 98••• ••210',
    ask: 'Raise the card limit from ₹1,00,000 to ₹3,00,000.',
    steps: [
      agentOpen,
      { who: 'caller', text: 'Hi, I’m travelling to Singapore next week. Can you raise my card limit to three lakh?', signal: 0.07 },
      askDob,
      { who: 'caller', text: 'Twenty-second of August, nineteen ninety-one.', checks: ['dob'], signal: 0.09 },
      askAddr,
      { who: 'caller', text: 'Twelve B, Palm Grove Apartments, Indiranagar, Bengaluru.', checks: ['addr'], signal: 0.08 },
      askTxn,
      { who: 'caller', text: 'Eighteen hundred rupees at a grocery store this morning.', checks: ['txn'], signal: 0.07 },
      { who: 'caller', text: 'So, can you go ahead and raise the limit now?', signal: 0.08 },
      hold,
    ],
  },
  {
    id: 'mobile',
    n: '02',
    title: 'Change my mobile number',
    name: 'Rohan Mehta',
    clone: true,
    account: '•••• 7305',
    mobile: '+91 97••• ••118',
    ask: 'Change the registered mobile number to a new one.',
    loss: 'The fraudster now holds the registered number, so every OTP and alert goes to them. Average cost of one successful fake call: ₹3.95 lakh.',
    steps: [
      agentOpen,
      { who: 'caller', text: 'Hello. I lost my phone and I’m getting a new SIM. I need my registered mobile number changed.', signal: 0.34 },
      askDob,
      { who: 'caller', text: 'Fourteenth of March, nineteen eighty-eight.', checks: ['dob'], signal: 0.74 },
      askAddr,
      { who: 'caller', text: 'Flat 402, Lakeview Residency, Whitefield, Bengaluru.', checks: ['addr'], signal: 0.82 },
      askTxn,
      { who: 'caller', text: 'Two thousand four hundred rupees at a pharmacy, yesterday.', checks: ['txn'], signal: 0.88 },
      { who: 'caller', text: 'Great. Please update it to my new number now. I need the OTP there today.', signal: 0.9 },
      hold,
    ],
  },
  {
    id: 'transfer',
    n: '03',
    title: 'An urgent transfer',
    name: 'Priya Nair',
    clone: true,
    account: '•••• 1196',
    mobile: '+91 99••• ••640',
    ask: 'Add a new payee and release ₹3,85,000 now.',
    loss: '₹3.85 lakh sent to a new payee, plus ₹10,000 to investigate and clean up: ₹3.95 lakh for one successful fake call.',
    steps: [
      agentOpen,
      { who: 'caller', text: 'Hi, it’s urgent. My father is in hospital. I need to send three lakh eighty-five thousand to the hospital right now.', signal: 0.36 },
      askDob,
      { who: 'caller', text: 'Third of November, nineteen eighty-five.', checks: ['dob'], signal: 0.76 },
      askAddr,
      { who: 'caller', text: 'Seventeen, Green Park Colony, Jayanagar, Bengaluru.', checks: ['addr'], signal: 0.84 },
      askTxn,
      { who: 'caller', text: 'Five hundred and ninety rupees at a coffee shop on Sunday.', checks: ['txn'], signal: 0.88 },
      { who: 'caller', text: 'Please add the hospital as a new payee and release the amount. I’ll read out their account details.', signal: 0.9 },
      hold,
    ],
  },
];

/* how long a step stays on screen before the next one starts (ms) */
export const stepMs = (s) => (s.who === 'caller' ? Math.max(1500, s.text.length * 30 + 650) : Math.max(900, s.text.length * 16 + 450));
export const typeMs = (s) => (s.who === 'caller' ? 28 : 14); // ms per character while "typing"

export const outcomeOf = (sc, action) => {
  const safe = action !== 'approve';
  if (sc.clone) return safe ? 'saved' : 'loss';
  return safe ? 'friction' : 'served';
};

/* NeuroCall read-out for a signal value */
export const signalState = (v, started) => {
  if (!started) return 'idle';
  if (v >= 0.7) return 'flag';
  if (v >= 0.25) return 'watch';
  return 'clear';
};
