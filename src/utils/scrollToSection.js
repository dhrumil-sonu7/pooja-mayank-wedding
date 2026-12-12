/**
 * Smoothly scrolls to a section by DOM id while clearing the sticky SacredHeader,
 * with a requestAnimationFrame fallback if native smooth scrolling is ignored on mobile WebViews.
 */
export function scrollToSection(sectionId, extraOffset = 14) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const getScrollY = () =>
    window.pageYOffset ?? window.scrollY ?? document.documentElement.scrollTop ?? 0;

  const getTargetTop = () => {
    const target = document.getElementById(sectionId);
    if (!target) return null;
    const header = document.querySelector('header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    return Math.max(
      0,
      getScrollY() + target.getBoundingClientRect().top - headerHeight - extraOffset,
    );
  };

  const targetTop = getTargetTop();
  if (targetTop === null) return;

  const startY = getScrollY();
  if (Math.abs(targetTop - startY) < 2) return;

  try {
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  } catch {
    window.scrollTo(0, targetTop);
    return;
  }

  // Fallback for mobile browsers/WebViews where native behavior:'smooth' is ignored or interrupted
  setTimeout(() => {
    const nowY = getScrollY();
    const moved = Math.abs(nowY - startY) > 6;
    const stillFar = Math.abs(targetTop - nowY) > 24;
    if (moved || !stillFar) return;

    const duration = 550;
    const t0 = performance.now();
    const fromY = nowY;

    const step = (now) => {
      const elapsed = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const freshTarget = getTargetTop();
      const dest = freshTarget !== null ? freshTarget : targetTop;
      window.scrollTo(0, fromY + (dest - fromY) * eased);
      if (elapsed < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  }, 140);
}
