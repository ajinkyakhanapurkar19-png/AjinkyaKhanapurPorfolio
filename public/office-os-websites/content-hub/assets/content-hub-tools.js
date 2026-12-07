/* Show the selected workflow's entire app stack. Each real window has an
   exposed title bar and content strip; no separate logo selector is needed. */
(() => {
  'use strict';
  const root = document.getElementById('tool-takeover');
  const panel = document.getElementById('tool-suite-panel');
  if (!root || !panel) return;
  const stack = document.getElementById('takeover-windows');
  const windows = [...stack.querySelectorAll('.takeover-window')];
  const label = document.getElementById('stack-context-label');
  const counter = document.getElementById('stack-position');
  const total = document.getElementById('stack-total');
  const announcement = document.getElementById('tool-suite-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // App order drives both the stack and the counter; the first app opens in front.
  const groups = [
    {name:'Campaign planning',apps:['googledocs','googlesheets','googlecalendar','notion','asana','airtable']},
    {name:'Content creation',apps:['figma','googledocs','canva','googledrive','miro','notion']},
    {name:'Work coordination',apps:['asana','trello','slack','clickup','googlecalendar','airtable']},
    {name:'Reviews & approvals',apps:['slack','gmail','figma','dropbox','grammarly','box']},
    {name:'Reporting & learning',apps:['googleanalytics','monday','googlesheets','confluence','airtable','notion']}
  ];
  let index = 0;
  let current = null;
  let activeWindows = [];

  function showApp(app, animate = false) {
    const selected = activeWindows.find(window => window.dataset.app === app);
    if (!selected) return;
    // CSS transitions retarget immediately on fast pointer selection. Keyboard
    // and reduced-motion changes commit without any animated intermediate state.
    stack.classList.toggle('is-instant', !animate || reduced.matches);
    current = selected;
    const order = [...activeWindows.filter(window => window !== selected), selected];
    stack.style.setProperty('--stack-layers', String(order.length - 1));
    windows.forEach(window => {
      const position = order.indexOf(window);
      const visible = position >= 0;
      const depth = visible ? order.length - 1 - position : 0;
      window.hidden = !visible;
      window.inert = !visible;
      window.style.setProperty('--layer', String(Math.max(0, position)));
      window.style.setProperty('--depth', String(depth));
      window.style.zIndex = String(visible ? position + 1 : 0);
      window.dataset.depth = String(depth);
      window.classList.toggle('is-front', window === selected);
      const header = window.querySelector('.takeover-window-head');
      header.setAttribute('aria-pressed', String(window === selected));
      // Every exposed title bar is reachable with Tab as well as the arrows.
      header.tabIndex = visible ? 0 : -1;
      const body = window.querySelector('.takeover-window-body');
      body.inert = window !== selected;
      body.tabIndex = window === selected ? 0 : -1;
      body.setAttribute('role', 'region');
      body.setAttribute('aria-label', header.querySelector('img + span').textContent + ' preview');
    });
    if (stack.classList.contains('is-instant')) void stack.offsetWidth;
    const position = activeWindows.indexOf(selected) + 1;
    counter.textContent = String(position).padStart(2, '0');
    total.textContent = `${activeWindows.length} apps`;
    const name = selected.querySelector('.takeover-window-head > img + span').textContent;
    announcement.textContent = `${groups[index].name}: ${activeWindows.length} app windows. ${name} in front. Select any window title to inspect it.`;
  }

  function selectGroup(value, animate = false) {
    const next = Number(value);
    if (!Number.isInteger(next) || !groups[next]) return;
    index = next;
    label.textContent = groups[index].name;
    activeWindows = groups[index].apps.map(app => windows.find(window => window.dataset.app === app)).filter(Boolean);
    stack.setAttribute('aria-label', `${groups[index].name} app stack`);
    showApp(activeWindows[0].dataset.app, animate);
  }

  function chooseApp(window, animate) {
    if (!activeWindows.includes(window)) return;
    showApp(window.dataset.app, animate);
  }

  windows.forEach(window => {
    window.querySelector('.takeover-window-head').addEventListener('click', event => {
      chooseApp(window, event.detail > 0);
    });
  });
  root.querySelectorAll('[data-stack-step]').forEach(button => {
    button.addEventListener('click', event => {
      const next = (activeWindows.indexOf(current) + Number(button.dataset.stackStep) + activeWindows.length) % activeWindows.length;
      chooseApp(activeWindows[next], event.detail > 0);
    });
  });
  stack.addEventListener('keydown', event => {
    if (!event.target.matches('.takeover-window-head') || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const focused = activeWindows.indexOf(event.target.closest('.takeover-window'));
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? activeWindows.length - 1 : (focused + (event.key === 'ArrowRight' ? 1 : -1) + activeWindows.length) % activeWindows.length;
    chooseApp(activeWindows[next], false);
    activeWindows[next].querySelector('.takeover-window-head').focus({preventScroll:true});
  });
  document.addEventListener('content-hub:suite-change', event => selectGroup(event.detail?.index, event.detail?.animate === true));
  reduced.addEventListener('change', () => { if (reduced.matches) stack.classList.add('is-instant'); });
  selectGroup(panel.dataset.suiteIndex || 0);
})();
