/* The picker lives in the top layer so the tilted iPad cannot clip its controls. */
(() => {
  'use strict';
  const brand=window.ContentHubBrand,core=window.ContentHubBrandCore;
  const dialog=document.getElementById('brand-colour-dialog');
  if(!brand||!dialog)return;
  const get=id=>document.getElementById(id);
  const toggle=get('brand-picker-toggle'),field=get('brand-sv'),thumb=get('brand-sv-thumb');
  const hue=get('brand-hue'),saturation=get('brand-saturation'),brightness=get('brand-brightness');
  const hexInput=get('brand-popover-hex'),error=get('brand-popover-error');
  let h=210,s=1,v=1,drag=null,raf=0,internal=false,oldOverflow='';
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function fromHex(hex){
    const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    const high=Math.max(r,g,b),low=Math.min(r,g,b),delta=high-low;
    if(delta)h=((high===r?(g-b)/delta:high===g?(b-r)/delta+2:(r-g)/delta+4)*60+360)%360;
    s=high?delta/high:0;v=high;
  }
  function toHex(){
    const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;
    const channels=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
    return '#'+channels.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function render(hex=toHex(),syncInput=true){
    dialog.style.setProperty('--picker-hue',String(h));
    dialog.style.setProperty('--picker-colour',hex);
    thumb.style.left=(s*100)+'%';thumb.style.top=((1-v)*100)+'%';
    hue.value=String(Math.round(h));hue.setAttribute('aria-valuetext',Math.round(h)+' degrees');
    get('brand-hue-value').textContent=Math.round(h)+'°';
    saturation.value=String(Math.round(s*100));brightness.value=String(Math.round(v*100));
    if(syncInput)hexInput.value=hex;
    hexInput.setAttribute('aria-invalid','false');error.hidden=true;
  }
  function flush(persist=true){
    cancelAnimationFrame(raf);raf=0;
    internal=true;
    brand.apply(toHex(),{persist,announce:persist});
    internal=false;
  }
  function update(){
    render();
    if(!raf)raf=requestAnimationFrame(()=>flush(false));
  }
  function commitHex(){
    const hex=core.normalize(hexInput.value);
    if(!hex){hexInput.setAttribute('aria-invalid','true');error.hidden=false;return false;}
    fromHex(hex);render(hex);flush();return true;
  }
  function position(){
    const rect=toggle.getBoundingClientRect(),viewport=window.visualViewport;
    const width=viewport?.width||window.innerWidth,height=viewport?.height||window.innerHeight;
    const offsetX=viewport?.offsetLeft||0,offsetY=viewport?.offsetTop||0;
    const box=dialog.getBoundingClientRect();
    const left=clamp(rect.left+rect.width/2-box.width/2,offsetX+12,offsetX+width-box.width-12);
    const below=rect.bottom+10,above=rect.top-box.height-10;
    const top=below+box.height<=offsetY+height-12?below:above>=offsetY+12?above:offsetY+(height-box.height)/2;
    dialog.style.left=left+'px';dialog.style.top=Math.max(offsetY+12,top)+'px';
  }
  function open(){
    if(dialog.open)return;
    fromHex(brand.current);render(brand.current);
    oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
    dialog.showModal();toggle.setAttribute('aria-expanded','true');position();
    // Focus a non-text control so opening the picker does not summon a phone keyboard.
    hue.focus({preventScroll:true});
  }
  toggle.addEventListener('click',open);
  get('brand-picker-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if(raf)flush();drag=null;
    document.body.style.overflow=oldOverflow;toggle.setAttribute('aria-expanded','false');
    toggle.focus({preventScroll:true});
  });
  function point(event){
    const rect=field.getBoundingClientRect();if(!rect.width||!rect.height)return;
    s=clamp((event.clientX-rect.left)/rect.width,0,1);
    v=1-clamp((event.clientY-rect.top)/rect.height,0,1);update();
  }
  field.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag!==null)return;
    event.preventDefault();drag=event.pointerId;field.setPointerCapture(drag);point(event);
  });
  field.addEventListener('pointermove',event=>{if(event.pointerId===drag)point(event);});
  function stop(event){
    if(event.pointerId!==drag)return;
    const id=drag;drag=null;if(field.hasPointerCapture(id))field.releasePointerCapture(id);flush();
  }
  field.addEventListener('pointerup',stop);field.addEventListener('pointercancel',stop);
  field.addEventListener('lostpointercapture',event=>{if(event.pointerId===drag){drag=null;flush();}});
  for(const [control,change] of [[hue,()=>{h=Number(hue.value);}],[saturation,()=>{s=Number(saturation.value)/100;}],[brightness,()=>{v=Number(brightness.value)/100;}]]){
    control.addEventListener('input',()=>{change();update();});
    control.addEventListener('change',()=>flush());
  }
  hexInput.addEventListener('input',()=>{
    const value=hexInput.value.trim().replace(/^#/,'');
    if(/^[\da-f]{6}$/i.test(value)){fromHex(core.normalize(value));render(core.normalize(value),false);flush();}
    else {hexInput.setAttribute('aria-invalid','false');error.hidden=true;}
  });
  hexInput.addEventListener('change',commitHex);
  get('brand-popover-form').addEventListener('submit',event=>{event.preventDefault();if(commitHex())dialog.close();});
  get('brand-picker-reset').addEventListener('click',()=>{
    cancelAnimationFrame(raf);raf=0;get('brand-reset').click();
  });
  document.addEventListener('content-hub:brand-change',event=>{
    if(internal)return;
    fromHex(event.detail.colour);render(event.detail.colour);
  });
  window.addEventListener('resize',()=>{if(dialog.open)position();});
  window.visualViewport?.addEventListener('resize',()=>{if(dialog.open)position();});
  fromHex(brand.current);render(brand.current);
})();
