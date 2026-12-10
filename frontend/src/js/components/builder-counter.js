/**
 * Free-form builder Counter (site7-engine docs/26 §4): counts up from 0 to its number when it
 * comes into view. The page already shows the final number, so without this (or with reduced
 * motion) nothing is lost.
 */
export const initBuilderCounters = () => {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const format = new Intl.NumberFormat('en');
  const run = (node) => {
    const target = parseFloat(node.dataset.builderCount);
    if (!isFinite(target)) return;
    const start = performance.now();
    const duration = 1500;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease out: fast first, slow at the end
      node.textContent = format.format(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        run(entry.target);
      }
    });
  }, { threshold: 0.4 });

  document.querySelectorAll('[data-builder-count]').forEach((node) => {
    // Below the fold: start at 0, count when it shows; already in view: leave it as it is
    const box = node.getBoundingClientRect();
    if (box.top > window.innerHeight) {
      node.textContent = '0';
      observer.observe(node);
    }
  });
};
