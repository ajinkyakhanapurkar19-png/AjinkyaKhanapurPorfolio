/* Keep the existing page scrolling, CTA, and mobile dismiss behaviors. */
(() => {
  const header = document.querySelector('.section-nav');
  if (!header) return;
  const nav = header.querySelector('#main-nav');
  const toggle = header.querySelector('#menu-toggle');
  const compact = matchMedia('(max-width: 1239px)');
  function closeMenu() {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
  }
  header.querySelector('.nav-actions').addEventListener('click', closeMenu);
  header.querySelector('.wordmark').addEventListener('click', closeMenu);
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    closeMenu();
    const section = document.getElementById(link.hash.slice(1));
    if (section) {
      if (!section.hasAttribute('tabindex')) section.setAttribute('tabindex', '-1');
      section.focus({ preventScroll: true });
    }
  });
  compact.addEventListener('change', () => {
    const focusedLink = nav.contains(document.activeElement);
    const focusedToggle = document.activeElement === toggle;
    closeMenu();
    if (compact.matches && focusedLink) toggle.focus({ preventScroll: true });
    if (!compact.matches && focusedToggle) nav.querySelector('a').focus({ preventScroll: true });
  });
})();
