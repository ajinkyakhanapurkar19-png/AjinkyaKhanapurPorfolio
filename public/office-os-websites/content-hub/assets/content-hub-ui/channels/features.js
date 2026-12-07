/* Each preview owns its loading state; modal expansion keeps the same live frame. */
(() => {
  'use strict';
  const section=document.getElementById('workspace');if(!section)return;
  const dialog=document.getElementById('workspace-dialog'),view=document.getElementById('workspace-view');
  const expand=document.getElementById('workspace-expand'),zoom=document.getElementById('workspace-zoom'),close=document.getElementById('workspace-close');
  const frame=()=>view.querySelector('iframe');
  const send=(action,value)=>{const current=frame();if(current)window.ContentHubPreviewClient.connect(current).send(action,value)};
  const resetZoom=()=>{dialog.dataset.actual='false';zoom.setAttribute('aria-pressed','false');zoom.textContent='Actual size';send('actual',false)};
  function ready(target){
    if(!target||target!==frame())return false;
    const client=window.ContentHubPreviewClient.connect(target);
    if(!client.ready)return false;
    target.closest('.figma-live-stage').querySelector('.feature-preview-error').hidden=true;
    client.send('fit');return true;
  }
  function changed(){
    resetZoom();const current=frame();if(!current)return;
    current.addEventListener('content-hub:preview-ready',()=>ready(current),{once:true});
    current.addEventListener('content-hub:preview-error',()=>{
      if(current===frame())current.closest('.figma-live-stage').querySelector('.feature-preview-error').hidden=false;
    },{once:true});
    ready(current);
  }
  window.ContentHubFeaturePreview={changed};
  section.addEventListener('click',event=>{
    if(!event.target.closest('[data-reload-preview]'))return;
    const current=frame();if(!current)return;
    current.removeAttribute('data-ready');current.src=current.src;changed();
  });
  expand.addEventListener('click',()=>{
    dialog.removeAttribute('open');dialog.dataset.expanded='true';dialog.setAttribute('role','dialog');
    expand.hidden=true;zoom.hidden=false;close.hidden=false;dialog.showModal();send('fit');close.focus({preventScroll:true});
  });
  zoom.addEventListener('click',()=>{
    const actual=zoom.getAttribute('aria-pressed')!=='true';
    dialog.dataset.actual=String(actual);zoom.setAttribute('aria-pressed',String(actual));zoom.textContent=actual?'Fit to window':'Actual size';send('actual',actual);
  });
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    dialog.dataset.expanded='false';dialog.setAttribute('role','region');dialog.setAttribute('open','');
    expand.hidden=false;zoom.hidden=true;close.hidden=true;resetZoom();expand.focus({preventScroll:true});
  });
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog||dialog.dataset.expanded!=='true')return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  });
  changed();
})();
