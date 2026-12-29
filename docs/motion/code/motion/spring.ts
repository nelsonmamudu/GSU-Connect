/**
 * Spring → CSS `linear()` easing.
 * Lets you use the SAME spring feel in plain CSS transitions (no JS library needed).
 *
 *   const { easing, duration } = springLinear({ stiffness: 520, damping: 34 });
 *   el.style.transition = `transform ${duration}ms ${easing}`;
 *
 * Supported: Chrome 113+, Safari 17.2+, Firefox 112+.
 * Fallback for older browsers: cubic-bezier(.32,.72,0,1).
 */
export interface SpringCfg {
  stiffness: number;
  damping: number;
  mass?: number;
}

export function simulateSpring(cfg: SpringCfg, dtMs = 1000 / 240, capMs = 2500) {
  const { stiffness: k, damping: c, mass: m = 1 } = cfg;
  const dt = dtMs / 1000;
  let x = 0;
  let v = 0;
  const xs: number[] = [0];
  let settledAt = capMs;
  let calm = 0;
  for (let t = dtMs; t <= capMs; t += dtMs) {
    const a = (-k * (x - 1) - c * v) / m;
    v += a * dt;
    x += v * dt;
    xs.push(x);
    if (Math.abs(x - 1) < 0.0015 && Math.abs(v) < 0.01) {
      calm++;
      if (calm > 6) {
        settledAt = t;
        break;
      }
    } else calm = 0;
  }
  return { xs, dtMs, settledAt };
}

export function springLinear(cfg: SpringCfg, points = 36): { easing: string; duration: number; overshoot: number } {
  const { xs, settledAt } = simulateSpring(cfg);
  const out: number[] = [];
  for (let i = 0; i < points; i++) {
    const idx = Math.min(xs.length - 1, Math.round((i / (points - 1)) * (xs.length - 1)));
    out.push(+xs[idx].toFixed(4));
  }
  out[out.length - 1] = 1;
  const peak = Math.max(...xs);
  return {
    easing: `linear(${out.join(", ")})`,
    duration: Math.round(Math.max(120, settledAt)),
    overshoot: +Math.max(0, peak - 1).toFixed(3),
  };
}

/** Sample points for drawing the response curve. */
export function springCurve(cfg: SpringCfg, n = 80) {
  const { xs, settledAt } = simulateSpring(cfg);
  const end = Math.max(settledAt, 200);
  const last = Math.min(xs.length - 1, Math.round((end / 1000) * 240));
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.round((i / (n - 1)) * last);
    pts.push([i / (n - 1), xs[idx]]);
  }
  return { pts, ms: Math.round(end) };
}
