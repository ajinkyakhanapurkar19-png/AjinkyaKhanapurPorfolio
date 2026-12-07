
/* Route the original Figma screens inside the existing microsite previews. */
(() => {
  'use strict';
  const screens=window.CAFigmaScreens;
  if(!screens)return; // The initial screens are already visible HTML.
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const norm=s=>s.replace(/[^a-z0-9]/gi,'').toLowerCase();
  const routes={
    command:['724:7'],creative:['991:24','1038:2','1040:18','991:636','991:1248','991:1860','806:586'],
    website:['724:1821','724:2428','724:2840','724:3161'],
    pricing:['724:3509','724:3954','724:4244','724:4554','724:4961'],
    dossier:['921:2','724:5971','724:6468','724:6792','724:7135','724:7455'],
    profiles:['724:7731'],social:['724:8408','724:9044','724:9533'],
    email:['724:9806','724:10092','724:10630'],reviews:['724:10892','724:11414'],
    news:['724:11802','724:12143','724:12484','724:12816','724:13082'],
    analysis:['724:14369','724:14707','724:15064','724:15381','724:16008','724:16334'],
    recommendations:['724:16918'],battlecards:['724:17406'],comparison:['724:17768'],
    forecasting:['724:18091','724:18767','724:19087','724:19458'],
    brands:['724:19713'],collections:['1004:1772','1012:24'],pipeline:['724:20940','724:21513','724:21891','724:22242','724:22513'],
    'brand-config':['724:22707','724:23279','724:23644'],'ai-settings':['724:23956'],requests:['930:2'],changelog:['1004:2144']
  };
  const tabLabels={
    creative:['Gallery','Brand Overview','Strategy Analysis','Carousel','Video','Google','Grid'],
    website:['Section Coverage','Tech Fingerprint','Screenshots','Changes'],
    pricing:['Marketplace Pricing','Product Catalog','Price Alerts','Discount Patterns','Marketplace Comparison'],
    dossier:['Ads Gallery','VLM Intelligence','Product Catalog','Website Sections','Pricing','Timeline'],
    social:['Post Feed','Analytics','Comparison'],email:['Inbox','Analytics','Comparison'],reviews:['Reviews','Sales Estimates'],
    news:['News Sentiments','History','Sentiment Chart','Sentiment Detail','History Dates'],
    analysis:['Overview','Findings','Predictions','Comparison','Pipeline Health','Gap Analysis'],
    forecasting:['Overview','Creative Rotation','Pricing Trends','Launch Signals'],
    pipeline:['Run History','VLM Queue','Data Coverage','Database Stats','Change Log'],collections:['Personal','Team'],
    'brand-config':['Coverage Matrix','Brand Detail','Marketplace URLs']
  };
  const aliases={'command-center':'command',compare:'comparison','email-intel':'email','news-sentiments':'news','access-requests':'requests'};
  const sourceURL='https://pfca.growthsupercharged.com';
  const stateByHost=new WeakMap();
  let sharedTheme='light';
  const screenFor=(route,tab)=>{
    route=aliases[route]||route;const list=routes[route];if(!list)return null;
    const ix=(tabLabels[route]||[]).findIndex(label=>norm(label)===norm(tab||'')||norm(tab||'').startsWith(norm(label)));
    return list[Math.max(0,ix)];
  };
  function button(el,action,label,role='button'){
    if(!el||el.dataset.cafAction)return;
    el.dataset.cafAction=action;el.setAttribute('role',role);el.tabIndex=0;
    el.setAttribute('aria-label',label||el.textContent.trim().replace(/\s+/g,' '));
  }
  function report(host,message){let live=$('.caf-status',host);if(!live){live=document.createElement('div');live.className='caf-status';live.setAttribute('role','status');host.append(live)}live.textContent=message;}
  function render(host,route,tab,id){
    route=aliases[route]||route;id=id||screenFor(route,tab);const frame=screens[id];if(!frame)return false;
    const state=stateByHost.get(host)||{cache:{},route};
    const old=$('.caf-screen',host);if(old&&state.id)state.cache[state.id]=old;
    state.route=route;state.tab=tab||'';state.id=id;stateByHost.set(host,state);
    host.dataset.caScreen=route;host.dataset.figmaNode=id;host.dataset.caTheme=sharedTheme;
    host.replaceChildren();
    if(state.cache[id])host.append(state.cache[id]);else{
      const canvas=document.createElement('div');canvas.className='caf-screen';canvas.style.height=frame.height+'px';canvas.innerHTML=frame.html;host.append(canvas);bind(host);
    }
    const viewport=host.closest('.story-viewport');if(viewport)viewport.scrollTop=0;
    host.dispatchEvent(new CustomEvent('ca:rendered',{bubbles:true,detail:{screen:route,node:id}}));
    return true;
  }
  function bind(host){
    const state=stateByHost.get(host),route=state.route;
    $$('[data-name^="nav/"]',host).forEach(el=>{
      const target=el.dataset.name.slice(4);if(routes[aliases[target]||target]){button(el,'route:'+target);el.dataset.caScreen=aliases[target]||target;}
    });
    $$('[data-name="pt"],[data-name="tab"]',host).forEach(el=>{
      const text=el.textContent.trim(),labels=tabLabels[route]||[];
      const ix=labels.findIndex(label=>norm(text)===norm(label)||norm(text).startsWith(norm(label)));
      if(ix>=0){button(el,'node:'+routes[route][ix],text,'tab');el.setAttribute('aria-selected',String(routes[route][ix]===state.id));}
    });
    if(route==='creative'){
      const segment=$('[data-name="type-segment"]',host);
      if(segment)[...segment.children].forEach(el=>{
        const t=el.textContent.trim(),ids={all:'991:24',photo:'991:24',carousel:'991:636',video:'991:1248',google:'991:1860'};
        for(const [label,id] of Object.entries(ids))if(t.toLowerCase().startsWith(label))button(el,'node:'+id,t);
      });
      button($('[data-name="seg-grid"]',host),'node:806:586','Show grid');button($('[data-name="seg-feed"]',host),'node:991:24','Show feed');
    }
    $$('[data-name="search"],[data-name="fc"],[data-name^="filter/"]',host).forEach(el=>{
      const p=$('p',el);if(!p)return;const value=p.textContent.trim();
      if(/search|filter brands/i.test(value)){
        const input=document.createElement('input');input.type='search';input.className=p.className+' caf-search-input';input.placeholder=value;input.setAttribute('aria-label',value);input.dataset.caSearch='';p.replaceWith(input);
      }else if(/brands|tiers|marketplace|type/i.test(value)){
        const options=/brand/i.test(value)?['All Brands','Kama Ayurveda','Forest Essentials','Mamaearth','Minimalist','Plum']:/marketplace/i.test(value)?['All Marketplaces','Nykaa','Amazon']:/tier/i.test(value)?['All Tiers','Tier 1','Tier 2']:['All Types','Creative Counter','Pricing','Content'];
        const select=document.createElement('select');select.className='caf-filter-select';select.setAttribute('aria-label',value);select.dataset.caSelect=value;
        options.forEach(v=>{const o=document.createElement('option');o.textContent=v;select.append(o)});el.append(select);
      }
    });
    $$('[data-name="scorecard"]',host).forEach(el=>button(el,'dossier-record','Open brand dossier'));
    $$('[data-name^="brand/"]',host).forEach(el=>button(el,'dossier-record','Open '+el.dataset.name.slice(6)+' profile'));
    $$('[data-name^="jb/"]',host).forEach(el=>button(el,'route:'+el.dataset.name.slice(3)));
    $$('[data-name="Rec"]',host).forEach(el=>{button(el,'inspect');el.dataset.caFilterable='';});
    $$('[data-name="tr"],[data-name="scorecard"],[data-name^="fb-photo/"],[data-name^="fb-carousel/"],[data-name^="fb-video/"],[data-name="insight"]',host).forEach(el=>el.dataset.caFilterable='');
    $$('[data-name="b1"],[data-name="b2"],[data-name="aBtn"],[data-name="link"],[data-name="btn-secondary"],[data-name="btn-primary"],[data-name="shareBtn"],[data-name="csv"]',host).forEach(el=>{
      const t=el.textContent.trim();
      if(/advisor|pricing action/i.test(t))button(el,'route:recommendations');
      else if(/price history|view alerts/i.test(t))button(el,'route:pricing');
      else if(/see strategy/i.test(t))button(el,'route:analysis');
      else if(/ad gallery/i.test(t))button(el,'route:creative');
      else if(/browse catalog/i.test(t))button(el,'node:724:3954');
      else if(/browse sections/i.test(t))button(el,'route:website');
      else if(/all brands/i.test(t))button(el,'node:724:5293');
      else if(/export|share report|^CSV$/i.test(t))button(el,'export');
    });
    $$('[data-name="hbtn"]',host).forEach(el=>{
      if($('[data-name="ic-search"]',el))button(el,'search','Search this screen');
      if($('[data-name="ic-moon"]',el))button(el,'theme','Toggle dark mode');
      if($('[data-name="ic-refresh"]',el))button(el,'live','Open live product to refresh data');
    });
    const detail=$('[data-name="panel"]',host);if(detail)detail.dataset.caDetail='';
    $$('[data-name="Like"]',host).forEach(el=>button(el,'save','Like creative'));
  }
  function filter(host){
    const q=$('[data-ca-search]',host)?.value.trim().toLowerCase()||'';
    const filters=$$('[data-ca-select]',host).map(s=>s.value.toLowerCase()).filter(v=>!v.startsWith('all'));
    $$('[data-ca-filterable]',host).forEach(el=>{const t=el.textContent.toLowerCase();el.hidden=!t.includes(q)||!filters.every(v=>t.includes(v));});
  }
  $$('.ca-figma').forEach(host=>{
    const route=host.dataset.caScreen,id=host.dataset.figmaNode;
    stateByHost.set(host,{route,id,cache:{}});bind(host);
    host.addEventListener('ca:navigate',e=>render(host,e.detail.screen,e.detail.tab));
    host.addEventListener('input',e=>{if(e.target.matches('[data-ca-search]'))filter(host)});
    host.addEventListener('change',e=>{if(e.target.matches('[data-ca-select]')){const p=$('p',e.target.parentElement);if(p)p.textContent=e.target.value;filter(host)}});
    host.addEventListener('keydown',e=>{const el=e.target.closest('[data-caf-action]');if(el&&['Enter',' '].includes(e.key)){e.preventDefault();el.click();}});
    host.addEventListener('click',e=>{
      const el=e.target.closest('[data-caf-action]');if(!el||!host.contains(el))return;const a=el.dataset.cafAction;
      if(a.startsWith('route:')){render(host,a.slice(6));return;}
      if(a.startsWith('node:')){const id=a.slice(5),route=Object.keys(routes).find(k=>routes[k].includes(id))||'dossier';render(host,route,'',id);return;}
      if(a==='dossier-record'){render(host,'dossier');return;}
      if(a==='theme'){sharedTheme=sharedTheme==='light'?'dark':'light';$$('.ca-figma').forEach(h=>h.dataset.caTheme=sharedTheme);return;}
      if(a==='search'){const input=$('[data-ca-search]',host);if(input)input.focus();else{const input=document.createElement('input');input.type='search';input.dataset.caSearch='';input.className='caf-search-input';input.placeholder='Search this screen';input.setAttribute('aria-label','Search this screen');input.style.cssText='padding:12px;background:white;border:1px solid #d5d7db';const header=$('[data-name="page-header"],[data-name="header"]',host);header.after(input);input.focus();}return;}
      if(a==='export'){
        const rows=$$('[data-name="tr"],[data-ca-filterable]',host).filter(el=>!el.hidden);const text=(rows.length?rows.map(el=>el.textContent.trim().replace(/\s+/g,' ')):[host.textContent.trim()]).join('\n');
        const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const link=document.createElement('a');link.href=url;link.download='competitor-'+host.dataset.caScreen+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);report(host,'Visible source data exported.');return;
      }
      if(a==='inspect'){
        const card=document.createElement('div');card.className='caf-preview-dialog';card.setAttribute('role','dialog');card.setAttribute('aria-label','Recommendation evidence');
        const close=document.createElement('button');close.className='caf-preview-close';close.textContent='Close ×';close.type='button';const copy=el.cloneNode(true);copy.removeAttribute('data-caf-action');copy.removeAttribute('role');copy.removeAttribute('tabindex');card.append(close,copy);host.append(card);close.addEventListener('click',()=>{card.remove();el.focus({preventScroll:true})});close.focus({preventScroll:true});return;
      }
      if(a==='save'){el.dataset.cafSelected=String(el.dataset.cafSelected!=='true');el.setAttribute('aria-pressed',el.dataset.cafSelected);return;}
      if(a==='live')window.open(sourceURL,'_blank','noopener,noreferrer');
    });
  });
  window.CAFigmaUI={routes,screenFor,navigate:render};
  document.documentElement.classList.add('ca-ready');
})();

