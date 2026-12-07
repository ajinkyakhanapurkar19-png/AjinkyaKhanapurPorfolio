/* Embedded previews contain the source. Expanded cards fill width and scroll. */
(() => {
  'use strict';
  const host=document.getElementById('channel-source');
  const params=new URLSearchParams(location.search);
  host.dataset.fitMode=params.get('fit')==='width'?'width':'contain';
  const homes=['verticals','social','linkedin','blog','email','website','performance','influencer','outreach','pr'];
  let actual=false,fitFrame=0,lastHome=null;
  const brand=window.ContentHubBrandCore;
  let brandColour=brand?.DEFAULT;
  function applyBrand(value){
    const hex=brand?.normalize(value);if(!hex)return;
    brandColour=hex;
    brand.themeDocument(document,hex);
    brand.updateImages(hex);
    brand.observeImages(document.body);
  }
  const send=data=>parent.postMessage(data,'*');
  function fit(){
    cancelAnimationFrame(fitFrame);
    fitFrame=requestAnimationFrame(()=>{
      const viewport=host.querySelector('.fui-viewport'),box=viewport?.firstElementChild,plane=box?.firstElementChild;
      if(!plane||!viewport.clientWidth||!viewport.clientHeight)return;
      const width=Math.max(1440,plane.offsetWidth,plane.scrollWidth),height=Math.max(1024,plane.offsetHeight,plane.scrollHeight);
      const scale=actual?1:host.dataset.fitMode==='width'
        ?Math.max(viewport.clientWidth,Math.min(960,width))/width
        :Math.min(1,viewport.clientWidth/width,viewport.clientHeight/height);
      plane.style.setProperty('--fui-scale',String(scale));
      plane.style.transform='scale('+scale+')';
      box.style.width=Math.ceil(width*scale)+'px';box.style.height=Math.ceil(height*scale)+'px';
    });
  }
  window.ContentHubLatestUI.apply(window);
  window.ContentHubBlueTheme.apply(document);
  applyBrand(brandColour);
  const mount=window.ContentHubUI.mount;
  window.ContentHubUI.mount=function(target,key,options){
    mount(target,key,options);
    if(target!==host)return;
    // Keep the chosen colour when a tab mounts fresh Figma markup, without
    // reloading the frame or replacing any edited native input values.
    applyBrand(brandColour);
    fit();
    const home=homes.find(h=>h===key||key.startsWith(h+'-'));
    if(home){lastHome=home;}
    if(home)send({type:'content-hub:channel',key:home});
    send({type:'content-hub:preview-ready',screen:host.dataset.screen});
  };
  window.ContentHubPreview=window.ContentHubChannels={
    select(key){key=window.ContentHubUI.resolve(key);if(!window.ContentHubScreens[key])return false;actual=false;host.dataset.actualSize='false';window.ContentHubUI.mount(host,key,{shell:'full'});return true;},
    get screen(){return host.dataset.screen},
    get screens(){return Object.keys(window.ContentHubScreens)},
    setActual(value){actual=value;host.dataset.actualSize=String(value);fit();},
    fit
  };
  window.addEventListener('message',event=>{
    if(event.source!==parent||event.data?.type!=='content-hub:preview-command')return;
    const {action,value}=event.data;
    if(action==='connect')send({type:'content-hub:preview-ready',screen:host.dataset.screen});
    else if(action==='select'&&typeof value==='string'){
      if(!window.ContentHubPreview.select(value))send({type:'content-hub:preview-error',screen:value});
    }else if(action==='brand'&&brand?.normalize(value)){
      applyBrand(value);
      send({type:'content-hub:brand-applied',colour:brandColour,screen:host.dataset.screen});
    }else if(action==='fit')fit();
    else if(action==='actual'&&typeof value==='boolean')window.ContentHubPreview.setActual(value);
  });
  if(typeof ResizeObserver==='function')new ResizeObserver(fit).observe(host);
  new MutationObserver(records=>{if(records.some(r=>r.type==='childList'||r.type==='characterData')){fit();const key=host.dataset.screen||'',home=homes.find(h=>h===key||key.startsWith(h+'-'));if(home&&home!==lastHome){lastHome=home;send({type:'content-hub:channel',key:home});}}}).observe(host,{subtree:true,childList:true,characterData:true});
  document.addEventListener('load',fit,true);document.fonts?.ready.then(fit);window.addEventListener('resize',fit);
  const initial=params.get('screen')||params.get('channel')||'verticals';
  if(!window.ContentHubChannels.select(initial)){host.textContent='This workspace is unavailable.';send({type:'content-hub:preview-error',screen:initial});}
})();
