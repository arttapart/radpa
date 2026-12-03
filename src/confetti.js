// کاغذرنگی سبک روی بوم
export function confetti({ count = 120, colors } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const css = getComputedStyle(document.documentElement);
  const cols = colors || ['--a', '--b', '--gold', '--lapis', '--a'].map((v) => css.getPropertyValue(v).trim()).filter(Boolean);
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  const parts = Array.from({ length: count }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 14 - 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    w: 7 + Math.random() * 6,
    h: 0,
    c: cols[Math.floor(Math.random() * cols.length)],
    tile: Math.random() < 0.5,
  }));
  const start = performance.now();
  (function frame(t) {
    const el = t - start;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r);
      g.globalAlpha = Math.max(0, 1 - el / 2600);
      g.fillStyle = p.c;
      // کاشی‌های کوچک: نیمی لوزی، نیمی مربع که در هوا می‌چرخند
      const k = Math.abs(Math.cos(p.r * 2));
      if (p.tile) { g.rotate(Math.PI / 4); g.fillRect(-p.w / 2, -p.w / 2 * k, p.w, p.w * k); }
      else g.fillRect(-p.w / 2, -p.w / 2, p.w, p.w * k);
      g.restore();
    }
    if (el < 2600) requestAnimationFrame(frame); else cv.remove();
  })(start);
}
