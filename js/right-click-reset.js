// Family rule: right-click any setting returns it to its value when the page loaded (saved settings included).
// Sliders, selects, number fields and toggle keys (a checkbox inside a label.tog). Action keys keep the
// browser's normal menu. Fires the same input/change events, so the app updates as if the user did it.
// Mark anything that must keep the browser menu with data-noreset.
(() => {
  const defs = new WeakMap();
  const val = (el) => (el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value);
  addEventListener('load', () => { for (const el of document.querySelectorAll('input, select')) defs.set(el, val(el)); });
  document.addEventListener('contextmenu', (e) => {
    if (e.defaultPrevented || !(e.target instanceof Element) || e.target.closest('[data-noreset]')) return;
    const el = e.target.closest('input, select') || e.target.closest('label')?.querySelector('input, select');
    if (!el || el.disabled || !defs.has(el) || el.type === 'email' || el.type === 'text') return;
    e.preventDefault();
    const d = defs.get(el);
    if (val(el) === d) return;
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = d; else el.value = d;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
})();
