/* One brand palette for the marketing page, shadow previews and original app frames. */
(() => {
  'use strict';
  if (window.GSCCompetitorBrand) return;
  const DEFAULT = '#542B38';
  const STORE = 'gsc-ca:brand-colour:v1:' + new URL('.', document.baseURI).pathname;
  const normalize = value => {
    let hex = String(value || '').trim().replace(/^#/, '');
    if (/^[\da-f]{3}$/i.test(hex)) hex = [...hex].map(c => c + c).join('');
    return /^[\da-f]{6}$/i.test(hex) ? '#' + hex.toUpperCase() : null;
  };
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((n, i) => Math.round(n * (1-t) + rgb(b)[i] * t).toString(16).padStart(2, '0')).join('').toUpperCase();
  const luminance = hex => rgb(hex).map(n => {
    const s = n / 255;
    return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
  }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
  function palette(hex) {
    let primary = hex;
    // Source buttons use white glyphs and text: keep their accent readable.
    for (let i = 1; contrast(primary, '#FFFFFF') < 4.8 && i <= 100; i++) primary = mix(hex, '#000000', i / 100);
    return {
      '--brand-colour': hex,
      '--primary': primary,
      '--accent': primary,
      '--deep': primary,
      '--rose': hex === DEFAULT ? '#A65D70' : mix(primary, '#FFFFFF', .28),
      '--soft-rose': hex === DEFAULT ? '#EADDE0' : mix(hex, '#FFFFFF', .84),
      '--on-primary': '#FFFFFF'
    };
  }
  let current = DEFAULT, tokens = palette(DEFAULT), announceTimer;
  const setTokens = root => Object.entries(tokens).forEach(([key, value]) => root.style.setProperty(key, value));
  function syncFrame(frame) {
    try {
      if (frame.contentWindow?.GSCCompetitorBrand) frame.contentWindow.GSCCompetitorBrand.apply(current, {persist:false, announce:false});
      else if (frame.contentDocument?.documentElement) setTokens(frame.contentDocument.documentElement);
    } catch (_) { /* Only local product frames belong to this palette. */ }
  }
  function apply(value, {persist=true, announce=true, syncInput=true}={}) {
    const hex = normalize(value);
    if (!hex) return false;
    current = hex; tokens = palette(hex); setTokens(document.documentElement);
    document.querySelectorAll('iframe').forEach(syncFrame);
    const picker = document.getElementById('brand-picker'), input = document.getElementById('brand-hex');
    if (picker) picker.value = hex;
    if (input) {
      if (syncInput) input.value = hex;
      input.removeAttribute('aria-invalid');
      document.getElementById('brand-error').hidden = true;
    }
    if (persist) { try { localStorage.setItem(STORE, hex); } catch (_) {} }
    clearTimeout(announceTimer);
    if (announce && input) announceTimer = setTimeout(() => {
      document.getElementById('brand-status').textContent = 'Colour '+hex+' applied to the page and product previews. Accessible shades keep text readable.';
    }, 200);
    return true;
  }
  window.GSCCompetitorBrand = {apply, normalize, palette, get current(){return current;}};
  let saved;
  try { saved = localStorage.getItem(STORE); } catch (_) {}
  // Parent state still works when browser storage is unavailable.
  try { if (window.parent !== window) saved = window.parent.GSCCompetitorBrand?.current || saved; } catch (_) {}
  apply(normalize(saved) || DEFAULT, {persist:false, announce:false});
  document.addEventListener('load', event => {
    if (event.target instanceof HTMLIFrameElement) syncFrame(event.target);
  }, true);
  window.addEventListener('storage', event => {
    if (event.key === STORE || event.key === null) apply(normalize(event.newValue) || DEFAULT, {persist:false, announce:false});
  });
  function bind() {
    const form = document.getElementById('brand-form');
    if (!form) return;
    const picker = document.getElementById('brand-picker'), input = document.getElementById('brand-hex');
    const error = document.getElementById('brand-error');
    function commit() {
      if (!apply(input.value)) { input.setAttribute('aria-invalid','true'); error.hidden = false; }
    }
    form.addEventListener('submit', event => { event.preventDefault(); commit(); });
    input.addEventListener('input', event => {
      if (event.isComposing) return;
      if (/^#?[\da-f]{6}$/i.test(input.value.trim())) apply(input.value, {syncInput:false});
      else { input.removeAttribute('aria-invalid'); error.hidden = true; }
    });
    input.addEventListener('change', commit);
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape') { input.value = current; input.removeAttribute('aria-invalid'); error.hidden = true; }
    });
    picker.addEventListener('input', () => apply(picker.value));
    document.getElementById('brand-reset').addEventListener('click', () => {
      apply(DEFAULT, {persist:false});
      try { localStorage.removeItem(STORE); } catch (_) {}
    });
    apply(current, {persist:false, announce:false});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, {once:true});
  else bind();
})();
