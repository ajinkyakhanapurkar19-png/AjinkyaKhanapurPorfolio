/* Shared ERP palette. The original exports stay untouched; the existing image
   elements receive cached, colour-themed previews, preserving every crop and zoom. */
(() => {
  'use strict';
  const form = document.getElementById('erp-brand-form');
  if (!form) return;
  const picker = document.getElementById('erp-brand-picker');
  const input = document.getElementById('erp-brand-hex');
  const error = document.getElementById('erp-brand-error');
  const status = document.getElementById('erp-brand-status');
  const DEFAULT = '#B8D94E', PRIMARY = '#242725';
  // A new palette revision takes precedence over the previous blue default.
  const STORE = 'gsc-erp:colour:lime-v1:' + location.pathname;
  const previews = new Map(), sources = new Map();
  let current = DEFAULT, revision = 0, paintTimer, announceTimer;
  const normalize = value => {
    let hex = String(value || '').trim().replace(/^#/, '');
    if (/^[\da-f]{3}$/i.test(hex)) hex = [...hex].map(c => c + c).join('');
    return /^[\da-f]{6}$/i.test(hex) ? '#' + hex.toUpperCase() : null;
  };
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const hexOf = channels => '#' + channels.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mix = (a, b, t) => hexOf(rgb(a).map((n, i) => n * (1 - t) + rgb(b)[i] * t));
  const luminance = hex => rgb(hex).map(n => { const s = n / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
  function palette(hex) {
    let accent = hex;
    for (let i = 1; contrast(accent, '#F7F8F3') < 4.8 && i <= 100; i++) accent = mix(hex, '#000000', i / 100);
    const onBrand = contrast(hex, PRIMARY) >= 4.5 ? PRIMARY : contrast(hex, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#000000';
    return {brand: hex, accent, soft: hex === DEFAULT ? '#E8EDDA' : mix(hex, '#FFFFFF', .86), onBrand, ink: hex === DEFAULT ? PRIMARY : accent};
  }

  // Match only known source-brand colours. Red/amber/blue status information,
  // portraits, logos and the content of the original interface are preserved.
  const tokens = [[38, 89, 74], [47, 93, 82], [63, 123, 107]];
  const brandMask = new Map();
  tokens.forEach((token, index) => {
    for (let r = -5; r <= 5; r++) for (let g = -5; g <= 5; g++) for (let b = -5; b <= 5; b++) {
      brandMask.set(((token[0]+r)<<16)|((token[1]+g)<<8)|(token[2]+b), index + 1);
    }
  });
  const near = (data, i, target) => target.every((n, c) => Math.abs(data[i+c]-n) <= 2);
  function recolourPixels(source, width, height, p) {
    const result = new Uint8ClampedArray(source);
    const mask = new Uint8Array(width * height);
    const ink = rgb(p.ink), soft = rgb(p.soft), fill = rgb(p.brand), label = rgb(p.onBrand);
    const put = (i, colour) => { result[i]=colour[0]; result[i+1]=colour[1]; result[i+2]=colour[2]; };
    for (let pixel=0; pixel<mask.length; pixel++) {
      const x=pixel%width, y=Math.floor(pixel/width), i=pixel*4;
      if (x<290 && y<95) continue;
      const match=brandMask.get((source[i]<<16)|(source[i+1]<<8)|source[i+2]);
      if (match) { mask[pixel]=match; put(i,ink); }
      else if (near(source,i,[232,233,236]) || near(source,i,[232,233,235])) put(i,[247,248,243]);
      else if (near(source,i,[228,236,233])) put(i,soft);
    }
    // Find filled brand controls, then recolour both their background AND their
    // white glyphs. Simply tinting green pixels would leave white text on lime.
    const queue = new Uint32Array(mask.length);
    for (let seed=0; seed<mask.length; seed++) {
      if (!mask[seed]) continue;
      const base=tokens[mask[seed]-1];
      let head=0, tail=1, minX=width, maxX=0, minY=height, maxY=0;
      queue[0]=seed; mask[seed]=0;
      while (head<tail) {
        const pixel=queue[head++], x=pixel%width, y=Math.floor(pixel/width);
        minX=Math.min(minX,x); maxX=Math.max(maxX,x); minY=Math.min(minY,y); maxY=Math.max(maxY,y);
        if (x>0 && mask[pixel-1]) { mask[pixel-1]=0; queue[tail++]=pixel-1; }
        if (x<width-1 && mask[pixel+1]) { mask[pixel+1]=0; queue[tail++]=pixel+1; }
        if (y>0 && mask[pixel-width]) { mask[pixel-width]=0; queue[tail++]=pixel-width; }
        if (y<height-1 && mask[pixel+width]) { mask[pixel+width]=0; queue[tail++]=pixel+width; }
      }
      const w=maxX-minX+1, h=maxY-minY+1;
      if (w<60 || w>340 || h<22 || h>56 || tail/(w*h)<.55) continue;
      const left=new Int32Array(h).fill(width), right=new Int32Array(h).fill(-1);
      for (let n=0; n<tail; n++) {
        const pixel=queue[n], row=Math.floor(pixel/width)-minY, x=pixel%width;
        left[row]=Math.min(left[row],x); right[row]=Math.max(right[row],x);
      }
      const denom=base.reduce((sum,n)=>sum+(255-n)**2,0);
      for (let row=0; row<h; row++) for (let x=left[row]; x<=right[row]; x++) {
        const i=((minY+row)*width+x)*4;
        const coverage=Math.max(0,Math.min(1,base.reduce((sum,n,c)=>sum+(source[i+c]-n)*(255-n),0)/denom));
        for (let c=0;c<3;c++) result[i+c]=fill[c]*(1-coverage)+label[c]*coverage;
      }
    }
    return result;
  }

  function sourceRecord(path) {
    if (sources.has(path)) return sources.get(path);
    const image = new Image();
    const record = {image, renders: new Map(), url: null};
    record.ready = new Promise((resolve,reject) => {
      image.onload=resolve; image.onerror=reject; image.src=path;
    });
    sources.set(path,record);
    return record;
  }
  function render(path, hex) {
    const record=sourceRecord(path);
    if (record.renders.has(hex)) return record.renders.get(hex);
    const pending=record.ready.then(async () => {
      const canvas=document.createElement('canvas');
      canvas.width=record.image.naturalWidth; canvas.height=record.image.naturalHeight;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      if (!context) throw new Error('Preview canvas unavailable');
      context.drawImage(record.image,0,0);
      const pixels=context.getImageData(0,0,canvas.width,canvas.height);
      pixels.data.set(recolourPixels(pixels.data,canvas.width,canvas.height,palette(hex)));
      context.putImageData(pixels,0,0);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      canvas.width=canvas.height=0;
      if (!blob) throw new Error('Preview encoding unavailable');
      return URL.createObjectURL(blob);
    });
    record.renders.set(hex,pending);
    return pending;
  }
  async function paint(img, path, hex=current, version=revision) {
    try {
      const url=await render(path,hex);
      if (version!==revision || previews.get(img)!==path) return;
      const src=img.getAttribute('src') || '';
      // A tab may have changed the source while its earlier preview was encoding.
      if (src && !src.startsWith('blob:') && new URL(src,document.baseURI).href!==path) return;
      if (img.src!==url) img.src=url;
    } catch (_) { /* Keep the authentic image if canvas access is unavailable. */ }
  }
  function repaint() {
    const version=revision, hex=current;
    previews.forEach((path,img)=>paint(img,path,hex,version));
    // Bound the cache when the colour control is used repeatedly.
    sources.forEach(record=>record.renders.forEach((pending,key)=>{
      if (key!==hex) {
        record.renders.delete(key);
        pending.then(url=>setTimeout(()=>URL.revokeObjectURL(url),2000)).catch(()=>{});
      }
    }));
  }
  function apply(value, {persist=true,announce=true,syncInput=true}={}) {
    const hex=normalize(value);
    if (!hex) return false;
    current=hex; revision++;
    const p=palette(hex), root=document.documentElement;
    root.style.setProperty('--erp-brand',hex);
    root.style.setProperty('--erp-brand-soft',p.soft);
    root.style.setProperty('--erp-on-brand',p.onBrand);
    root.style.setProperty('--erp-link',p.accent);
    root.style.setProperty('--accent',p.accent);
    picker.value=hex;
    if (syncInput) input.value=hex;
    input.setAttribute('aria-invalid','false'); error.hidden=true;
    clearTimeout(paintTimer); paintTimer=setTimeout(repaint,100);
    if (persist) { try { localStorage.setItem(STORE,hex); } catch (_) {} }
    clearTimeout(announceTimer);
    if (announce) announceTimer=setTimeout(()=>{ status.textContent='Colour '+hex+' applied to the page and all product previews.'; },250);
    return true;
  }
  function commit() {
    if (!apply(input.value)) { input.setAttribute('aria-invalid','true'); error.hidden=false; }
  }
  input.addEventListener('input',()=>{
    const value=input.value.trim().replace(/^#/,'');
    if (/^[\da-f]{6}$/i.test(value)) apply(input.value,{syncInput:false});
    else { input.setAttribute('aria-invalid','false'); error.hidden=true; }
  });
  input.addEventListener('change',commit);
  input.addEventListener('keydown',event=>{
    if (event.key==='Escape') { input.value=current; input.setAttribute('aria-invalid','false'); error.hidden=true; }
  });
  form.addEventListener('submit',event=>{ event.preventDefault(); commit(); });
  picker.addEventListener('input',()=>apply(picker.value));
  document.getElementById('erp-brand-reset').addEventListener('click',()=>{
    apply(DEFAULT,{persist:false});
    try { localStorage.removeItem(STORE); } catch (_) {}
  });
  let saved;
  try { saved=localStorage.getItem(STORE); } catch (_) {}
  apply(normalize(saved)||DEFAULT,{persist:false,announce:false});

  document.querySelectorAll('#hero-carousel .erp-screen-crop img, .es-image-window img, .es-stack-crop img, #viewer-image').forEach(img=>{
    const loaded=()=>{
      const src=img.getAttribute('src') || '';
      if (!src || src.startsWith('blob:') || !img.naturalWidth) return;
      const path=new URL(src,document.baseURI).href;
      if (!/\/assets\/erp\/[\w-]+\.png$/.test(new URL(path).pathname)) return;
      previews.set(img,path);
      paint(img,path);
    };
    img.addEventListener('load',loaded);
    // Hide a stale themed view when a new tab changes the image source.
    new MutationObserver(()=>{
      const src=img.getAttribute('src') || '';
      if (src && !src.startsWith('blob:')) previews.delete(img);
    }).observe(img,{attributes:true,attributeFilter:['src']});
    if (img.complete) loaded();
  });
})();
