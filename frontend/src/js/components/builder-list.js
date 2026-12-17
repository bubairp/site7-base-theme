/**
 * Content List (elContentList): its page numbers, category filter, search box and "Load more" without
 * reloading the page. Each is a plain link or form with the list's own URL params (data-cl-keys:
 * cl<id>-page, -cat, -tag, -q, or for the page's main list page, category, tag, search), so without this they still work. This fetches the page at that URL (the rest of the address kept), and
 * swaps the list for the new one, or for "Load more" adds the new cards under the others. "More as you
 * scroll" presses "Load more" when it comes into view. Events are delegated, so a list Page Studio swaps
 * in keeps working.
 */
const busy = new WeakSet();

// The current address with this list's params replaced by those of a link or form
const urlFor = (list, params) => {
  const url = new URL(window.location.href);
  const keys = (list.dataset.clKeys || '').split(' ');
  keys.forEach((k) => url.searchParams.delete(k));
  params.forEach((value, key) => {
    if (keys.includes(key) && value !== '') url.searchParams.set(key, value);
  });
  return url;
};

const fetchList = async (url, name) => {
  const res = await fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  return doc.querySelector(`[data-cl="${CSS.escape(name)}"]`);
};

const swapped = (node) => {
  document.dispatchEvent(new CustomEvent('ps:swapped', { detail: { node } }));
  observe(node);
};

// Page numbers, a category, a search: the whole list swapped, the address updated
const go = async (list, url) => {
  if (busy.has(list)) return;
  // The page as it was first shown: back to it reloads it too
  if (!window.history.state?.cl) window.history.replaceState({ ...(window.history.state || {}), cl: true }, '');
  busy.add(list);
  list.setAttribute('aria-busy', 'true');
  try {
    const fresh = await fetchList(url, list.dataset.cl);
    if (!fresh) {
      window.location.href = url.href;
      return;
    }
    list.replaceWith(fresh);
    window.history.pushState({ cl: true }, '', url);
    const top = fresh.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      const y = top + window.scrollY - 120;
      if (window.lenis) window.lenis.scrollTo(y);
      else window.scrollTo({ top: y, behavior: 'smooth' });
    }
    swapped(fresh);
  } catch (e) {
    window.location.href = url.href;
  } finally {
    busy.delete(list);
    list.removeAttribute('aria-busy');
  }
};

// "Load more": the next page's cards under these; the button and count become the new page's
const more = async (list, link) => {
  if (busy.has(list)) return;
  busy.add(list);
  link.setAttribute('aria-busy', 'true');
  link.classList.add('is-loading');
  const url = urlFor(list, new URL(link.href).searchParams);
  try {
    const fresh = await fetchList(url, list.dataset.cl);
    const items = list.querySelector('[data-cl-items]');
    const next = fresh?.querySelector('[data-cl-items]');
    if (!items || !next) throw new Error('No cards');
    const added = [...next.children];
    items.append(...added);
    const count = list.querySelector('[data-cl-count]');
    const newCount = fresh.querySelector('[data-cl-count]');
    if (count && newCount) count.textContent = newCount.textContent;
    const wrap = list.querySelector('[data-cl-more-wrap]');
    const newWrap = fresh.querySelector('[data-cl-more-wrap]');
    if (wrap) {
      if (newWrap) wrap.replaceWith(newWrap);
      else wrap.remove();
    }
    // Keyboard and screen reader users carry on from the first new card
    const first = added[0]?.querySelector('a[href]');
    if (first && document.activeElement === link) first.focus({ preventScroll: true });
    swapped(list);
  } catch (e) {
    window.location.href = url.href;
  } finally {
    busy.delete(list);
    link.removeAttribute('aria-busy');
    link.classList.remove('is-loading');
  }
};

// "More as you scroll": the button presses itself when it comes near
let observer = null;
const observe = (root) => {
  if (!('IntersectionObserver' in window)) return;
  observer ??= new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      const list = entry.target.closest('[data-cl]');
      if (list) more(list, entry.target);
    });
  }, { rootMargin: '0px 0px 300px 0px' });
  const lists = root.matches?.('[data-cl-scroll]') ? [root] : [...root.querySelectorAll('[data-cl-scroll]')];
  lists.forEach((list) => list.querySelectorAll('[data-cl-more]').forEach((btn) => observer.observe(btn)));
};

export const initBuilderLists = () => {
  if (window.__builderLists) {
    observe(document);
    return;
  }
  window.__builderLists = true;

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('[data-cl] [data-cl-nav], [data-cl] [data-cl-more]');
    if (!link) return;
    const list = link.closest('[data-cl]');
    e.preventDefault();
    if (link.hasAttribute('data-cl-more')) more(list, link);
    else go(list, urlFor(list, new URL(link.href).searchParams));
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-cl] [data-cl-form]');
    if (!form) return;
    e.preventDefault();
    const list = form.closest('[data-cl]');
    go(list, urlFor(list, new URLSearchParams(new FormData(form))));
  });

  document.addEventListener('change', (e) => {
    const select = e.target.closest('[data-cl] [data-cl-select]');
    if (select) select.form.requestSubmit();
  });

  // Back and forward through pages and filters
  window.addEventListener('popstate', (e) => {
    if (e.state?.cl) window.location.reload();
  });

  observe(document);
};
