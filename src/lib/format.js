export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const num = (v, d = 0) => {
  const n = parseFloat(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : d;
};
export const trim0 = (s) => (s.includes('.') ? s.replace(/\.?0+$/, '') : s);

/* Indian-style money: ₹4,12,300 · ₹3.95 lakh · ₹2.08 crore */
export function inr(n) {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1e7) {
    const c = a / 1e7;
    return sign + '₹' + trim0(c.toFixed(c >= 100 ? 0 : c >= 10 ? 1 : 2)) + ' crore';
  }
  if (a >= 1e5) {
    const l = a / 1e5;
    return sign + '₹' + trim0(l.toFixed(l >= 100 ? 0 : l >= 10 ? 1 : 2)) + ' lakh';
  }
  return sign + '₹' + Math.round(a).toLocaleString('en-IN');
}
export const rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const pct = (x, d = 0) => trim0((x * 100).toFixed(d)) + '%';
export const int = (n) => Math.round(n).toLocaleString('en-IN');
export const dec = (n) => (n >= 100 ? int(n) : trim0(n.toFixed(1)));
