/**
 * Free-form builder: background videos (site7-engine docs/26; _builder/background.twig).
 * A video file or a YouTube / Vimeo embed plays muted and looped behind a section, only from 768px and when
 * motion is allowed; on phones and with reduced motion the poster stays. Nothing loads until the section is
 * near the screen. A file fades in once it plays; an embed's iframe is put in from its <template>.
 */
const wide = window.matchMedia('(min-width: 768px)');
const still = window.matchMedia('(prefers-reduced-motion: reduce)');

function start(el) {
  if (el.dataset.started) return;
  el.dataset.started = '1';
  if (el instanceof HTMLVideoElement) {
    el.querySelectorAll('source[data-src]').forEach((source) => {
      source.src = source.dataset.src;
    });
    el.load();
    el.addEventListener('playing', () => el.classList.add('is-playing'), { once: true });
    el.play().catch(() => {});
    return;
  }
  const template = el.querySelector('template');
  if (!template) return;
  el.appendChild(template.content.cloneNode(true));
  // Behind the content and hidden from screen readers: not a stop for the keyboard either
  el.querySelectorAll('iframe').forEach((frame) => frame.setAttribute('tabindex', '-1'));
}

export function initBuilderBgVideos() {
  if (!wide.matches || still.matches) return;
  const items = document.querySelectorAll('[data-builder-bgvideo]');
  if (!('IntersectionObserver' in window)) {
    items.forEach(start);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        start(entry.target);
      }
    });
  }, { rootMargin: '200px 0px' });
  items.forEach((el) => observer.observe(el));
}
