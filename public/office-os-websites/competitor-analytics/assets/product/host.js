/* Original source screens: contain the canvas, scroll long content explicitly. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const host = document.querySelector('.ca-figma');
  const canvas = document.querySelector('.story-canvas');
  const viewport = document.querySelector('.story-viewport');
  if (params.has('embed')) document.body.classList.add('embedded');
  if (params.has('hero')) document.body.classList.add('hero-embedded');
  function fit(reset = false) {
    // Fit embedded desktop previews. The original dense app remains readable
    // on phones through native horizontal scrolling, starting at the left edge.
    const width = Math.max(window.innerWidth < 600 ? 960 : 0, viewport.clientWidth);
    canvas.style.zoom = Math.min(1, width / 1440);
    const frame = window.CAFigmaScreens[host.dataset.figmaNode];
    canvas.style.height = (frame?.height || 2100) + 'px';
    if (reset) { viewport.scrollTop = 0; viewport.scrollLeft = 0; }
  }
  host.addEventListener('ca:rendered', () => fit(true));
  window.addEventListener('resize', () => fit());
  const tab = params.get('tab');
  if (tab) window.CAFigmaUI.navigate(host, host.dataset.caScreen, tab);
  fit(true);
  // Reuse the marketing palette in original routes, including standalone tabs.
  if (!window.GSCCompetitorBrand) {
    const brand = document.createElement('script');
    brand.src = 'assets/brand-colour.js';
    document.head.append(brand);
  }
})();
