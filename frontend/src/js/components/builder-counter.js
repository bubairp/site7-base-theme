/**
 * Free-form builder Counter (site7-engine docs/26 §4): counts up from 0 to its number when it
 * comes into view. The page already shows the final number, so without this (or with reduced
 * motion) nothing is lost.
 */
export const initBuilderCounters = () => {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const run = (node) => {
    const target = parseFloat(node.dataset.builderCount);
    if (!isFinite(target)) return;
    // A number with decimals (4.8) counts with them: 0.0, 1.3 … 4.8
    const decimals = Math.min(2, parseInt(node.dataset.builderDecimals || '0', 10) || 0);
    const format = new Intl.NumberFormat('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const start = performance.now();
    const duration = 1500;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease out: fast first, slow at the end
      node.textContent = format.format(target * (1 - Math.pow(1 - t, 3)));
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
      node.textContent = new Intl.NumberFormat('en', { minimumFractionDigits: Math.min(2, parseInt(node.dataset.builderDecimals || '0', 10) || 0) }).format(0);
      observer.observe(node);
    }
  });
};

/**
 * Progress bars and rings that fill when they come into view (elProgress, Style "It fills up"):
 * [data-builder-fill] on a <progress> (its value) or an SVG circle (its stroke-dashoffset, pathLength 100).
 * The page already shows them full to their percent, so without this nothing is lost.
 */
export const initBuilderBars = () => {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const set = (node, value) => {
    if (node.tagName === 'PROGRESS') node.value = value;
    else node.setAttribute('stroke-dashoffset', String(100 - value));
  };
  const run = (node) => {
    const target = parseFloat(node.dataset.builderFill);
    if (!isFinite(target)) return;
    const start = performance.now();
    const duration = 1200;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      set(node, target * (1 - Math.pow(1 - t, 3)));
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

  document.querySelectorAll('[data-builder-fill]').forEach((node) => {
    // Below the fold: start empty, fill when it shows; already in view: leave it full
    if (node.getBoundingClientRect().top > window.innerHeight) {
      set(node, 0);
      observer.observe(node);
    }
  });
};
