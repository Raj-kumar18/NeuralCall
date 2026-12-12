import { useEffect, useRef } from 'react';
import { gsap, reduceMotion } from '../lib/motion.js';

/* Two tiny canvas visuals for the call simulator.
   mode "voice":    bars that move while someone is speaking
   mode "spectrum": the (illustrative) NeuroCall view. Irregular for a natural voice, a regular comb when flagged.
   `live` is a ref holding { speaking: 'caller' | 'agent' | null, level: 0..1, on: boolean }. */
export default function SimCanvas({ mode, live, className }) {
  const cv = useRef(null);

  useEffect(() => {
    const canvas = cv.current;
    const ctx = canvas.getContext('2d');
    const still = reduceMotion();
    let w = 0;
    let h = 0;
    let visible = true;
    const t0 = performance.now();
    const smooth = { amp: 0, level: 0 };

    const bar = (x, y, bw, bh, r) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, r);
      else ctx.rect(x, y, bw, bh);
      ctx.fill();
    };

    const draw = () => {
      if (!w || !visible) return;
      const t = still ? 1.7 : (performance.now() - t0) / 1000;
      const s = live.current || {};
      ctx.clearRect(0, 0, w, h);

      if (mode === 'voice') {
        const N = Math.max(24, Math.floor(w / 9));
        const gap = w / N;
        const target = s.speaking ? 1 : 0;
        smooth.amp += (target - smooth.amp) * 0.12;
        const env = 0.62 + 0.38 * Math.sin(t * 3.4) * Math.sin(t * 1.3 + 1);
        const hue = s.speaking === 'agent' ? [79, 141, 255] : [185, 160, 255];
        for (let i = 0; i < N; i++) {
          const edge = Math.sin((Math.PI * (i + 0.5)) / N);
          const wob = Math.abs(Math.sin(t * 7 + i * 0.55) * Math.sin(t * 2.7 + i * 0.23));
          const a = 0.05 + smooth.amp * env * (0.18 + 0.82 * wob) * edge;
          const bh = Math.max(3, a * h);
          ctx.fillStyle = `rgba(${hue[0]},${hue[1]},${hue[2]},${0.25 + 0.7 * Math.min(1, a * 1.4)})`;
          bar(i * gap + gap * 0.2, (h - bh) / 2, gap * 0.6, bh, gap * 0.3);
        }
      } else {
        const N = Math.max(28, Math.floor(w / 8));
        const gap = w / N;
        const lv = s.on ? s.level || 0 : 0;
        smooth.level += (lv - smooth.level) * 0.06;
        const L = smooth.level;
        const listening = s.on && s.listening;
        const live01 = listening ? 1 : 0.18;
        for (let i = 0; i < N; i++) {
          const irregular = 0.28 + 0.62 * Math.abs(Math.sin(i * 0.9 + t * 1.8) * Math.sin(i * 0.37 - t * 1.1) + 0.2 * Math.sin(i * 2.3 + t * 3));
          const comb = Math.pow(Math.max(0, Math.sin(i * 1.12)), 2) * (0.5 + 0.5 * Math.sin(t * 2 + i * 0.1));
          const v = (irregular * (1 - 0.55 * L) + comb * 0.95 * L) * live01;
          const bh = Math.max(3, Math.min(1, v) * h * 0.92);
          let c;
          if (L >= 0.7) c = [255, 181, 71];
          else if (L >= 0.25) c = [124, 77, 255];
          else c = [62, 230, 168];
          if (!s.on) c = [120, 126, 150];
          ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${s.on ? 0.55 + 0.4 * v : 0.35})`;
          bar(i * gap + gap * 0.18, h - bh, gap * 0.64, bh, 2);
        }
      }
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);
    gsap.ticker.add(draw);
    return () => {
      ro.disconnect();
      io.disconnect();
      gsap.ticker.remove(draw);
    };
  }, [mode, live]);

  return <canvas ref={cv} className={className} aria-hidden="true" />;
}
