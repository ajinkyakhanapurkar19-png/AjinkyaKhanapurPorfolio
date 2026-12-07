(() => {
  'use strict';

  const presentation = {
    employees: { title: 'Employee directory', caption: 'Find people by name, department, and employment status.', crop: '' },
    'employee-detail': { title: 'Employee record', caption: 'Review an employee profile, role, employment details, and documents.', crop: 'record' },
    calendar: { title: 'Company calendar', caption: 'See leave, holidays, events, and milestones in the company calendar.', crop: '' },
    'my-leave': { title: 'My leave', caption: 'Personal / Leave balances, request form, and request history.', crop: 'request' },
    'leave-decisions': { title: 'Leave decisions', caption: 'Manage / Review pending requests and the available approve or reject actions.', crop: 'decision' },
    'leave-approvals': { title: 'Leave approvals', caption: 'Review requests alongside team availability and approval status.', crop: 'review' },
    'payroll-runs': { title: 'Payroll runs', caption: 'Follow a payroll run through Draft, Computed, Approved, and Paid.', crop: '' },
    'performance-insights': { title: 'Performance insights', caption: 'Review pulse responses, department views, and performance signals.', crop: '' },
    'promotion-pipeline': { title: 'Promotion pipeline', caption: 'Follow promotion cases through their configured review stages.', crop: '' },
    'offboarding-pipeline': { title: 'Offboarding pipeline', caption: 'Review exit stages, approval steps, and checklist tasks.', crop: '' }
  };

  const workflowSteps = [
    {
      role: 'Employee / Personal',
      title: 'Submit a request.',
      copy: 'Choose leave dates and check the available balance.',
      screen: 'my-leave', frame: 'Personal / My leave'
    },
    {
      role: 'Manager / Manage',
      title: 'Review with context.',
      copy: 'See pending requests alongside team availability.',
      screen: 'leave-approvals', frame: 'Manage / Leave approvals'
    },
    {
      role: 'Manager / Manage',
      title: 'Make the decision.',
      copy: 'Review the details, then approve or reject with a reason.',
      screen: 'leave-decisions', frame: 'Manage / Leave decision'
    },
    {
      role: 'Employee / Personal',
      title: 'Keep the outcome in view.',
      copy: 'Find request status and history together in My leave.',
      screen: 'my-leave', frame: 'Personal / My leave'
    }
  ];

  const industryScenarios = {
    services: {
      title: 'Keep people in view across project teams.',
      copy: 'Coordinate employee records, leave, documents, and internal requests across teams.',
      challenge: 'When employees work across teams, finding the right colleague and understanding their role can turn into another handoff.',
      capabilities: ['Employee directory', 'Employee records', 'Documents', 'Leave & calendar'],
      flow: ['Find a colleague', 'Open their record', 'Check availability'],
      screen: 'employees',
      caption: 'The directory connects a colleague’s name with their role, department, and employment status.'
    },
    retail: {
      title: 'Make everyday employee requests easier to follow.',
      copy: 'Use employee records and request views to discuss routine people operations across teams.',
      challenge: 'Managers coordinating teams may need to review employee requests and understand their current status. Location-specific workflows are not shown in these product screens.',
      capabilities: ['Employee directory', 'Leave requests', 'Manage approvals', 'Request status'],
      flow: ['Open the employee view', 'Review a request', 'Check its status'],
      screen: 'leave-approvals',
      caption: 'The Manage approvals view shows request status and team context; no retail-specific module is implied.'
    },
    healthcare: {
      title: 'Keep workforce administration around the employee record.',
      copy: 'Employee profiles and documents can support routine workforce administration, alongside leave and internal requests.',
      challenge: 'Internal employee workflows should remain distinct from clinical records, patient systems, and care delivery.',
      capabilities: ['Employee profiles', 'Employee documents', 'Role & department', 'Leave information'],
      flow: ['Locate an employee', 'Review their record', 'Follow the internal process'],
      screen: 'employee-detail',
      caption: 'The employee record shows profile, employment, and document information; it is not a clinical record.'
    },
    manufacturing: {
      title: 'Support workforce processes with clear ownership.',
      copy: 'The verified product screens cover employee information, requests, approvals, payroll, and employee lifecycle processes.',
      challenge: 'This scenario is about people operations. Production planning, inventory, and supply-chain workflows are not represented here.',
      capabilities: ['Employee records', 'Leave requests', 'Management approvals', 'Offboarding processes'],
      flow: ['Submit a request', 'Review with the responsible person', 'Keep the status visible'],
      screen: 'my-leave',
      caption: 'The Personal request screen supports an employee workflow; it does not represent manufacturing operations.'
    }
  };

  function assetPath(key) {
    return 'assets/erp/' + key + '.png';
  }

  function setImage(img, key, screens) {
    const screen = screens[key];
    if (!img || !screen || !presentation[key]) return;
    const src = assetPath(key);
    img.alt = screen.alt;
    img.width = 1440;
    img.height = screen.height;
    if (img.getAttribute('src') === src) return;
    img.classList.add('is-changing');
    const clear = () => img.classList.remove('is-changing');
    img.addEventListener('load', clear, { once: true });
    img.addEventListener('error', clear, { once: true });
    img.src = src;
    if (img.complete && img.naturalWidth) requestAnimationFrame(clear);
  }

  function bindArrowKeys(tablist, tabs, activate) {
    tablist.addEventListener('keydown', event => {
      const current = event.target.closest('[role="tab"]');
      const index = tabs.indexOf(current);
      if (index < 0) return;
      let next = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(tabs[next]);
      tabs[next].focus();
    });
  }

  function init(options) {
    const screens = options.screens;
    const viewScreen = options.viewScreen;

    document.querySelectorAll('[data-es-gallery]').forEach(group => {
      const tabs = [...group.querySelectorAll('[data-es-screen]')];
      const tablist = group.querySelector('[role="tablist"]');
      const panel = group.querySelector('[role="tabpanel"]');
      const img = group.querySelector('[data-es-image]');
      const label = group.querySelector('[data-es-label]');
      const caption = group.querySelector('[data-es-caption]');
      const openButtons = [...group.querySelectorAll('[data-es-open], [data-es-expand]')];
      if (!tabs.length || !tablist || !panel || !img) return;

      function select(button) {
        const key = button.dataset.esScreen;
        const item = presentation[key];
        if (!screens[key] || !item) return;
        tabs.forEach(tab => {
          const selected = tab === button;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
        });
        panel.setAttribute('aria-labelledby', button.id);
        group.dataset.activeScreen = key;
        setImage(img, key, screens);
        if (label) label.textContent = item.title;
        if (caption) caption.textContent = item.caption;
        const imageWindow = group.querySelector('[data-es-open]');
        if (imageWindow) {
          imageWindow.dataset.crop = item.crop;
          imageWindow.setAttribute('aria-label', 'Open ' + item.title + ' in full-screen view');
        }
        openButtons.filter(control => control.matches('[data-es-expand]')).forEach(control => {
          control.setAttribute('aria-label', 'Open ' + item.title + ' in full-screen view');
        });
      }

      tabs.forEach(tab => tab.addEventListener('click', () => select(tab)));
      bindArrowKeys(tablist, tabs, select);
      openButtons.forEach(control => control.addEventListener('click', () => {
        const key = group.dataset.activeScreen;
        if (screens[key]) viewScreen(key);
      }));
      const initial = tabs.find(tab => tab.getAttribute('aria-selected') === 'true') || tabs[0];
      select(initial);
    });

    // Scroll explains a real workflow; it never submits a product action.
    const stepRoot = document.querySelector('.es-workflow');
    if (stepRoot) {
      const tabs = [...stepRoot.querySelectorAll('[data-es-step]')];
      const cards = [...stepRoot.querySelectorAll('[data-es-layer]')];
      const tablist = stepRoot.querySelector('[role="tablist"]');
      const panel = stepRoot.querySelector('#es-workflow-panel');
      const role = stepRoot.querySelector('#es-workflow-role');
      const title = stepRoot.querySelector('#es-workflow-title');
      const copy = stepRoot.querySelector('#es-workflow-copy');
      const label = stepRoot.querySelector('#es-workflow-label');
      const visualFooter = stepRoot.querySelector('.es-stack-visual-footer');
      const scrollHint = stepRoot.querySelector('.es-stack-scroll-hint');
      const count = stepRoot.querySelector('#es-step-count');
      const expand = stepRoot.querySelector('#es-workflow-expand');
      const pin = stepRoot.querySelector('.es-stack-pin');
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      // Preview panes can be narrower/shorter than a browser window. Follow the
      // actual scroll container instead of silently disabling the experience.
      function findScroller() {
        for (let node = stepRoot.parentElement; node && node !== document.body; node = node.parentElement) {
          if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
        }
        return null;
      }
      let scroller = findScroller();
      // -1 is a real opening beat: the closed stack, with no selected screen.
      const scrollStops = workflowSteps.length + 1;
      let activeIndex = null;
      let scrollEnabled = false;
      let scrollFrame = 0;
      let resizeFrame = 0;
      let motionReset = 0;
      let detailAnimation = null;
      let layoutSize = '';
      let measuredPinHeight = 0;

      function selectStep(index, instant = false, fromScroll = false) {
        const nextIndex = Math.max(-1, Math.min(workflowSteps.length - 1, index));
        if (nextIndex === activeIndex) return;
        const closed = nextIndex === -1;
        const step = workflowSteps[nextIndex];
        if (!closed && (!tabs[nextIndex] || !screens[step.screen])) return;
        const hadState = activeIndex !== null;
        // Keep focus reachable when scrolling after closing the image viewer;
        // a restored screenshot focus must not freeze the entire walkthrough.
        const cardHasFocus = cards.some(card => card.contains(document.activeElement));
        if (fromScroll && (cardHasFocus || (closed && (panel.contains(document.activeElement) || visualFooter.contains(document.activeElement))))) {
          tabs[closed ? 0 : nextIndex].focus({ preventScroll: true });
        }
        if (instant) stepRoot.classList.add('is-instant');
        activeIndex = nextIndex;
        stepRoot.dataset.activeStep = String(activeIndex);
        stepRoot.classList.toggle('is-intro', closed);
        tabs.forEach((tab, i) => {
          const selected = i === activeIndex;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected || (closed && i === 0) ? 0 : -1;
          tab.dataset.complete = String(i < activeIndex);
        });
        cards.forEach((card, i) => {
          const selected = i === activeIndex;
          card.classList.toggle('is-active', selected);
          card.setAttribute('aria-hidden', String(!selected));
          card.toggleAttribute('inert', !selected);
          card.tabIndex = selected ? 0 : -1;
        });
        panel.setAttribute('aria-labelledby', closed ? 'es-stack-heading' : tabs[activeIndex].id);
        panel.setAttribute('aria-hidden', String(closed));
        panel.toggleAttribute('inert', closed);
        panel.tabIndex = closed ? -1 : 0;
        visualFooter.setAttribute('aria-hidden', String(closed));
        visualFooter.toggleAttribute('inert', closed);
        expand.disabled = closed;
        role.textContent = closed ? '' : step.role;
        title.textContent = closed ? '' : step.title;
        copy.textContent = closed ? '' : step.copy;
        label.textContent = closed ? '' : activeIndex === 3 ? 'Personal / Request history' : step.frame;
        count.textContent = closed ? '' : String(activeIndex + 1).padStart(2, '0') + ' / 04';
        scrollHint.textContent = closed ? 'Scroll to open' : activeIndex === 3 ? 'Scroll to continue' : 'Scroll to explore';
        expand.setAttribute('aria-label', closed ? 'Inspect screen' : 'Open ' + presentation[step.screen].title + ' in full-screen view');
        if (detailAnimation) detailAnimation.cancel();
        if (hadState && !closed && !instant && !reducedMotion.matches && panel.animate) {
          detailAnimation = panel.animate([{ opacity: .45 }, { opacity: 1 }], {
            duration: 240, easing: 'cubic-bezier(.23,1,.32,1)'
          });
        }
        // Flush the new pose before removing the keyboard-only instant override.
        if (instant) {
          cards.forEach(card => card.getBoundingClientRect());
          cancelAnimationFrame(motionReset);
          motionReset = requestAnimationFrame(() => stepRoot.classList.remove('is-instant'));
        }
      }

      function scrollGeometry() {
        const viewportTop = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
        const viewportHeight = scroller ? scroller.clientHeight : window.innerHeight;
        const inset = parseFloat(getComputedStyle(pin).top);
        const top = viewportTop + (Number.isFinite(inset) ? inset : 90);
        const rect = stepRoot.getBoundingClientRect();
        return { top, rect, viewportBottom: viewportTop + viewportHeight,
          travel: Math.max(1, stepRoot.offsetHeight - pin.offsetHeight) };
      }

      function followScroll() {
        scrollFrame = 0;
        if (!scrollEnabled || document.hidden || document.body.classList.contains('modal-open')) return;
        const { top, rect, travel, viewportBottom } = scrollGeometry();
        if (rect.top > viewportBottom || rect.bottom < top) return;
        const progress = Math.max(0, Math.min(1, (top - rect.top) / travel));
        selectStep(Math.min(workflowSteps.length - 1, Math.floor(progress * scrollStops) - 1), false, true);
      }

      function scheduleScroll() {
        if (!scrollFrame && scrollEnabled) scrollFrame = requestAnimationFrame(followScroll);
      }

      function goToStep(index, instant = false) {
        selectStep(index, instant);
        if (!scrollEnabled) return;
        const { top, rect, travel } = scrollGeometry();
        // Jump to the middle of that step's reading interval. No scroll hijacking,
        // smooth-scroll race, or programmatic scrollIntoView inside the preview.
        const currentScroll = scroller ? scroller.scrollTop : window.scrollY;
        (scroller || window).scrollTo({ top: currentScroll + rect.top - top + travel * ((activeIndex + 1.5) / scrollStops), behavior: 'instant' });
      }

      tabs.forEach((tab, index) => tab.addEventListener('click', event => goToStep(index, event.detail === 0)));
      bindArrowKeys(tablist, tabs, tab => goToStep(tabs.indexOf(tab), true));
      cards.forEach((card, index) => card.addEventListener('click', () => {
        if (index === activeIndex) viewScreen(workflowSteps[index].screen);
      }));
      expand.addEventListener('click', () => {
        if (activeIndex >= 0) viewScreen(workflowSteps[activeIndex].screen);
      });

      function configureScroll() {
        resizeFrame = 0;
        scroller = findScroller();
        scrollEnabled = !reducedMotion.matches;
        stepRoot.classList.toggle('is-scroll-ready', scrollEnabled);
        if (scrollEnabled) {
          const viewportHeight = scroller ? scroller.clientHeight : window.innerHeight;
          const nextLayoutSize = stepRoot.clientWidth + ':' + viewportHeight;
          if (nextLayoutSize !== layoutSize) {
            layoutSize = nextLayoutSize;
            measuredPinHeight = 0;
            stepRoot.style.removeProperty('--es-pin-height');
          }
          // Reserve the largest encountered step so a shorter paragraph cannot
          // shrink the scroll range and bounce back across a step boundary.
          const pinHeight = measuredPinHeight = Math.max(measuredPinHeight, Math.ceil(pin.getBoundingClientRect().height));
          // Center the screen stack and narrative together in tall viewports.
          // Keep navigation clearance in compact panes; a taller composition
          // still sticks by its bottom edge so all content remains reachable.
          const centeredTop = Math.max(90, (viewportHeight - pinHeight) / 2);
          const pinTop = Math.min(centeredTop, viewportHeight - pinHeight - 16);
          const travel = Math.max(250, viewportHeight * .6) * scrollStops;
          stepRoot.style.setProperty('--es-pin-top', pinTop + 'px');
          stepRoot.style.setProperty('--es-pin-height', pinHeight + 'px');
          stepRoot.style.setProperty('--es-scroll-travel', travel + 'px');
        } else {
          layoutSize = '';
          measuredPinHeight = 0;
          ['--es-pin-top', '--es-pin-height', '--es-scroll-travel'].forEach(name => stepRoot.style.removeProperty(name));
        }
        scheduleScroll();
      }

      function scheduleResize() {
        if (!resizeFrame) resizeFrame = requestAnimationFrame(configureScroll);
      }
      window.addEventListener('scroll', scheduleScroll, { passive: true });
      document.addEventListener('scroll', scheduleScroll, { passive: true, capture: true });
      window.addEventListener('resize', scheduleResize, { passive: true });
      window.addEventListener('pageshow', scheduleResize);
      document.addEventListener('visibilitychange', scheduleScroll);
      reducedMotion.addEventListener('change', () => {
        if (detailAnimation) detailAnimation.cancel();
        scheduleResize();
      });
      selectStep(-1, true);
      configureScroll();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleResize);
      // Text wrapping, loaded fonts, and resizing an embedded preview can all
      // change the pin height without a window resize.
      if (window.ResizeObserver) new ResizeObserver(scheduleResize).observe(pin);
    }

    const industryRoot = document.querySelector('.es-industries');
    if (industryRoot) {
      const tabs = [...industryRoot.querySelectorAll('[data-es-industry]')];
      const tablist = industryRoot.querySelector('[role="tablist"]');
      const panel = industryRoot.querySelector('#es-industry-panel');
      const title = industryRoot.querySelector('#es-industry-title');
      const copy = industryRoot.querySelector('#es-industry-copy');
      const challenge = industryRoot.querySelector('#es-industry-challenge');
      const capabilities = industryRoot.querySelector('#es-industry-capabilities');
      const flow = industryRoot.querySelector('#es-industry-flow');
      const label = industryRoot.querySelector('#es-industry-label');
      const caption = industryRoot.querySelector('#es-industry-caption');
      const img = industryRoot.querySelector('#es-industry-image');
      const imageWindow = industryRoot.querySelector('#es-industry-open');

      function selectIndustry(button) {
        const scenario = industryScenarios[button.dataset.esIndustry];
        if (!scenario || !screens[scenario.screen]) return;
        tabs.forEach(tab => {
          const selected = tab === button;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
        });
        panel.dataset.updating = 'true';
        panel.setAttribute('aria-labelledby', button.id);
        title.textContent = scenario.title;
        copy.textContent = scenario.copy;
        challenge.textContent = scenario.challenge;
        capabilities.replaceChildren(...scenario.capabilities.map(text => {
          const item = document.createElement('li');
          item.textContent = text;
          return item;
        }));
        flow.replaceChildren(...scenario.flow.map((text, index) => {
          const item = document.createElement('li');
          const number = document.createElement('span');
          number.className = 'es-path-number';
          number.setAttribute('aria-hidden', 'true');
          number.textContent = String(index + 1).padStart(2, '0');
          const label = document.createElement('span');
          label.className = 'es-path-text';
          label.textContent = text;
          item.append(number, label);
          return item;
        }));
        label.textContent = presentation[scenario.screen].title;
        caption.textContent = scenario.caption;
        setImage(img, scenario.screen, screens);
        imageWindow.setAttribute('aria-label', 'Open ' + presentation[scenario.screen].title + ' in full-screen view');
        requestAnimationFrame(() => { panel.dataset.updating = 'false'; });
      }

      tabs.forEach(tab => tab.addEventListener('click', () => selectIndustry(tab)));
      bindArrowKeys(tablist, tabs, selectIndustry);
      industryRoot.querySelectorAll('#es-industry-open, #es-industry-expand').forEach(control => {
        control.addEventListener('click', () => {
          const selected = tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
          const scenario = selected && industryScenarios[selected.dataset.esIndustry];
          if (scenario) viewScreen(scenario.screen);
        });
      });
      const initial = tabs.find(tab => tab.getAttribute('aria-selected') === 'true') || tabs[0];
      if (initial) selectIndustry(initial);
    }
  }

  window.GscErpStory = { init };
})();
