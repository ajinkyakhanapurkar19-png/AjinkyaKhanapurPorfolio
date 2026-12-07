/* Small interactions on source components, scoped to the three bento full views. */
(() => {
  'use strict';
  if (new URLSearchParams(location.search).get('interaction') !== 'cards') return;
  const host = document.getElementById('channel-source');
  const ui = window.ContentHubUI;
  if (!host || !ui) return;
  const text = node => (node?.textContent || '').replace(/\s+/g, ' ').trim();
  const node = (root, id) => root.querySelector('[data-node-id="' + id + '"],[data-legacy-node-id="'+id+'"]');
  const style = document.createElement('style');
  style.textContent = `
    [data-chart-detail]{cursor:pointer;outline-offset:4px}
    [data-chart-detail]:is(:hover,:focus-visible,[aria-pressed=true]){outline:2px solid var(--brand-ink,#004a99)}
    [data-card-go]{cursor:pointer;border-radius:4px}
    [data-card-go]:focus-visible{outline:2px solid var(--brand-ink,#004a99);outline-offset:3px}
    .card-chart-tooltip{position:fixed;z-index:100;pointer-events:none;max-width:260px;padding:9px 12px;border:1px solid var(--brand-light,#d8e8fc);border-radius:8px;background:#fff;color:#1D1D1F;font:13px/1.5 Inter,system-ui,sans-serif;box-shadow:0 4px 16px #1d1d1f18}
    .card-chart-tooltip[hidden]{display:none}
    [data-card-muted=true]{opacity:.2}
  `;
  document.head.append(style);
  const tooltip = document.createElement('div');
  tooltip.id = 'card-chart-tooltip';
  tooltip.className = 'card-chart-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  document.body.append(tooltip);
  let selectedBar = null, lastRoot = null;
  function hideTooltip() {
    tooltip.hidden = true;
    if (selectedBar) selectedBar.setAttribute('aria-pressed', 'false');
    selectedBar = null;
  }
  function showTooltip(bar) {
    tooltip.textContent = bar.dataset.chartDetail;
    tooltip.hidden = false;
    const rect = bar.getBoundingClientRect();
    tooltip.style.left = Math.max(8, Math.min(rect.left, innerWidth - tooltip.offsetWidth - 8)) + 'px';
    tooltip.style.top = Math.max(8, Math.min(rect.top - tooltip.offsetHeight - 8, innerHeight - tooltip.offsetHeight - 8)) + 'px';
  }
  function chartBar(bar, label) {
    if (!bar) return;
    bar.dataset.chartDetail = label;
    bar.tabIndex = 0;
    bar.setAttribute('role', 'button');
    bar.setAttribute('aria-label', label);
    bar.setAttribute('aria-pressed', 'false');
    bar.setAttribute('aria-describedby', tooltip.id);
  }
  function enhance() {
    hideTooltip();
    const root = host.querySelector('.fui-root');
    if (!root) return;
    lastRoot = root;
    if (host.dataset.screen === 'hero') {
      // These source text links previously looked actionable but had no handlers.
      const links={'My work →':'my-work','Review inbox →':'reviews','Calendar →':'calendar','Pipeline →':'board','Open review':'review-decision'};
      root.querySelectorAll('p').forEach(element=>{
        const route=links[text(element)];if(!route)return;
        element.dataset.cardGo=route;element.tabIndex=0;element.setAttribute('role','link');
      });
    }
    if (host.dataset.screen === 'analytics') {
      // Read the values already supplied by Figma; no simulated new results.
      const groups = [
        {first:16008, step:4, bar:3, count:4, unit:'median time'},
        {first:16028, step:5, bar:3, count:4, unit:'published / active'},
        {first:16051, step:4, bar:2, value:3, count:4, unit:'items'}
      ];
      groups.forEach(group => {
        for (let i = 0; i < group.count; i++) {
          const id = group.first + i * group.step;
          const label = text(node(root, '222:' + id));
          const value = text(node(root, '222:' + (id + (group.value || 1))));
          chartBar(node(root, '222:' + (id + group.bar)), label + ' · ' + value + ' ' + group.unit);
        }
      });
      const twelve = root.querySelector('[data-fui-action="12 weeks"]');
      if (twelve) { twelve.disabled = true; twelve.title = 'This source preview includes eight weeks of data.'; }
      setPeriod(root, 8);
    }
  }
  function setPeriod(root, weeks) {
    root.querySelectorAll('[data-fui-action$="weeks"]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.fuiAction === weeks + ' weeks')));
    for (let i = 0; i < 8; i++) {
      const bar = node(root, '222:' + (15989 + i * 2));
      const label = node(root, '222:' + (15990 + i * 2));
      [bar, label].forEach(element => { if (element) element.dataset.cardMuted = String(weeks === 4 && i < 4); });
    }
    const subtitle = node(root, '222:15988');
    if (subtitle) subtitle.textContent = weeks === 4 ? 'Latest 4 weeks highlighted · workspace sample' : 'Items reaching Final per week · workspace sample';
  }
  const mount = ui.mount;
  ui.mount = function(...args) { const result = mount.apply(this, args); if (args[0] === host) enhance(); return result; };
  // Some original controls navigate through their renderer's private mount.
  // Reconnect only when that renderer replaces the root, never on every edit.
  new MutationObserver(() => {
    if (host.querySelector('.fui-root') === lastRoot) return;
    enhance();
    window.ContentHubPreview.fit();
    parent.postMessage({type:'content-hub:preview-ready', screen:host.dataset.screen}, '*');
  }).observe(host, {childList:true});
  document.addEventListener('click', event => {
    const navigation = event.target.closest('[data-fui-go]');
    if (navigation?.closest('.fui-host') === host) {
      event.preventDefault();
      event.stopImmediatePropagation();
      ui.mount(host, navigation.dataset.fuiGo, {shell:'full'});
      return;
    }
    const link = event.target.closest('[data-card-go]');
    if (link) { event.preventDefault(); ui.mount(host, link.dataset.cardGo, {shell:'full'}); return; }
    const period = event.target.closest('[data-fui-action$="weeks"]');
    if (period && host.dataset.screen === 'analytics') {
      event.stopImmediatePropagation();
      if (!period.disabled) setPeriod(host.querySelector('.fui-root'), parseInt(period.dataset.fuiAction, 10));
      return;
    }
    const bar = event.target.closest('[data-chart-detail]');
    if (bar) {
      const wasSelected = selectedBar === bar;
      hideTooltip();
      if (!wasSelected) { selectedBar = bar; bar.setAttribute('aria-pressed', 'true'); showTooltip(bar); }
    } else hideTooltip();
  }, true);
  document.addEventListener('pointerover', event => { const bar = event.target.closest('[data-chart-detail]'); if (bar && !selectedBar) showTooltip(bar); });
  document.addEventListener('pointerout', event => { if (event.target.closest('[data-chart-detail]') && !selectedBar) tooltip.hidden = true; });
  document.addEventListener('focusin', event => { if (event.target.matches('[data-chart-detail]')) showTooltip(event.target); });
  document.addEventListener('focusout', event => { if (event.target.matches('[data-chart-detail]') && !selectedBar) tooltip.hidden = true; });
  document.addEventListener('keydown', event => {
    const control = event.target.closest('[data-chart-detail],[data-card-go]');
    if (control && ['Enter', ' '].includes(event.key)) { event.preventDefault(); control.click(); }
    if (event.key !== 'Escape') return;
    if (!tooltip.hidden) { hideTooltip(); event.stopImmediatePropagation(); return; }
    if (document.querySelector('.fui-menu')) return;
    parent.postMessage({type:'content-hub:close-preview'}, '*');
  }, true);
  window.addEventListener('resize', hideTooltip);
  host.addEventListener('scroll', hideTooltip, true);
  enhance();
})();
