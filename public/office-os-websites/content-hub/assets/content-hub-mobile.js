/* Adapt the existing controls instead of creating a second campaign state. */
(() => {
  'use strict';
  const compact = matchMedia('(max-width:820px)');
  const hero = document.querySelector('.hero');
  const sticky = hero.querySelector('.hero-sticky');
  const scene = document.createElement('div');
  scene.className = 'mobile-hero-scene';
  const message = hero.querySelector('.device-message');
  const messageHome = document.createComment('Original desktop message position');
  message.before(messageHome);
  const disclosures = [];
  const selectors = [];

  function disclosure(nodes, label) {
    const elements = nodes.filter(Boolean);
    if (!elements.length) return;
    const detail = document.createElement('details');
    detail.className = 'mobile-disclosure';
    const summary = document.createElement('summary');
    summary.textContent = label;
    detail.append(summary);
    elements[0].before(detail);
    elements.forEach(element => detail.append(element));
    disclosures.push(detail);
  }

  function selector(listSelector, buttonSelector, label, id) {
    const list = document.querySelector(listSelector);
    if (!list) return;
    const buttons = [...list.querySelectorAll(buttonSelector)];
    if (!buttons.length) return;
    const field = document.createElement('div');
    field.className = 'mobile-switcher';
    const title = document.createElement('label');
    title.htmlFor = id;
    title.textContent = label;
    const select = document.createElement('select');
    select.id = id;
    buttons.forEach((button, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = button.textContent.replace(/^\s*\d{2}\s*/, '').trim();
      select.append(option);
    });
    field.append(title, select);
    list.before(field);
    list.classList.add('mobile-enhanced');
    function sync() {
      const index = buttons.findIndex(button => button.getAttribute('aria-selected') === 'true' || button.getAttribute('aria-pressed') === 'true');
      if (index >= 0) select.value = String(index);
    }
    select.addEventListener('change', () => buttons[Number(select.value)]?.click());
    new MutationObserver(sync).observe(list, {subtree:true, attributes:true, attributeFilter:['aria-selected','aria-pressed']});
    sync();
    selectors.push({list,select,buttons});
  }

  selector('.tool-suite-tabs', '[data-suite]', 'Explore a capability', 'mobile-capability');
  selector('.workflow-track', '[data-stage]', 'Explore the campaign', 'mobile-campaign-stage');
  selector('.ai-journey-tabs', '[data-ai-step]', 'Explore AI assistance', 'mobile-ai-stage');
  selector('#workspace-tabs', '[data-area]', 'Explore the workspace', 'mobile-workspace');
  selector('.channel-tabs', '[data-channel]', 'Choose a channel', 'mobile-channel');

  disclosure([document.querySelector('.tool-outcomes-label'), document.getElementById('tool-outcomes')], 'What stays connected');
  disclosure([document.getElementById('workflow-details')], 'Campaign details');
  disclosure([document.getElementById('ai-step-points'), document.getElementById('ai-step-key')], 'Context and controls');
  disclosure([document.querySelector('.comparison .disconnected ul')], 'See the disconnected workflow');
  document.querySelectorAll('.footer-col').forEach(column => {
    disclosure([...column.children].filter(node => node.tagName !== 'H4'), column.querySelector('h4').textContent);
  });

  function previewButton(parent, selector, title, className = 'mobile-preview-action') {
    if (!parent) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.previewTarget = selector;
    button.dataset.previewTitle = title;
    button.textContent = 'View full dashboard ↗';
    button.setAttribute('aria-haspopup','dialog');
    parent.append(button);
  }
  previewButton(message, '.hero-dashboard-image', 'Campaigns', 'mobile-hero-preview');
  previewButton(document.querySelector('.workflow-product'), '#workflow-view .figma-ui-frame img', 'Campaign journey');
  previewButton(document.querySelector('.ai-journey-demo'), '#ai-demo-image', 'AI workspace');
  previewButton(document.querySelector('#insights .container'), '#insights-view .figma-ui-frame img', 'Analytics · illustrative workspace data');

  function layout() {
    if (compact.matches) {
      if (!scene.isConnected) {sticky.before(scene);scene.append(sticky);}
      scene.after(message);
    } else {
      messageHome.after(message);
      if (scene.isConnected) {scene.before(sticky);scene.remove();}
    }
    disclosures.forEach(detail => {detail.open = !compact.matches;});
    // A section reached by keyboard must retain focus when its navigation changes shape.
    const focused = document.activeElement;
    selectors.forEach(({select,buttons}) => {
      if (compact.matches && buttons.includes(focused)) select.focus({preventScroll:true});
      else if (!compact.matches && focused === select) buttons[Number(select.value)]?.focus({preventScroll:true});
    });
    syncHeroInset();
  }
  function syncHeroInset() {
    if (compact.matches) sticky.style.setProperty('--mobile-hero-top', `${document.querySelector('.topnav').offsetHeight}px`);
    else sticky.style.removeProperty('--mobile-hero-top');
    document.dispatchEvent(new Event('content-hub:hero-layout'));
  }
  // Safe-area and landscape changes must not slide the device underneath navigation.
  if ('ResizeObserver' in window) new ResizeObserver(syncHeroInset).observe(document.querySelector('.topnav'));
  compact.addEventListener('change', layout);
  layout();

  const nav = document.getElementById('main-nav');
  const toggle = document.getElementById('menu-toggle');
  function closeMenu(restoreFocus = false) {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','Open navigation');
    if (restoreFocus) toggle.focus({preventScroll:true});
  }
  toggle.addEventListener('click', () => toggle.setAttribute('aria-label', toggle.getAttribute('aria-expanded') === 'true' ? 'Close navigation' : 'Open navigation'));
  nav.addEventListener('click', event => {if (event.target.closest('a,button')) closeMenu();});
  document.addEventListener('click', event => {
    if (nav.classList.contains('open') && !event.target.closest('.topnav')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {event.preventDefault();closeMenu(true);}
  });
})();
