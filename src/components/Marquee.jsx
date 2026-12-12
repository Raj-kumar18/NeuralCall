/* Sourced facts, scrolling. Every item names its source. */
const ITEMS = [
  ['69%', 'of Indian adults were not confident they could tell a cloned voice from the real one', 'McAfee survey, 2023'],
  ['₹3.85 lakh', 'average amount involved per card or internet fraud of ₹1 lakh and above', 'RBI Annual Report 2024-25'],
  ['€95M', 'taken from Intesa’s private bank; a cloned voice was reportedly used', 'Reuters, Sep 2026'],
  ['#1 of 28', 'Neural Defend’s Arcas on the Podonos audio-deepfake benchmark (English clips)', 'Podonos, Oct 2026'],
];

export default function Marquee() {
  const row = (aria) => (
    <ul className="mq-row" aria-hidden={aria || undefined}>
      {ITEMS.map(([big, text, src]) => (
        <li key={big}>
          <b>{big}</b>
          <span>{text}</span>
          <small>{src}</small>
          <i aria-hidden="true">✦</i>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="mq" aria-label="Facts, each with its source">
      <div className="mq-track">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}
