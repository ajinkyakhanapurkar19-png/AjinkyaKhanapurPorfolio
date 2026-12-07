/* Communicate with isolated product frames without reading their document or globals. */
(() => {
  'use strict';
  const clients = new Map();
  function connect(frame) {
    if (clients.has(frame)) return clients.get(frame);
    let ready = false, timer = 0;
    const client = {
      get ready() { return ready; },
      send(action, value) {
        // An isolated preview has an opaque origin. Validate the sender on receipt.
        frame.contentWindow?.postMessage({type:'content-hub:preview-command', action, value}, '*');
      },
      start() {
        ready = false;
        delete frame.dataset.ready;
        clearTimeout(timer);
        client.send('connect');
        timer = setTimeout(() => {
          if (!ready && frame.isConnected) frame.dispatchEvent(new CustomEvent('content-hub:preview-error'));
        }, 12000);
      },
      receive(data) {
        if (data.type === 'content-hub:preview-ready') {
          ready = true;
          clearTimeout(timer);
          frame.dataset.ready = 'true';
          frame.dispatchEvent(new CustomEvent('content-hub:preview-ready', {detail:data}));
        } else if (data.type === 'content-hub:channel' && typeof data.key === 'string') {
          frame.dispatchEvent(new CustomEvent('content-hub:channel', {detail:data}));
        } else if (data.type === 'content-hub:preview-error') {
          clearTimeout(timer);
          frame.dispatchEvent(new CustomEvent('content-hub:preview-error', {detail:data}));
        }
      },
      dispose() { clearTimeout(timer); clients.delete(frame); }
    };
    clients.set(frame, client);
    frame.addEventListener('load', client.start);
    client.start();
    return client;
  }
  window.addEventListener('message', event => {
    if (!event.data || typeof event.data !== 'object') return;
    for (const [frame, client] of clients) {
      if (!frame.isConnected) { client.dispose(); continue; }
      if (event.source !== frame.contentWindow) continue;
      const expectedOrigin = new URL(frame.src, document.baseURI).origin;
      if (event.origin !== 'null' && event.origin !== expectedOrigin) return;
      client.receive(event.data);
      return;
    }
  });
  window.ContentHubPreviewClient = {connect};
})();
