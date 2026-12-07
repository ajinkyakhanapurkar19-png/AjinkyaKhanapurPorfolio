/* Shared brand palette. Changes colour declarations only, never paths, photos, or text. */
(() => {
  'use strict';
  const DEFAULT = '#0171E3';
  function normalize(value) {
    let hex = String(value || '').trim().replace(/^#/, '');
    if (/^[\da-f]{3}$/i.test(hex)) hex = [...hex].map(c => c + c).join('');
    return /^[\da-f]{6}$/i.test(hex) ? '#' + hex.toUpperCase() : null;
  }
  const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
  const mix = (a,b,t) => '#' + rgb(a).map((n,i) => Math.round(n * (1-t) + rgb(b)[i] * t).toString(16).padStart(2,'0')).join('').toUpperCase();
  function luminance(hex) {
    return rgb(hex).map(n => {const s=n/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((n,v,i) => n+v*[.2126,.7152,.0722][i],0);
  }
  function contrast(a,b) {const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
  function palette(value) {
    const brand = normalize(value) || DEFAULT;
    let accent = brand;
    // White button labels and accent text both retain AA contrast on white.
    for (let i=1;contrast(accent,'#F5F5F7')<4.6 && i<=100;i++) accent=mix(brand,'#000000',i/100);
    return {brand,accent,ink:mix(accent,'#1D1D1F',.18),soft:mix(brand,'#FFFFFF',.91),light:mix(brand,'#FFFFFF',.58)};
  }
  const colourTokens = {'#0171e3':'var(--ch-brand-ui)','#86b9ec':'var(--ch-brand-light)'};
  function rewrite(value) {
    // Skip URL/data payloads; numeric entities and SVG IDs are never colour values.
    return value.replace(/url\([^)]*\)|#[\da-f]{6}\b|rgba?\(\s*\d+(?:\s*,\s*\d+){2}(?:\s*,\s*[\d.]+)?\s*\)/gi, token => {
      if (token.startsWith('url(')) return token;
      const lower=token.toLowerCase();
      if (colourTokens[lower]) return colourTokens[lower];
      const nums=lower.match(/^rgba?\((.*)\)$/)?.[1].split(',').map(Number);
      if (!nums) return token;
      const hex='#'+nums.slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('');
      const replacement=colourTokens[hex];
      if (!replacement) return token;
      return nums.length===4?`color-mix(in srgb,${replacement} ${nums[3]*100}%,transparent)`:replacement;
    });
  }
  const colourAttrs=['fill','stroke','stop-color','flood-color','lighting-color','color'];
  function convert(node) {
    if (node.nodeType!==1) return;
    if (node.localName==='style') {
      const next=rewrite(node.textContent);
      if (next!==node.textContent) node.textContent=next;
    }
    if (node.style) for (const property of Array.from(node.style)) {
      if (property.startsWith('--ch-brand-')) continue;
      const old=node.style.getPropertyValue(property),next=rewrite(old);
      if(old!==next) node.style.setProperty(property,next,node.style.getPropertyPriority(property));
    }
    for (const attr of colourAttrs) {
      if (!node.hasAttribute(attr)) continue;
      const old=node.getAttribute(attr),next=rewrite(old);
      if (old!==next) node.setAttribute(attr,next);
    }
  }
  const colourSelector='style,[style],'+colourAttrs.map(a=>'['+a+']').join(',');
  function convertTree(node) {convert(node);node.querySelectorAll?.(colourSelector).forEach(convert);}
  // Native channel screens also read linked CSS, including locally scoped tokens.
  // Updating only inline styles leaves those controls on their original palette.
  function convertSheets(doc) {
    function walk(rules) {
      for (const rule of Array.from(rules || [])) {
        if (rule.style) for (const property of Array.from(rule.style)) {
          if (property.startsWith('--ch-brand-')) continue;
          const old=rule.style.getPropertyValue(property),next=rewrite(old);
          if (old!==next) rule.style.setProperty(property,next,rule.style.getPropertyPriority(property));
        }
        if (rule.cssRules) walk(rule.cssRules);
      }
    }
    for (const sheet of Array.from(doc.styleSheets || [])) {
      try { walk(sheet.cssRules); } catch (_) { /* Unrelated cross-origin sheets stay intact. */ }
    }
  }
  function setTokens(root,p) {
    root.style.setProperty('--ch-brand-ui',p.accent);
    root.style.setProperty('--ch-brand-light',p.light);
    root.style.setProperty('--ch-brand-soft',p.soft);
  }
  const documents=new WeakMap();
  function themeDocument(doc,hex) {
    if (!doc?.documentElement) return;
    setTokens(doc.documentElement,palette(hex));
    if (documents.has(doc)) return;
    convertTree(doc.documentElement);
    convertSheets(doc);
    doc.addEventListener('load',event=>{
      if (event.target.matches?.('link[rel="stylesheet"]')) convertSheets(doc);
    },true);
    const observer=new MutationObserver(records => records.forEach(record => {
      if (record.type==='attributes') convert(record.target);
      else if (record.target.localName==='style') convert(record.target);
      else record.addedNodes.forEach(convertTree);
    }));
    observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['style',...colourAttrs]});
    documents.set(doc,observer);
  }
  const compiled=new Map();
  const embeddedIcons=new Map();
  function themeEmbeddedIcons(markup,p){
    return markup.replace(/src="data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)"/g,(attribute,encoded)=>{
      const key=encoded+'|'+p.accent+'|'+p.light;
      if(embeddedIcons.has(key))return embeddedIcons.get(key);
      try{
        const source=new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
        if(!/#0171e3|#86b9ec|rgba?\(\s*1\s*,\s*113\s*,\s*227\b/i.test(source))return attribute;
        const svg=new DOMParser().parseFromString(source,'image/svg+xml');
        if(svg.querySelector('parsererror'))return attribute;
        convertTree(svg.documentElement);
        const style=svg.createElementNS('http://www.w3.org/2000/svg','style');
        style.textContent=':root{--ch-brand-ui:'+p.accent+';--ch-brand-light:'+p.light+';--ch-brand-soft:'+p.soft+'}';
        svg.documentElement.append(style);
        const bytes=new TextEncoder().encode(new XMLSerializer().serializeToString(svg));
        const result='src="data:image/svg+xml;base64,'+btoa(Array.from(bytes,n=>String.fromCharCode(n)).join(''))+'"';
        if(embeddedIcons.size>512)embeddedIcons.clear();
        embeddedIcons.set(key,result);return result;
      }catch(_){return attribute;}
    });
  }
  async function template(url) {
    if (!compiled.has(url)) compiled.set(url,(async () => {
      const response=await fetch(url);
      if (!response.ok) throw new Error('Product preview unavailable');
      const svg=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
      if (svg.querySelector('parsererror') || svg.documentElement.localName!=='svg') throw new Error('Invalid product preview');
      convertTree(svg.documentElement);
      const style=svg.createElementNS('http://www.w3.org/2000/svg','style');
      style.textContent=':root{__CONTENT_HUB_BRAND_TOKENS__}';
      svg.documentElement.append(style);
      return new XMLSerializer().serializeToString(svg);
    })().catch(error=>{compiled.delete(url);throw error;}));
    return compiled.get(url);
  }
  const imageStates=new WeakMap(),images=new Set();
  let selected=DEFAULT,flushTimer=0;
  function isProductSVG(src) {return /\/content-hub-ui\/(?:blue-theme|channels\/icons|current\/assets)\/[^?#]+\.svg(?:[?#]|$)/i.test(src);}
  async function themeImage(img) {
    let state=imageStates.get(img);
    const src=img.getAttribute('src')||'';
    if (!state || (src!==state.output && src!==state.source)) {
      if (!isProductSVG(src)) return;
      if (state?.output) URL.revokeObjectURL(state.output);
      state={source:src,output:null,version:0};imageStates.set(img,state);images.add(img);
    }
    if (state.hex===selected) return;
    const version=++state.version,hex=selected;
    try {
      const markup=await template(new URL(state.source,document.baseURI).href);
      if (state.version!==version || imageStates.get(img)!==state || !img.isConnected) return;
      const p=palette(hex),themed=themeEmbeddedIcons(markup,p),blob=new Blob([themed.replace('__CONTENT_HUB_BRAND_TOKENS__',`--ch-brand-ui:${p.accent};--ch-brand-light:${p.light};--ch-brand-soft:${p.soft};`)],{type:'image/svg+xml'});
      const output=URL.createObjectURL(blob),previous=state.output;
      state.output=output;state.hex=hex;img.setAttribute('src',output);
      if (previous) URL.revokeObjectURL(previous);
      img.removeAttribute('data-brand-error');
    } catch (_) {img.dataset.brandError='true';/* Keep the original loaded image. */}
  }
  let imageObserver;
  function observeImages(root) {
    const collect=node=>{if(node.nodeType!==1)return;if(node.matches('img'))themeImage(node);node.querySelectorAll('img').forEach(themeImage);};
    collect(root);
    if (imageObserver) return;
    imageObserver=new MutationObserver(records=>records.forEach(record=>{
      if(record.type==='attributes') themeImage(record.target);
      else record.addedNodes.forEach(collect);
    }));
    imageObserver.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  }
  function updateImages(hex) {
    selected=normalize(hex)||DEFAULT;
    clearTimeout(flushTimer);
    flushTimer=setTimeout(()=>images.forEach(img=>{
      if(img.isConnected)themeImage(img);
      else {const state=imageStates.get(img);if(state?.output)URL.revokeObjectURL(state.output);images.delete(img);imageStates.delete(img);}
    }),70);
  }
  function sourceOf(img) {return imageStates.get(img)?.source||img?.getAttribute('src');}
  window.ContentHubBrandCore={DEFAULT,normalize,palette,contrast,rewrite,themeDocument,observeImages,updateImages,sourceOf};
})();
