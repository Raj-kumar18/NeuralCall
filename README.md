# One Call: take the call, see the loss

A scroll-driven microsite for **NeuroCall** (Neural Defend's live voice-clone detection), built for
**The Next Bet × Neural Defend, Round 3** at upGrad School of Technology.

> Built for The Next Bet × Neural Defend. Independent work, not an official Neural Defend product. "Neural Defend" and "NeuroCall" belong to Neural Defend.

**Live site:** https://YOUR-SITE.netlify.app (replace with the real link after the first deploy)  
**No-animation fallback:** the same address plus `/lite/` (not linked from the page; shown if the animated site fails)

## The pitch in four lines

- **Sector:** India, retail banks, the customer-care phone line.
- **The moment:** a caller who sounds exactly like the customer passes the security questions and asks for one routine change (a new registered mobile number).
- **Buyer:** Head of Fraud Risk, Retail Banking.
- **Cost of one fake call:** about ₹3.95 lakh = ₹3.85 lakh at risk + ₹10,000 to investigate and clean up.

## What is on the page

1. **Fake-call simulator.** Three scripted calls: two cloned voices, one real customer. You are the agent. Take the call, answer the checks, decide. Run it with NeuroCall off (the fraud works) and on (the call is flagged). Nothing is analysed; it is a story you play, not a detector.
2. **Loss calculator.** Describe your phone lines, get the loopholes, the yearly loss and the saving with NeuroCall. Every number can be edited. It runs in your browser and nothing is sent anywhere.
3. **The cost of one fake call, with the working**, the doubts buyers will have (false alarms, privacy, set-up), and the next step.

## Where the numbers come from

| Number | Source |
| --- | --- |
| ₹3.85 lakh at risk per fraud | RBI Annual Report 2024-25, Table VI.3: ₹520 crore across 13,516 card and internet frauds of ₹1 lakh and above. This is the amount involved before recoveries, not a per-victim loss in a voice attack. |
| ₹10,000 handling | Our assumption: 16 analyst hours at ₹600. Editable. |
| 69% not confident they could tell a cloned voice | McAfee, "The Artificial Imposter" (2023), India. |
| €95 million Fideuram attack | Reuters, 25 Sep 2026 (an attack on executives, not a customer line). |
| 0.4% to 1.5% false positives on genuine clips | Podonos telephony benchmark of Neural Defend's models (simulated phone codecs). No live-call rate is published. |
| 60% catch rate, 0.1% false alarms, ₹25 per extra check | Our editable assumptions, not Neural Defend claims. There is a one-click 1.5% stress test. |

NeuroCall gives a signal, not a verdict. It does not cover executive approvals by phone or WhatsApp, phishing and OTP scams, deepfaked KYC, or fraud with no voice call.

## Stack

React 19, GSAP (ScrollTrigger, SplitText), Lenis smooth scroll, Vite. Fonts: Instrument Serif and Inter, bundled locally. No API keys, no backend, no tracking.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # writes the site to docs/
```

The animated site needs a web server (Netlify, `npm run dev`, `npm run preview`); opening `docs/index.html` straight from disk will not run it. `docs/lite/index.html` works from disk.

## Host it on Netlify

`netlify.toml` already holds the settings: build command `npm run build`, publish folder `docs`, Node 22.

- **Fastest, no build on Netlify:** run `npm run build`, then drag the `docs/` folder onto https://app.netlify.com/drop.
- **Connected to GitHub:** in Netlify choose Add new site, then Import an existing project, then pick this repository. Every push to `main` redeploys.

When the first deploy is done, open the link on a phone with no login, then paste it under "Live site" above.

## Team

- Raj kumar
