/* One palette for the page, SVG exports, and isolated native product previews. */
(() => {
  'use strict';
  const core=window.ContentHubBrandCore;
  const form=document.getElementById('brand-colour-form');
  if(!core||!form)return;
  const picker=document.getElementById('brand-picker'),input=document.getElementById('brand-hex');
  const error=document.getElementById('brand-error'),status=document.getElementById('brand-status');
  const STORE='content-hub:brand:'+location.pathname;
  let current=core.DEFAULT,announceTimer;
  function save(hex){try{localStorage.setItem(STORE,hex);}catch(_){}}
  const frames=()=>[...document.querySelectorAll('iframe')].filter(frame=>/content-hub-ui-preview\.html|channels\/preview\.html/.test(frame.src));
  function send(frame){window.ContentHubPreviewClient?.connect(frame).send('brand',current);}
  function themeCharts(){document.querySelectorAll('object.analytics-source').forEach(object=>{
    try{if(object.contentDocument)core.themeDocument(object.contentDocument,current);}catch(_){}
  });}
  function apply(value,{persist=true,announce=true,syncInput=true}={}){
    const hex=core.normalize(value);if(!hex)return false;
    current=hex;
    const p=core.palette(hex),root=document.documentElement;
    for(const [name,value] of Object.entries({'--brand-color':p.brand,'--brand-soft':p.soft,'--brand-light':p.light,'--brand-ink':p.ink,'--accent':p.accent,'--accent-ink':p.ink}))root.style.setProperty(name,value);
    picker.value=hex;
    if(syncInput)input.value=hex;
    input.setAttribute('aria-invalid','false');error.hidden=true;
    document.dispatchEvent(new CustomEvent('content-hub:brand-change',{detail:{colour:hex}}));
    core.updateImages(hex);themeCharts();frames().forEach(send);
    if(persist)save(hex);
    clearTimeout(announceTimer);
    if(announce)announceTimer=setTimeout(()=>{status.textContent='Brand colour '+hex+' applied to the page and product previews.';},250);
    return true;
  }
  function invalid(){input.setAttribute('aria-invalid','true');error.hidden=false;}
  input.addEventListener('input',()=>{
    const value=input.value.trim().replace(/^#/,'');
    // Do not apply the temporary three-digit prefix while typing a six-digit code.
    if(/^[\da-f]{6}$/i.test(value))apply(input.value,{syncInput:false});
    else {input.setAttribute('aria-invalid','false');error.hidden=true;}
  });
  function commit(){if(!apply(input.value))invalid();}
  input.addEventListener('change',commit);
  input.addEventListener('keydown',event=>{if(event.key==='Escape'){input.value=current;input.setAttribute('aria-invalid','false');error.hidden=true;}});
  form.addEventListener('submit',event=>{event.preventDefault();commit();});
  picker.addEventListener('input',()=>apply(picker.value));
  document.getElementById('brand-reset').addEventListener('click',()=>{
    apply(core.DEFAULT,{persist:false});try{localStorage.removeItem(STORE);}catch(_){}
  });
  document.addEventListener('load',event=>{
    if(event.target.matches?.('iframe'))send(event.target);
    else if(event.target.matches?.('object.analytics-source'))themeCharts();
  },true);
  window.addEventListener('message',event=>{
    if(event.data?.type!=='content-hub:preview-ready')return;
    const frame=frames().find(frame=>frame.contentWindow===event.source);
    if(!frame)return;
    const origin=new URL(frame.src,document.baseURI).origin;
    if(event.origin==='null'||event.origin===origin)send(frame);
  });
  let saved;try{saved=localStorage.getItem(STORE);}catch(_){}
  apply(core.normalize(saved)||core.DEFAULT,{persist:false,announce:false});
  core.observeImages(document.body);
  window.ContentHubBrand={apply,get current(){return current;},sourceOf:core.sourceOf};
})();
