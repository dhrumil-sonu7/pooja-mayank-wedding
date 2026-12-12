/**
 * Smoothly scrolls to a section by DOM id while clearing the sticky SacredHeader
 * and re-aligning once only if layout height shifts while offscreen media loads.
 */
export function scrollToSection(sectionId, extraOffset = 14) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const getTargetTop = () => {
    const target = document.getElementById(sectionId);
    if (!target) return null;
    const header = document.querySelector('header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    return Math.max(
      0,
      window.scrollY + target.getBoundingClientRect().top - headerHeight - extraOffset,
    );
  };

  const initialTop = getTargetTop();
  if (initialTop === null) return;

  window.scrollTo({ top: initialTop, behavior: 'smooth' });

  setTimeout(() => {
    const settledTop = getTargetTop();
    if (settledTop !== null && Math.abs(settledTop - initialTop) > 40) {
      window.scrollTo({ top: settledTop, behavior: 'smooth' });
    }
  }, 550);
}
