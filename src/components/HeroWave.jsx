import { useEffect, useRef } from 'react';
import { gsap, reduceMotion, getLenis } from '../lib/motion.js';

/* A voice-like waveform drawn on a 2D canvas. It leans towards the pointer and
   swells with scroll speed. Pauses when off screen; one still frame under reduced motion. */
export default function HeroWave() {
  const cv = useRef(null);

  useEffect(() => {
    const canvas = cv.current;
    const ctx = canvas.getContext('2d');
    const still = reduceMotion();
    let w = 0;
    let h = 0;
    let visible = true;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let swell = 0;
    const LINES = 8;
    const t0 = performance.now();

    const draw = () => {
      if (!w || !visible) return;
      const t = still ? 2.4 : (performance.now() - t0) / 1000;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      const lenis = getLenis();
      const vel = lenis ? Math.min(1, Math.abs(lenis.velocity || 0) / 40) : 0;
      swell += (vel - swell) * 0.08;

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      /* on phones the wave sits above the headline and is shorter, so the text stays readable */
      const small = w < 700;
      const mid = small ? h * 0.27 : h * 0.5;
      const hh = small ? Math.min(h, 420) : h;
      const step = small ? 7 : 4;
      for (let l = 0; l < LINES; l++) {
        const k = l / (LINES - 1);
        ctx.beginPath();
        for (let x = 0; x <= w + step; x += step) {
          const nx = x / w;
          const speech = 0.55 + 0.45 * Math.sin(nx * 6.5 + t * 1.25 + l * 0.35) * Math.sin(nx * 2.3 - t * 0.7);
          const env = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, nx)))), 1.35) * speech;
          const wob = Math.sin(nx * (7 + l * 2.1) + t * (0.85 + l * 0.16) + l) * Math.sin(nx * 3.3 - t * 0.55 + l * 1.7);
          const near = Math.exp(-Math.pow((nx - pointer.x) / 0.16, 2));
          const amp = hh * (0.15 - k * 0.07) * (1 + 1.5 * near + 1.2 * swell);
          const y = mid + wob * env * amp + (pointer.y - 0.5) * 44 * (k - 0.5);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(79,141,255,0)');
        g.addColorStop(0.22, `rgba(79,141,255,${0.6 - k * 0.32})`);
        g.addColorStop(0.62, `rgba(124,77,255,${0.78 - k * 0.38})`);
        g.addColorStop(1, 'rgba(194,168,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.7 - k * 0.8;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (still) draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);

    const onMove = (e) => {
      pointer.tx = e.clientX / window.innerWidth;
      pointer.ty = e.clientY / window.innerHeight;
    };
    if (!still) {
      window.addEventListener('pointermove', onMove, { passive: true });
      gsap.ticker.add(draw);
    }
    return () => {
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      gsap.ticker.remove(draw);
    };
  }, []);

  return <canvas ref={cv} className="hero-wave" aria-hidden="true" />;
}
