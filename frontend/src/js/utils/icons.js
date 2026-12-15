/**
 * The page's icons come as a small style with only the icons its HTML names (#site7-icons, the engine's IconCss),
 * not the icon font. When an icon the style doesn't have shows up later (cards loaded with "Load more", a script's
 * markup), this loads the icon font's CSS (data-full) once, so that icon shows too.
 */
export function initIconFallback() {
    const style = document.getElementById('site7-icons');
    if (!style || !style.dataset.full) return;

    const known = new Set((style.dataset.icons || '').split(' ').filter(Boolean));
    let observer = null;

    const loadFont = () => {
        observer?.disconnect();
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = style.dataset.full;
        document.head.append(link);
    };

    const unknownIn = (el) => [...el.classList].some((c) => c.startsWith('ti-') && !known.has(c.slice(3)));
    const check = (node) => {
        if (node.nodeType !== 1) return false;
        if (node.classList.contains('ti') && unknownIn(node)) return true;
        return [...node.querySelectorAll('.ti')].some(unknownIn);
    };

    if (check(document.body)) {
        loadFont();
        return;
    }
    observer = new MutationObserver((mutations) => {
        // A changed class: only that element (sliders change classes on big blocks all the time)
        const found = mutations.some((m) => m.type === 'attributes'
            ? m.target.classList.contains('ti') && unknownIn(m.target)
            : [...m.addedNodes].some(check));
        if (found) loadFont();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
}
