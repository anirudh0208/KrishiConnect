/**
 * One delegated pointer listener that drives the soft specular highlight on
 * [data-lg-interactive] controls. Only active in 'full' mode, rAF-throttled,
 * and detached by calling the returned cleanup function.
 */
export function initPointerGlow(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return () => {};

  let frame = 0;
  let pending = null;

  const flush = () => {
    frame = 0;
    if (!pending) return;
    const { target, x, y } = pending;
    pending = null;
    if (!target.isConnected) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty('--mx', `${x - rect.left}px`);
    target.style.setProperty('--my', `${y - rect.top}px`);
  };

  const onPointerMove = (event) => {
    if (doc.documentElement.dataset.glass !== 'full') return;
    const target =
      event.target instanceof Element ? event.target.closest('[data-lg-interactive]') : null;
    if (!target) return;
    pending = { target, x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(flush);
  };

  doc.addEventListener('pointermove', onPointerMove, { passive: true });

  return () => {
    doc.removeEventListener('pointermove', onPointerMove);
    if (frame) cancelAnimationFrame(frame);
  };
}