/**
 * Buttons that lean towards the pointer and wobble back. Mouse only, off for reduced motion.
 * Returns a function that switches it off.
 */
export function magnets(root, pick = '.sw-pill') {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const held = new Map();
  const p = { x: 0, y: 0 };
  let [id, last, el] = [0, 0, null];
  const step = (now) => {
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    if (el && !held.has(el)) held.set(el, { x: 0, y: 0, vx: 0, vy: 0 });
    for (const [e, s] of held) {
      let [tx, ty] = [0, 0];
      if (e === el) { const b = e.getBoundingClientRect(); tx = Math.max(-10, Math.min(10, (p.x - b.left + s.x - b.width / 2) * 0.28)); ty = Math.max(-9, Math.min(9, (p.y - b.top + s.y - b.height / 2) * 0.45)); }
      for (let i = 0; i < 2; i++) { const h = dt / 2; s.vx += ((tx - s.x) * 210 - s.vx * 13) * h; s.vy += ((ty - s.y) * 210 - s.vy * 13) * h; s.x += s.vx * h; s.y += s.vy * h; }
      if (e !== el && Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) < 0.1) { e.style.translate = ''; held.delete(e); } else e.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
    }
    id = held.size ? requestAnimationFrame(step) : 0;
  };
  const move = (e) => { if (e.pointerType === 'touch') return; p.x = e.clientX; p.y = e.clientY; el = e.target.closest?.(pick) ?? null; if ((el || held.size) && !id) { last = performance.now(); id = requestAnimationFrame(step); } };
  const leave = () => { el = null; };
  root.addEventListener('pointermove', move, { passive: true });
  root.addEventListener('pointerleave', leave);
  return () => { cancelAnimationFrame(id); root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave); held.forEach((_, e) => { e.style.translate = ''; }); };
}
