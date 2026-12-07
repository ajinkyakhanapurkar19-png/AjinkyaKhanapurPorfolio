/* Manual capability carousel. Native scrolling supplies touch and trackpad
   gestures; all product actions use the existing shared dialog handler. */
(() => {
  'use strict';
  const rail = document.getElementById('capabilities-rail');
  if (!rail) return;
  const cards = [...rail.querySelectorAll('.capability-card')];
  const prev = document.getElementById('capabilities-prev');
  const next = document.getElementById('capabilities-next');
  const status = document.getElementById('capabilities-status');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = window.innerWidth > 1100 ? 2 : 1;
  let pending = null;
  let settleTimer;
  let resizeFrame;
  let initialized = false;

  function targetLeft(card) {
    return card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2;
  }
  function paint(announce = false) {
    prev.disabled = current === 0;
    next.disabled = current === cards.length - 1;
    cards.forEach((card, i) => {
      card.dataset.active = String(i === current);
      card.setAttribute('aria-label', `${i + 1} of ${cards.length}`);
    });
    if (announce) status.textContent = `${cards[current].querySelector('.capability-tag').textContent}, ${current + 1} of ${cards.length}`;
  }
  function go(index, instant = false) {
    current = Math.max(0, Math.min(cards.length - 1, index));
    pending = current;
    paint(initialized);
    rail.scrollTo({ left: targetLeft(cards[current]), behavior: instant || reduce.matches ? 'auto' : 'smooth' });
  }
  function settled() {
    clearTimeout(settleTimer);
    let closest = 0;
    let distance = Infinity;
    cards.forEach((card, i) => {
      const delta = Math.abs(targetLeft(card) - rail.scrollLeft);
      if (delta < distance) { closest = i; distance = delta; }
    });
    pending = null;
    current = closest;
    paint(initialized);
  }
  prev.addEventListener('click', event => go((pending ?? current) - 1, event.detail === 0));
  next.addEventListener('click', event => go((pending ?? current) + 1, event.detail === 0));
  rail.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1 : (pending ?? current) + (event.key === 'ArrowRight' ? 1 : -1);
    // Keep keyboard focus in the viewport when a focused card moves away.
    rail.focus({ preventScroll: true });
    go(index, true);
  });
  rail.addEventListener('focusin', event => {
    const card = event.target.closest('.capability-card');
    if (!card) return;
    const box = card.getBoundingClientRect();
    const viewport = rail.getBoundingClientRect();
    if (box.left < viewport.left + 4 || box.right > viewport.right - 4) go(cards.indexOf(card), true);
  });
  rail.addEventListener('scroll', () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settled, 140);
  }, { passive: true });
  rail.addEventListener('scrollend', settled);
  // A gesture interrupts an in-progress arrow move without blocking vertical scroll.
  rail.addEventListener('pointerdown', () => { pending = null; }, { passive: true });
  rail.addEventListener('wheel', () => { pending = null; }, { passive: true });
  new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      go(current, true);
      initialized = true;
    });
  }).observe(rail);
  paint();
})();
