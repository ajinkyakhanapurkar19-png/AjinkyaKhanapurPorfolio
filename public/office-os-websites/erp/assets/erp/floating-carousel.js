/* Automatic product tour. Swipe changes screen; editing, focus and Pause hold it. */
window.GscErpCarousel = {
  init({screens, viewScreen}) {
    const root = document.querySelector('#hero-carousel');
    if (!root) return;
    const stage = root.querySelector('.erp-stage');
    const slides = [...root.querySelectorAll('.erp-slide')];
    const buttons = slides.map(slide => slide.querySelector('.erp-open-screen, button.erp-float'));
    const dots = [...root.querySelectorAll('[data-carousel-index]')];
    const playback = root.querySelector('#erp-playback');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0, timer = null, visible = !('IntersectionObserver' in window);
    let paused = false, focusHold = false, keyboardInput = false, pointer = null, suppressClick = false;
    const total = slides.length;

    // Each decorative orbit mirrors its screen. Cursor feedback moves the inner
    // wrappers together without disturbing carousel transforms or blob drift.
    const glowOrbits = slides.map(slide => root.querySelector(`[data-glow-screen="${slide.dataset.screen}"]`));
    const glows = [...root.querySelectorAll('.erp-glow')];
    const hero = root.closest('.floating-hero');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const glowPosition = {x: 0, y: 0, vx: 0, vy: 0};
    const glowTarget = {x: 0, y: 0};
    let glowEnabled = false, glowFrame = 0, glowTime = 0, glowBounds = null;

    function tickGlow(now) {
      glowFrame = 0;
      if (!glowEnabled) return;
      const elapsed = Math.min((now - (glowTime || now - 16.67)) / 1000, .032);
      glowTime = now;
      // Spring: mass 1, stiffness 100, damping 10. Small integration steps
      // keep reversals smooth and the response consistent across refresh rates.
      const steps = Math.ceil(elapsed / (1 / 120));
      const dt = elapsed / steps;
      for (let step = 0; step < steps; step++) {
        for (const axis of ['x', 'y']) {
          const velocity = 'v' + axis;
          glowPosition[velocity] += ((glowTarget[axis] - glowPosition[axis]) * 100 - glowPosition[velocity] * 10) * dt;
          glowPosition[axis] += glowPosition[velocity] * dt;
        }
      }
      const settled = Math.hypot(glowTarget.x - glowPosition.x, glowTarget.y - glowPosition.y) < .1 && Math.hypot(glowPosition.vx, glowPosition.vy) < .1;
      if (settled) Object.assign(glowPosition, glowTarget, {vx: 0, vy: 0});
      const transform = `translate3d(${glowPosition.x.toFixed(2)}px, ${glowPosition.y.toFixed(2)}px, 0)`;
      glows.forEach(glow => { glow.style.transform = transform; });
      if (!settled) glowFrame = requestAnimationFrame(tickGlow);
      else glowTime = 0;
    }
    function aimGlow(x, y) {
      if (!glowEnabled) return;
      Object.assign(glowTarget, {x, y});
      if (!glowFrame) glowFrame = requestAnimationFrame(tickGlow);
    }
    function syncGlow(stopped) {
      glowEnabled = glows.length > 0 && !!hero && finePointer.matches && !stopped;
      if (glowEnabled) return;
      cancelAnimationFrame(glowFrame);
      glowFrame = glowTime = 0;
      // Freeze during pauses and input. Reset immediately when motion is disabled
      // or the hero is no longer visible, without a background animation loop.
      if (motion.matches || !finePointer.matches || !visible || document.hidden) {
        Object.assign(glowPosition, {x: 0, y: 0});
        glows.forEach(glow => glow.style.removeProperty('transform'));
      }
      Object.assign(glowTarget, {x: glowPosition.x, y: glowPosition.y});
      glowPosition.vx = glowPosition.vy = 0;
    }
    hero?.addEventListener('pointermove', event => {
      if (!glowEnabled || event.pointerType !== 'mouse') return;
      const bounds = glowBounds || (glowBounds = hero.getBoundingClientRect());
      const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
      const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
      // Keep the glow close to its screen while retaining the cursor spring.
      aimGlow(x * Math.min(40, bounds.width * .03), y * Math.min(24, bounds.height * .04));
    }, {passive: true});
    hero?.addEventListener('pointerleave', () => { glowBounds = null; aimGlow(0, 0); });
    hero?.addEventListener('pointercancel', () => aimGlow(0, 0));
    window.addEventListener('resize', () => { glowBounds = null; aimGlow(0, 0); }, {passive: true});
    window.addEventListener('scroll', () => { glowBounds = null; }, {passive: true});
    finePointer.addEventListener('change', syncPlayback);

    function syncPlayback() {
      clearTimeout(timer);
      const stopped = paused || focusHold || !!pointer || !visible || document.hidden || !!document.querySelector('dialog[open]') || motion.matches;
      root.dataset.paused = String(stopped);
      syncGlow(stopped);
      playback.setAttribute('aria-pressed', String(paused || motion.matches));
      playback.setAttribute('aria-label', paused || motion.matches ? 'Play automatic rotation' : 'Pause automatic rotation');
      playback.disabled = motion.matches;
      playback.title = motion.matches ? 'Automatic motion is off to respect your reduced-motion preference' : '';
      if (!stopped) timer = setTimeout(() => select(current + 1, false), 5500);
    }
    function select(index, manual = true, instant = false) {
      current = (index + total) % total;
      root.dataset.instant = String(instant);
      slides.forEach((slide, i) => {
        let offset = (i - current + total) % total;
        if (offset > Math.floor(total / 2)) offset -= total;
        slide.dataset.slot = String(offset);
        if (glowOrbits[i]) glowOrbits[i].dataset.slot = String(offset);
        slide.inert = offset !== 0;
        slide.setAttribute('aria-hidden', String(offset !== 0));
        buttons[i].tabIndex = offset === 0 ? 0 : -1;
        dots[i].setAttribute('aria-current', String(offset === 0));
      });
      const title = screens[slides[current].dataset.screen].title;
      root.querySelector('#erp-current-title').textContent = title;
      root.querySelector('#erp-counter').textContent = String(current + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
      if (manual) root.querySelector('#erp-announcement').textContent = title + ', screen ' + (current + 1) + ' of ' + total;
      syncPlayback();
    }
    dots.forEach((dot, i) => dot.addEventListener('click', event => select(i, true, event.detail === 0)));
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      if (suppressClick || slides[i].dataset.slot !== '0') return;
      viewScreen(slides[i].dataset.screen);
      syncPlayback();
    }));
    document.addEventListener('keydown', event => { if (event.key === 'Tab') keyboardInput = true; }, true);
    document.addEventListener('pointerdown', () => { keyboardInput = false; }, true);
    root.addEventListener('keydown', event => {
      // Hex and native colour controls keep their own arrow, Home and End behavior.
      if (event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      keyboardInput = true;
      focusHold = true;
      const inSlide = event.target.closest('.erp-slide');
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? total - 1 : current + (event.key === 'ArrowRight' ? 1 : -1);
      select(index, true, true);
      if (inSlide) buttons[current].focus({preventScroll: true});
    });
    function syncFocus() {
      const target = document.activeElement;
      focusHold = root.contains(target) && target !== playback && (keyboardInput || !!target.closest('.erp-brand-control'));
      syncPlayback();
    }
    root.addEventListener('focusin', syncFocus);
    root.addEventListener('focusout', () => queueMicrotask(syncFocus));
    playback.addEventListener('click', () => { paused = !paused; focusHold = false; syncPlayback(); });

    // Discrete swipes preserve native vertical scrolling and pinch-to-zoom.
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || event.target.closest('.erp-brand-control')) return;
      pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
      suppressClick = false;
      syncPlayback();
    });
    stage.addEventListener('pointermove', event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
        suppressClick = true;
        if (!stage.hasPointerCapture(event.pointerId)) stage.setPointerCapture(event.pointerId);
      }
    });
    stage.addEventListener('pointerup', event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
      const swiped = Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3;
      pointer = null;
      if (swiped) {
        // A touch gesture should not leave focus on the outgoing, inert slide.
        if (document.activeElement?.closest('.erp-slide')) document.activeElement.blur();
        focusHold = false;
        select(current + (dx < 0 ? 1 : -1));
      }
      if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      syncPlayback();
      setTimeout(() => { suppressClick = false; }, 0);
    });
    function cancelPointer() { pointer = null; suppressClick = false; syncPlayback(); }
    stage.addEventListener('pointercancel', cancelPointer);
    stage.addEventListener('lostpointercapture', () => { pointer = null; syncPlayback(); });
    // Release outside the stage must never strand autoplay in a held state.
    window.addEventListener('pointerup', event => { if (pointer?.id === event.pointerId) cancelPointer(); });
    document.addEventListener('visibilitychange', syncPlayback);
    document.querySelectorAll('dialog').forEach(dialog => {
      new MutationObserver(syncPlayback).observe(dialog, {attributes: true, attributeFilter: ['open']});
    });
    motion.addEventListener('change', syncPlayback);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        syncPlayback();
      }, {threshold: .15}).observe(root);
    }
    select(0, false, true);
  }
};
