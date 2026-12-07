/* Bento cards reuse the native product renderer and isolated-frame protocol. */
(() => {
  'use strict';
  const dialog = document.getElementById('bento-preview');
  if (!dialog) return;
  const image = document.getElementById('bento-preview-image');
  const title = document.getElementById('bento-preview-title');
  const zoom = document.getElementById('bento-preview-zoom');
  const close = document.getElementById('bento-preview-close');
  const scroller = dialog.querySelector('.bento-preview-scroll');
  const media = dialog.querySelector('.bento-preview-media');
  const notice = document.getElementById('bento-preview-loading');
  const retry = notice.querySelector('button');
  const previews = {
    'command-center': { title: 'Command Center', screen: 'hero' },
    'campaign-workspace': { title: 'Campaign workspace', screen: 'workspace' },
    'document-editor': { title: 'Document editor', screen: 'docs' },
    'content-board': { title: 'Content pipeline', screen: 'board' },
    'review-inbox': { title: 'Review inbox', screen: 'reviews' },
    analytics: { title: 'Analytics · illustrative workspace data', screen: 'analytics' },
    verticals: { title: 'Verticals', screen: 'verticals' }
  };
  const frames = new Map();
  let trigger = null, active = null, previousOverflow = null;
  const client = frame => window.ContentHubPreviewClient.connect(frame);
  function status(message, failed = false) {
    dialog.classList.toggle('has-preview-error', failed);
    notice.querySelector('span').textContent = message;
    retry.hidden = !failed;
    notice.hidden = false;
  }
  function ready(frame) {
    if (active !== frame || !client(frame).ready) return;
    frame.dataset.ready = 'true';
    dialog.classList.remove('has-preview-error');
    notice.hidden = true;
    client(frame).send('brand', window.ContentHubBrand?.current || '#0171E3');
    client(frame).send('actual', zoom.getAttribute('aria-pressed') === 'true');
  }
  function frameFor(name) {
    if (frames.has(name)) return frames.get(name);
    const config = previews[name];
    const frame = document.createElement('iframe');
    frame.className = 'bento-live-frame';
    frame.title = 'Content Hub · ' + config.title;
    frame.hidden = true;
    frame.src = 'content-hub-ui-preview.html?screen=' + encodeURIComponent(config.screen) + '&interaction=cards&fit=width&v=20261026';
    frame.addEventListener('content-hub:preview-ready', () => ready(frame));
    frame.addEventListener('content-hub:preview-error', () => {
      if (active !== frame) return;
      delete frame.dataset.ready;
      status('The interactive view could not load. The dashboard is still available below.', true);
    });
    media.append(frame);
    frames.set(name, frame);
    client(frame);
    return frame;
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-bento-preview],[data-preview-target]');
    if (!button) return;
    const name = button.dataset.bentoPreview;
    const source = button.dataset.previewTarget ? document.querySelector(button.dataset.previewTarget) : null;
    const config = previews[name];
    if (!config && !source) return;
    trigger = button;
    frames.forEach(frame => { frame.hidden = true; });
    active = null;
    title.textContent = source ? button.dataset.previewTitle : config.title;
    image.alt = source ? source.alt : 'Content Hub ' + config.title;
    image.src = source
      ? (window.ContentHubBrand?.sourceOf(source) || source.getAttribute('src'))
      : 'assets/content-hub-ui/blue-theme/' + name + '.svg?v=20261026';
    scroller.classList.remove('is-actual');
    zoom.setAttribute('aria-pressed', 'false');
    zoom.textContent = config ? '100% zoom' : 'Actual size';
    dialog.classList.remove('has-preview-error');
    dialog.classList.toggle('is-live', !!config);
    notice.hidden = true;
    if (config) {
      active = frameFor(name);
      active.hidden = false;
      status('Opening ' + config.title + '…');
    }
    if (previousOverflow === null) {
      previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    dialog.showModal();
    scroller.scrollTop = 0;
    scroller.scrollLeft = 0;
    if (active) ready(active);
    close.focus({preventScroll:true});
  });
  retry.addEventListener('click', () => {
    if (!active) return;
    status('Opening workspace…');
    active.src = active.src;
    client(active).start();
  });
  zoom.addEventListener('click', () => {
    const actual = zoom.getAttribute('aria-pressed') !== 'true';
    zoom.setAttribute('aria-pressed', String(actual));
    zoom.textContent = actual ? (active ? 'Fit width' : 'Fit to window') : (active ? '100% zoom' : 'Actual size');
    scroller.classList.toggle('is-actual', actual && !active);
    if (active) client(active).send('actual', actual);
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  // Keep mounted frames so review decisions survive closing and reopening.
  dialog.addEventListener('close', () => {
    frames.forEach(frame => { frame.hidden = true; });
    active = null;
    if (previousOverflow !== null) {
      document.documentElement.style.overflow = previousOverflow;
      previousOverflow = null;
    }
    notice.hidden = true;
    trigger?.focus({preventScroll:true});
  });
  window.addEventListener('message', event => {
    if (!active || event.source !== active.contentWindow) return;
    const origin = new URL(active.src, document.baseURI).origin;
    if (event.origin !== 'null' && event.origin !== origin) return;
    if (event.data?.type === 'content-hub:close-preview' && dialog.open) dialog.close();
  });
})();
