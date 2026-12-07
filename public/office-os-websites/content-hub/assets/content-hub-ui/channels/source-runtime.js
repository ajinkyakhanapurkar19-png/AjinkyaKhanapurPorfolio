
/* Route the existing microsite stories to the extracted Content Hub Light v2 screens. */
(() => {
  const screens = window.ContentHubScreens;
  if (!screens) return;
  const routes = {
    hero: 'command-center',
    people: 'people-capacity',
    workspace: 'campaign-workspace',
    library: 'content-library',
    assets: 'content-library',
    analytics: 'global-analytics',
    insights: 'global-analytics',
    docs: 'resource-document',
    resources: 'resource-hub',
    sheets: 'resource-sheet',
    calendar: 'calendar-month-plan',
    canvas: 'creative-board',
    assistant: 'ai-assistant',
    'custom-brand': 'brand-guidelines',
    'custom-ai': 'ai-prompts',
    settings: 'brand-guidelines',
    reviews: 'review-inbox',
    draft: 'content-draft',
    board: 'content-board',
    tasks: 'content-board',
    campaigns: 'campaigns-overview',
    'review-decision': 'review-decision'
  };
  for (const [route, source] of Object.entries(routes)) {
    if (screens[source]) screens[route] = screens[source];
  }
  window.ContentHubV2Routes = routes;
})();



/* Local interactions on the original Settings → Verticals components. */
(()=>{
'use strict';
const $=(root,selector)=>root.querySelector(selector);
const named=(root,value)=>$(root,'[data-name="'+value+'"]');
const node=(root,id)=>$(root,'[data-node-id="'+id+'"],[data-legacy-node-id="'+id+'"]');
const text=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
let records=null,selected='social',archived=false,creating=false,sequence=0;
let rowTemplate,memberTemplate,originalNote,listTitle;
const owners={Priya:'Priya Sharma',Aisha:'Aisha Kapoor',Riya:'Riya Nair',Neha:'Neha Kapoor'};
function initialize(root){
 const list=named(root,'Vertical list');
 rowTemplate=list.querySelector('[data-name^="Vertical ·"]').cloneNode(true);
 listTitle=list.querySelector(':scope > p').cloneNode(true);
 const members=[...root.querySelectorAll('[data-name^="Member ·"]')];
 memberTemplate=members[0].cloneNode(true);
 originalNote=text(named(root,'Archive behavior'));
 records=[...list.querySelectorAll('[data-name^="Vertical ·"]')].map((row,i)=>{
  const p=[...row.querySelectorAll(':scope > p')],summary=text(p[1]),owner=summary.split('Owner ')[1]||'';
  return {id:text(p[2]),name:text(p[0]),owner:owners[owner]||owner,icon:'LayoutGrid',stages:parseInt(summary)||0,archived:false,template:row.cloneNode(true),members:i===0?members.map(e=>e.cloneNode(true)):[],unlisted:i===0?2:0,original:i===0};
 });
}
function setText(root,id,value){const e=node(root,id);if(e)e.textContent=value;}
function label(button,value){if(!button)return;(button.querySelector('p')||button).textContent=value;button.setAttribute('aria-label',value);}
function field(root,key){return $(root,'[data-vertical-field="'+key+'"]');}
function record(){return records.find(r=>r.id===selected);}
function paint(root){
 const list=named(root,'Vertical list'),visible=records.filter(r=>r.archived===archived);
 if(!creating&&!visible.some(r=>r.id===selected))selected=visible[0]?.id||null;
 list.replaceChildren(listTitle.cloneNode(true));
 visible.forEach((r,i)=>{
  const row=r.template.cloneNode(true),p=[...row.querySelectorAll(':scope > p')];row.dataset.verticalId=r.id;row.dataset.name='Vertical · '+r.name;
  row.setAttribute('aria-label',r.name);row.title=r.name;row.setAttribute('aria-pressed',String(r.id===selected&&!creating));
  row.style.top=(35+i*79)+'px';p[0].textContent=r.name;p[1].textContent=r.stages+' stages · '+(r.owner?'Owner '+r.owner.split(' ')[0]:'No owner');p[2].textContent=r.id;
  label(named(row,'Badge · Active'),r.archived?'Archived':'Active');list.appendChild(row);
 });
 const listHeight=Math.max(784,35+visible.length*79+12);list.style.height=listHeight+'px';
 named(root,'Verticals panel').style.height=(listHeight+92)+'px';named(root,'Settings body').style.height=(listHeight+92)+'px';root.querySelector('.fui-main').style.minHeight=(listHeight+192)+'px';
 setText(root,'1:18443',records.length+' vertical'+(records.length===1?'':'s'));
 ['Active','Archived'].forEach(n=>named(root,n).setAttribute('aria-pressed',String((n==='Archived')===archived)));
 const r=creating?null:record(),empty=!r&&!creating,panel=named(root,'Manage selected vertical');panel.hidden=empty;
 if(empty){const p=document.createElement('p');p.className='vertical-empty';p.textContent=archived?'No archived verticals.':'No active verticals. Use Add vertical to create one.';list.appendChild(p);return;}
 setText(root,'1:18516',creating?'New vertical':r.name);setText(root,'1:18515',creating?'ADD VERTICAL':'MANAGE VERTICAL');
 label(named(root,'Badge · ACTIVE'),creating?'NEW':r.archived?'ARCHIVED':'ACTIVE');
 for(const key of ['name','icon','owner']){field(root,key).value=creating?(key==='icon'?'LayoutGrid':''):r[key];field(root,key).setCustomValidity('');}
 field(root,'name').placeholder='e.g. Instagram';field(root,'owner').placeholder='Assign an owner';
 label(named(root,'Save identity'),creating?'Add vertical':'Save identity');label(named(root,'Archive'),r?.archived?'Restore':'Archive');
 named(root,'Archive').disabled=creating;named(root,'Delete permanently').disabled=creating;
 setText(root,'1:18535','Stages · '+(r?.stages||0));setText(root,'1:18536',r?.original?'Idea → Draft → Review → Design → Final → Published':r?.stages?'Open Manage stages to view the workflow.':'Add stages to define this vertical’s workflow.');
 panel.querySelectorAll('[data-name^="Member ·"]').forEach(e=>e.remove());
 (r?.members||[]).forEach((member,i)=>{const el=member.cloneNode(true);el.dataset.memberIndex=String(i);el.style.top=(393+i*52)+'px';panel.appendChild(el);});
 const count=(r?.members.length||0)+(r?.unlisted||0);setText(root,'1:18540','Members · '+count);
 const extra=Math.max(0,(r?.members.length||0)-4)*52;
 named(root,'Add member').style.top=(615+extra)+'px';named(root,'Add member').disabled=creating;
 node(root,'1:18571').style.top=(662+extra)+'px';named(root,'Archive behavior').style.top=(707+extra)+'px';panel.style.height=(784+extra)+'px';
 const note=named(root,'Archive behavior').querySelector('p');note.textContent=originalNote;note.setAttribute('role','status');
 window.ContentHubMotion?.refresh(root,[panel,list]);
}
function note(root,message){named(root,'Archive behavior').querySelector('p').textContent=message;}
function menu(anchor,values,onChoose){
 const host=anchor.closest('.fui-host');host.querySelector('.fui-menu')?.remove();const menu=document.createElement('div');menu.className='fui-menu';menu.setAttribute('role','menu');
 values.forEach(value=>{const b=document.createElement('button');b.type='button';b.role='menuitem';b.textContent=value;b.addEventListener('click',()=>{menu.remove();onChoose(value);anchor.focus({preventScroll:true});});menu.appendChild(b);});
 const a=anchor.getBoundingClientRect(),h=host.getBoundingClientRect();menu.style.right='12px';menu.style.top=Math.max(8,Math.min(a.bottom-h.top,host.clientHeight-230))+'px';host.appendChild(menu);menu.firstElementChild?.focus({preventScroll:true});
}
function hydrate(root,key){if(key!=='verticals')return;if(!records)initialize(root);paint(root);}
function handle(e){
 const b=e.target.closest('[data-social-action]');if(!b)return;const root=b.closest('.fui-root');if(!root||root.dataset.screen!=='verticals')return;e.preventDefault();
 const action=b.dataset.socialAction,r=record();
 if(action==='select'){selected=b.dataset.verticalId;creating=false;paint(root);return;}
 if(action==='active'||action==='archived'){archived=action==='archived';creating=false;paint(root);return;}
 if(action==='add'){creating=true;archived=false;paint(root);field(root,'name').focus({preventScroll:true});return;}
 if(action==='save'){
  const input=field(root,'name'),value=input.value.trim();input.setCustomValidity(!value?'Enter a vertical name.':records.some(other=>other.id!==(creating?null:selected)&&other.name.toLowerCase()===value.toLowerCase())?'A vertical with this name already exists.':'');if(!input.reportValidity())return;
  const changes={name:value,owner:field(root,'owner').value.trim(),icon:field(root,'icon').value.trim()||'LayoutGrid'};
  if(creating){const id=value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+(++sequence);records.push({...changes,id,stages:0,archived:false,members:[],unlisted:0,template:rowTemplate.cloneNode(true)});selected=id;creating=false;}else Object.assign(r,changes);
  paint(root);note(root,'Saved in this walkthrough. No live account has been changed.');return;
 }
 if(action==='archive'&&r){r.archived=!r.archived;archived=r.archived;paint(root);return;}
 if(action==='delete'&&r){if(r.stages||r.members.length||r.unlisted){note(root,'This vertical has existing stages or members. Archive it to preserve that work.');return;}records=records.filter(item=>item!==r);selected=null;paint(root);return;}
 if(action==='remove-member'&&r){const row=b.closest('[data-member-index]');if(row){r.members.splice(Number(row.dataset.memberIndex),1);r.original=false;paint(root);}return;}
 if(action==='add-member'&&r){
  const directory=['Priya Sharma','Aisha Kapoor','Riya Nair','Neha Kapoor'];const options=directory.filter(n=>!r.members.some(el=>el.dataset.name==='Member · '+n));
  if(!options.length){note(root,'All available members in this walkthrough are already assigned.');return;}
  menu(b,options,value=>{const row=memberTemplate.cloneNode(true);row.dataset.name='Member · '+value;const ps=[...row.querySelectorAll(':scope > p')];ps[0].textContent=value;ps[1].textContent='Member';named(row,'Avatar').querySelector('p').textContent=value.split(' ').map(n=>n[0]).join('');r.members.push(row);paint(root);});
 }
}
document.addEventListener('click',handle);
document.addEventListener('input',e=>{if(e.target.matches('[data-vertical-field]'))e.target.setCustomValidity('');});
window.ContentHubSocial={hydrate};
})();



/* Channel workspaces: source navigation and browser-local editing. */
(()=>{
  'use strict';
  const homes=['blog','email','website','performance','influencer','outreach','pr'];
  const saved=new Map();
  const text=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
  const named=(r,n)=>r.querySelector('[data-name="'+n+'"]');
  const remember=root=>saved.set(root.dataset.screen,root.querySelector('.fui-main').outerHTML);
  const previous=window.ContentHubSocial.hydrate;
  window.ContentHubSocial.hydrate=(root,key)=>{
    previous(root,key);
    if(!homes.includes(key.split('-')[0]))return;
    if(saved.has(key))root.querySelector('.fui-main').outerHTML=saved.get(key);
    const home=key.split('-')[0];
    if(root.closest('#source-social')){
      document.querySelectorAll('[data-social-view]').forEach(b=>{const active=b.dataset.socialView===home;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});
      document.getElementById('social-panel').setAttribute('aria-labelledby','social-tab-'+home);
    }
  };
  function download(value,filename,type='text/plain'){
    const url=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function arrange(root){
    const rows=[...root.querySelectorAll('[data-vertical-record]')],groups=new Map();
    rows.forEach(row=>{if(!groups.has(row.parentElement))groups.set(row.parentElement,[]);groups.get(row.parentElement).push(row);});
    groups.forEach((items,parent)=>{
      const absolute=items.filter(e=>getComputedStyle(e).position==='absolute');if(!absolute.length)return;
      let top=Math.min(...absolute.map(e=>parseFloat(getComputedStyle(e).top)||0));
      absolute.forEach(row=>{row.style.top=top+'px';top+=(parseFloat(getComputedStyle(row).height)||76)+1;});
      parent.style.minHeight=top+'px';
    });
  }
  document.addEventListener('input',e=>{
    const root=e.target.closest('.fui-root');if(!root||!homes.includes(root.dataset.screen.split('-')[0]))return;
    if(e.target.hasAttribute('data-vertical-search')){
      const q=e.target.value.trim().toLowerCase();root.querySelectorAll('[data-vertical-record]').forEach(row=>row.hidden=!text(row).toLowerCase().includes(q));
    }else if(e.target.closest('[contenteditable]'))remember(root);
  });
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-vertical-action]');if(!b)return;
    const root=b.closest('.fui-root'),host=root?.closest('.fui-host');if(!root||!host)return;
    e.preventDefault();e.stopPropagation();
    const action=b.dataset.verticalAction,key=root.dataset.screen,go=v=>window.ContentHubUI.mount(host,v);
    if(action==='creator'){go('influencer-detail');return;}
    if(action==='select'){
      root.querySelectorAll('[data-vertical-record]').forEach(row=>row.setAttribute('aria-selected',String(row===b)));remember(root);return;
    }
    if(action==='filter'){
      const value=text(b).toLowerCase();b.parentElement.querySelectorAll('[data-vertical-action="filter"]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      root.querySelectorAll('[data-vertical-record]').forEach(row=>row.hidden=value!=='all'&&!text(row).toLowerCase().includes(value));return;
    }
    if(action==='publish'){
      const status=named(root,'Field · STATUS & VISIBILITY')?.querySelector('p');if(status)status.textContent='Published · Internal Hub';
      (b.querySelector('p')||b).textContent='Published in Hub';remember(root);return;
    }
    const editor=root.querySelector('[data-vertical-editor]');
    if(action==='preview'&&editor){const editing=editor.getAttribute('contenteditable')==='true';editor.setAttribute('contenteditable',String(!editing));b.setAttribute('aria-pressed',String(editing));(b.querySelector('p')||b).textContent=editing?'Edit article':'Preview';return;}
    if(['bold','italic','link','add-block'].includes(action)&&editor){
      editor.focus({preventScroll:true});
      if(action==='add-block'){const p=document.createElement('p');p.contentEditable='true';p.textContent='';p.appendChild(document.createElement('br'));editor.appendChild(p);const range=document.createRange();range.selectNodeContents(p);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);}
      else if(action==='link'){const selection=getSelection();if(selection?.toString()&&editor.contains(selection.anchorNode)){document.execCommand('createLink',false,'#');}}
      else document.execCommand(action,false);
      remember(root);return;
    }
    if(action==='download'){download(text(editor||root.querySelector('.fui-main')),'content-hub-'+key+'.txt');return;}
    if(action==='prompt'||action==='keywords'){
      const topic=named(root,'Section - Topic')||named(root,'Row - Topic');
      const value=text(topic?.querySelector('[contenteditable]'))||'the selected topic';
      const output=named(root,action==='keywords'?'Section - Keywords':'Section - Generated prompt')||named(root,'Row - Generated prompt');
      const ps=output?.querySelectorAll(':scope > p');
      if(ps?.length>1)ps[ps.length-1].textContent=action==='keywords'?value+' / '+value+' guide / '+value+' routine':'Prepare '+(key.startsWith('email')?'email subject lines':key.startsWith('pr')?'a press brief':'a content brief')+' about '+value+'. Include the audience, objective, key messages and a clear next step.';
      remember(root);return;
    }
    if(action==='new-record'){
      const seed=root.querySelector('[data-vertical-record]');if(!seed)return;
      const row=seed.cloneNode(true);row.removeAttribute('data-node-id');row.querySelectorAll('[data-node-id]').forEach(n=>n.removeAttribute('data-node-id'));
      row.querySelectorAll('button').forEach(n=>n.remove());row.removeAttribute('data-vertical-action');row.removeAttribute('role');row.removeAttribute('tabindex');row.removeAttribute('aria-label');row.hidden=false;
      const fields=row.querySelectorAll('p');fields.forEach((p,i)=>{p.textContent=i===0?'Untitled '+text(b).replace(/^New /i,'').toLowerCase():/^\d/.test(text(p))?'0':'—';p.contentEditable='true';p.setAttribute('contenteditable','true');p.setAttribute('role','textbox');p.setAttribute('aria-label',i===0?'Name':'Record field '+i);});
      seed.parentElement.appendChild(row);arrange(root);remember(root);fields[0]?.focus({preventScroll:true});return;
    }
    if(action==='delete-record'||action==='delete-selected'){
      const row=action==='delete-record'?b.closest('[data-vertical-record]'):root.querySelector('[data-vertical-record][aria-selected=true]')||root.querySelector('[data-vertical-record]');
      row?.remove();arrange(root);remember(root);return;
    }
    if(action==='add-step'){
      const steps=[...root.querySelectorAll('[data-name^="Section - Step "]')],seed=steps.at(-1);if(!seed)return;
      const row=seed.cloneNode(true);row.dataset.name='Section - Step '+(steps.length+1);row.removeAttribute('data-node-id');row.querySelectorAll('[data-node-id]').forEach(n=>n.removeAttribute('data-node-id'));
      const ps=row.querySelectorAll('p');ps[0].textContent='Step '+(steps.length+1);ps[1].textContent='Describe the email and timing';ps[1].setAttribute('contenteditable','true');
      const style=getComputedStyle(seed),bottom=(parseFloat(style.top)||0)+(parseFloat(style.height)||100)+12;row.style.top=bottom+'px';seed.after(row);
      const height=bottom+(parseFloat(style.height)||100)+80;seed.parentElement.style.height=height+'px';b.style.top=(height-54)+'px';remember(root);return;
    }
    if(action==='import-step'&&text(b).startsWith('1.')){
      const input=document.createElement('input');input.type='file';input.accept='.csv,text/csv';input.addEventListener('change',async()=>{
        const file=input.files?.[0];if(!file)return;const csv=await file.text();host._verticalCSV={name:file.name,rows:csv.trim().split(/\r?\n/)};
        const preview=named(root,'Section - Preview');const p=preview?.querySelector('p:last-child');if(p)p.textContent=file.name+' · '+Math.max(0,host._verticalCSV.rows.length-1)+' rows loaded';remember(root);
      });input.click();return;
    }
    if(action==='import'){
      const output=named(root,'Section - Expected result');const p=output?.querySelector('p:last-child');if(p)p.textContent=host._verticalCSV?Math.max(0,host._verticalCSV.rows.length-1)+' rows staged locally. No contacts were sent.':'Choose a CSV in step 1 to preview your contacts.';remember(root);
    }
  });
  document.addEventListener('keydown',e=>{const el=e.target.closest('[data-vertical-action]');if(el&&el.tagName!=='BUTTON'&&!e.target.closest('[contenteditable]')&&['Enter',' '].includes(e.key)){e.preventDefault();el.click();}});
})();



/* Source components + local prototype behavior. No screenshot interaction layers. */
(()=>{
'use strict';
const screens=window.ContentHubScreens;
const aliases={overview:'hero',attention:'hero',idea:'ideas',research:'resources',strategy:'workspace',brief:'docs',plan:'sheets',tasks:'board',assign:'people',create:'draft',assets:'content-library',insights:'analytics',analyse:'analytics',capacity:'people',comments:'draft',blocked:'workspace',track:'board',approve:'reviews',publishing:'calendar',publish:'calendar'};
const state={edits:new Map(),approved:new Set(),assignment:false};
const resolve=key=>aliases[key]||key;
const txt=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
const node=(root,id)=>root.querySelector('[data-node-id="'+id+'"],[data-legacy-node-id="'+id+'"]');
const name=(root,n)=>root.querySelector('[data-name="'+n+'"]');
// Keep original Figma geometry, but give its scaled pixels their own layout box.
// Measure overflow too: the source's absolutely positioned content can extend
// beyond the nominal artboard. A fixed-width calculation would crop those controls.
function layout(host){
 const viewport=host?.querySelector('.fui-viewport');if(!viewport)return;
 const fit=viewport.firstElementChild,plane=fit.firstElementChild;
 const available=viewport.clientWidth;if(!available)return;
 const width=Math.max(host.dataset.shell==='full'?1440:1148,plane.offsetWidth,plane.scrollWidth);
 const height=Math.max(plane.offsetHeight,plane.scrollHeight);
 const fillWidth=host.dataset.fitMode==='width';
 const scale=host.dataset.actualSize==='true'?1:fillWidth
   ?Math.max(available,Math.min(960,width))/width
   :Math.min(1,available/width,viewport.clientHeight/height);
 plane.style.setProperty('--fui-scale',String(scale));
 fit.style.width=(fillWidth?Math.ceil(width*scale):Math.min(available,width*scale))+'px';
 fit.style.height=Math.ceil(height*scale)+'px';
 if(!fillWidth)viewport.scrollLeft=0;
}
const observer=typeof ResizeObserver==='function'?new ResizeObserver(entries=>entries.forEach(e=>layout(e.target.closest('.fui-host')))):null;
const contentObservers=new WeakMap(),pendingLayouts=new Set();let layoutFrame=0;
function queueLayout(host){
 if(!host)return;pendingLayouts.add(host);if(layoutFrame)return;
 layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;pendingLayouts.forEach(h=>{if(h.isConnected)layout(h);});pendingLayouts.clear();});
}
window.addEventListener('resize',()=>document.querySelectorAll('.fui-host').forEach(queueLayout));
document.fonts?.ready.then(()=>document.querySelectorAll('.fui-host').forEach(queueLayout));
document.addEventListener('load',e=>{if(e.target instanceof Element)queueLayout(e.target.closest('.fui-host'));},true);
function mount(host,key,options={}){
 if(!host)return;key=resolve(key);if(!screens[key])key='hero';
 window.ContentHubLatestUI?.apply(window,key);
 host.classList.add('fui-host');host.dataset.screen=key;host.dataset.shell=options.shell||host.dataset.shell||'main';
 const entry=screens[key];const full=host.dataset.shell==='full';
 host.querySelectorAll('.fui-viewport,.fui-plane').forEach(el=>observer?.unobserve?.(el));
 contentObservers.get(host)?.disconnect();
 window.ContentHubMotion?.dispose(host.querySelector('.fui-root'));
 host.innerHTML='<div class="fui-viewport" tabindex="0" role="region" aria-label="'+({hero:'Command Center',people:'People and capacity',docs:'Document Editor',sheets:'Sheet Editor',canvas:'Creative Direction Board'}[key]||key)+' product workspace"><div class="fui-fit"><div class="fui-plane '+(full?'fui-full':'fui-content')+'">'+(full?entry.html:'<div class="fui-root" data-screen="'+key+'">'+entry.main+'</div>')+'</div></div></div>';
 const root=host.querySelector('.fui-root');
 // Source main content becomes normal flow inside a bounded, independently scrolling frame.
 if(full){const main=root.querySelector('.fui-main');const rail=root.querySelector('.fui-rail');if(main&&rail)root.insertBefore(rail,main);}
 for(const [id,value] of state.edits){const el=node(root,id);if(el&&el.matches('[contenteditable]'))el.textContent=value;}
 root.querySelectorAll('button').forEach(b=>{b.title=b.getAttribute('aria-label')||txt(b);});
 hydrate(root,key);layout(host);
 window.ContentHubMotion?.screen(root);
 host.querySelectorAll('.fui-viewport,.fui-plane').forEach(el=>observer?.observe(el));
 if(typeof MutationObserver==='function'){
  const contentObserver=new MutationObserver(()=>queueLayout(host));
  contentObserver.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['style','class','hidden']});
  contentObservers.set(host,contentObserver);
 }
}
function hydrate(root,key){
 window.ContentHubSocial?.hydrate(root,key);
 const interactive=(id,action,label)=>{const el=node(root,id);if(!el)return null;el.dataset.fuiAction=action;el.tabIndex=0;el.setAttribute('role','button');if(label)el.setAttribute('aria-label',label);return el;};
 const configuration=(id,action,label)=>{const el=node(root,id);if(!el)return null;el.dataset.configurationAction=action;el.tabIndex=0;el.setAttribute('role','button');if(label)el.setAttribute('aria-label',label);return el;};
 const editable=(id,field,label)=>{const el=node(root,id);if(!el)return null;el.dataset.configurationField=field;el.setAttribute('contenteditable','true');el.setAttribute('role','textbox');el.setAttribute('aria-label',label);el.setAttribute('aria-multiline','true');return el;};
 // Content Hub Light v2 arrives from Figma as semantic visual groups. Restore the
 // small set of controls used by this microsite without changing source geometry.
 if(key==='people'){
  interactive('222:15910','Assign to Leena','Assign Impact report landing page to Leena');
  interactive('222:15912','Other matches','Show other assignment matches');
 }
 if(key==='custom-brand'||key==='settings'){
  configuration('222:26924','save-brand','Save guidelines');
  configuration('222:26942','view-ai','Open AI prompts');
  editable('222:26993','brand','Organisation brand guidance');
  ['222:27002','222:27008','222:27014','222:27020'].forEach(id=>{const el=configuration(id,'check','Toggle required check');if(el)el.setAttribute('aria-checked',String(id!=='222:27020'));});
 }
 if(key==='custom-ai'){
  configuration('222:27066','save-ai','Save AI prompt changes');
  configuration('222:27164','reset-ai','Reset AI guidance to default');
  editable('222:27176','ai','AI prompt guidance');
  [['222:27180','copy','Copy character limit'],['222:27183','caption','Caption character limit'],['222:27186','hashtags','Hashtag limit']].forEach(([id,field,label])=>{const el=node(root,id);if(el){el.dataset.configurationField=field;el.setAttribute('contenteditable','true');el.setAttribute('role','spinbutton');el.setAttribute('aria-label',label);}});
 }
 if(key==='review-decision'){
  interactive('222:12081','Approve move','Approve stage move');
  interactive('222:12083','Decline and return','Decline and return');
  interactive('222:12085','Delegate','Delegate to another lead');
 }
 if(key==='board'){
  const menu=name(root,'Stage menu');if(menu){menu.hidden=true;const trigger=name(root,'Filter · Stage');if(trigger){trigger.dataset.fuiAction='stage-menu';trigger.tabIndex=0;trigger.setAttribute('role','button');trigger.setAttribute('aria-expanded','false');}}
  root.querySelectorAll('[data-name^="Option ·"]').forEach(e=>{e.dataset.fuiAction='stage-filter';e.tabIndex=0;e.setAttribute('role','checkbox');e.setAttribute('aria-checked','true');});
 }
 if(key==='docs'){
  const p=[...root.querySelectorAll('p')].find(e=>txt(e)==='Evergreen Education Brief'&&!e.closest('[data-name="Document identity"]'));
  if(p){const paper=p.parentElement;paper.setAttribute('contenteditable','true');paper.role='textbox';paper.setAttribute('aria-label','Evergreen Education Brief document');paper.dataset.editDoc='';}
 }
 if(key==='reviews'){
  root.querySelectorAll('button').forEach(b=>{if(/^(Approve|Approve move|Approve & schedule)$/.test(txt(b))){const id=b.dataset.nodeId;if(state.approved.has(id)){b.textContent='Approved';b.disabled=true;}}});
 }
 if(key==='people'&&state.assignment){const el=node(root,'1:7145')||node(root,'222:15911');if(el)el.textContent='Assigned to Leena';}
 if(key==='draft'){
  for(const p of root.querySelectorAll('[data-name="field"] p')){if(txt(p).length>70){p.setAttribute('contenteditable','true');p.dataset.draftText='';p.setAttribute('aria-label','Content description');}}
 }
 if(key==='canvas')enableCanvas(root);
 if(key==='settings')root.querySelectorAll('[data-name^="Stage ·"]').forEach(row=>row.dataset.fuiRecord='');
 // Retain original link appearance and make source short navigation labels operable.
 root.querySelectorAll('[data-name^="Row ·"]').forEach(row=>{
  if(row.querySelector('button'))return;
  const label=row.dataset.name.slice(6);const routes={'Calendar':'calendar','Library':'content-library','Review Inbox':'reviews','Open campaign workspace':'workspace','Content':'board','Timeline':'calendar','Creative direction':'canvas','Insights':'analytics'};
  if(routes[label]){row.dataset.fuiGo=routes[label];row.tabIndex=0;row.setAttribute('role','button');}
 });
 const navRoutes={'Command Center':'hero','Review Inbox':'reviews','AI Assistant':'assistant','People & capacity':'people','Campaigns':'campaigns','Content':'board','Calendar':'calendar','Analytics':'analytics','Settings':'settings','Library':'content-library','Documents, slides and sheets':'resources'};
 root.querySelectorAll('[data-name^="Nav ·"]').forEach(item=>{
  const label=item.dataset.name.slice(6);if(!navRoutes[label])return;
  item.dataset.fuiGo=navRoutes[label];item.tabIndex=0;item.setAttribute('role','link');
 });
}
// Keep source rows and the add form separated when the stage count changes.
function arrangeStages(root){
 const table=name(root,'Stages table');if(!table)return;
 const rows=[...table.querySelectorAll('[data-name^="Stage ·"]')];
 rows.forEach((row,i)=>{row.style.top=(35+i*46)+'px';row.querySelector(':scope > p').textContent=String(i+1).padStart(2,'0');});
 const tableHeight=48+rows.length*46,formTop=92+tableHeight+16;
 table.style.height=tableHeight+'px';
 name(root,'Add stage inline').style.top=formTop+'px';
 name(root,'Deletion constraint').style.top=(formTop+120)+'px';
 const height=formTop+168;
 name(root,'Workstreams & Stages panel').style.height=height+'px';
 name(root,'Settings body').style.height=height+'px';
 root.querySelector('.fui-main').style.minHeight=(height+100)+'px';
 node(root,'1:9415').textContent='social · '+rows.length+' configured stages';
}
function localMenu(anchor,choices,onChoose){
 const host=anchor.closest('.fui-host');host.querySelector('.fui-menu')?.remove();
 const menu=document.createElement('div');menu.className='fui-menu';menu.setAttribute('role','menu');
 const ar=anchor.getBoundingClientRect(),hr=host.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(ar.left-hr.left,host.clientWidth-225))+'px';menu.style.top=Math.max(8,Math.min(ar.bottom-hr.top+6,host.clientHeight-200))+'px';
 choices.forEach(label=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('role','menuitem');b.onclick=()=>{onChoose(label);menu.remove();};menu.appendChild(b);});
 host.appendChild(menu);menu.firstElementChild?.focus();
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.remove();anchor.focus();}});
}
function download(filename,content,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
async function copy(button,value){try{await navigator.clipboard.writeText(value);const p=button.querySelector('p')||button;const previous=p.textContent;p.textContent='Copied';setTimeout(()=>{if(p.isConnected)p.textContent=previous;},1300);}catch{localMenu(button,['Copy unavailable in this preview'],()=>{});}}
function filter(root,query){const q=query.trim().toLowerCase();let rows=[...root.querySelectorAll('[data-fui-record]')];if(!rows.length){rows=[...root.querySelectorAll('[data-name^="Row ·"],[data-name="card"]')];}rows.forEach(row=>row.hidden=q!==''&&!txt(row).toLowerCase().includes(q));}
function enableCanvas(root){
 let drag=null;
 root.addEventListener('pointerdown',e=>{const card=e.target.closest('[data-canvas-card]');if(!card||e.target.closest('button'))return;const rect=card.getBoundingClientRect();drag={card,x:e.clientX,y:e.clientY,l:parseFloat(card.style.left)||parseFloat(getComputedStyle(card).left)||0,t:parseFloat(card.style.top)||parseFloat(getComputedStyle(card).top)||0,scale:rect.width/(card.offsetWidth||rect.width)};card.setPointerCapture(e.pointerId);});
 root.addEventListener('pointermove',e=>{if(!drag)return;drag.card.style.left=Math.max(0,drag.l+(e.clientX-drag.x)/drag.scale)+'px';drag.card.style.top=Math.max(0,drag.t+(e.clientY-drag.y)/drag.scale)+'px';});
 root.addEventListener('pointerup',()=>drag=null);
 root.addEventListener('keydown',e=>{const card=e.target.closest('[data-canvas-card]');if(!card||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const p=(e.key==='ArrowLeft'||e.key==='ArrowRight')?'left':'top';const d=['ArrowLeft','ArrowUp'].includes(e.key)?-10:10;card.style[p]=Math.max(0,(parseFloat(card.style[p])||parseFloat(getComputedStyle(card)[p])||0)+d)+'px';});
}
function action(b,host,root,key){
 const a=b.dataset.fuiAction,t=txt(b);const go=k=>mount(host,k);
 if(a==='group'){
 const groups={'WORKFLOW':['Pipeline','Content Calendar','My work','Ideas','Personal Notes','My Time Off','Review Inbox','AI Assistant'],'TEAM':['People & capacity'],'RESOURCES AND TOOLS':['Resources Hub','Documents, slides and sheets'],'LIBRARY AND PLANNING':['Campaigns','Ad Library','Library'],'INSIGHTS':['Analytics'],'SYSTEM':['Settings','Brand Guidelines','AI Prompts'],'VERTICALS':['Social Media','LinkedIn','Blog','Email','Website','Performance Marketing','Influencer & UGC','Outreach','PR & Earned Media','Manage verticals']};
 const map={'Pipeline':'board','Content Calendar':'calendar','My workspace':'workspace','Review Inbox':'reviews','AI Assistant':'assistant','People & capacity':'people','Resources Hub':'resources','Documents, slides and sheets':'resources','Campaigns':'campaigns','Ad Library':'library','Library':'content-library','Analytics':'analytics','Settings':'settings','Social Media':'social','LinkedIn':'linkedin','Manage verticals':'verticals','Website':'board','Email':'board'};
 localMenu(b,groups[b.dataset.navGroup||t.toUpperCase()]||['Command Center'],v=>go(window.ContentHubLatestUI?.nav[v]||map[v]||'hero'));return;
 }
 if(a==='workspace-switch'){localMenu(b,['All workspaces','Social Media','Website','Email'],v=>{(b.querySelector('p')||b).textContent=v+'   ▾';});return;}
 if(a==='conversation'){
  const label=txt(b.querySelector('p'));const title=node(root,'1:9214');if(title)title.textContent=label;
  root.querySelectorAll('[data-fui-action="conversation"]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  const input=root.querySelector('[data-fui-compose]');if(input){input.value=label;input.focus();}return;
 }
 if(a==='stage-menu'){const menu=name(root,'Stage menu');menu.hidden=!menu.hidden;b.setAttribute('aria-expanded',String(!menu.hidden));return;}
 if(a==='stage-filter'){const selected=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(selected));const stage=t.replace(/\d+.*$/,'').trim().toLowerCase();root.querySelectorAll('[data-name="card"]').forEach(card=>{if(txt(card).toLowerCase().includes(stage))card.hidden=!selected;});return;}
 if(/^(Copy|Share)/.test(a)){copy(b,a==='Copy answer'?txt(name(root,'Grounded answer')):location.href.split('#')[0]+'#'+key);return;}
 if(/Export CSV|Weekly report/.test(a)){const rows=key==='sheets'?[...root.querySelectorAll('[data-name^="Row "]')].map(r=>[...r.children].map(c=>'"'+txt(c).replaceAll('"','""')+'"').join(',')):['Metric,Value','Published,38','Average cycle time,6.4 days','Items in review,9','Approval rate,82%'];download('content-hub-'+key+'.csv',rows.join('\n'),'text/csv');return;}
 if(a==='Download'){download('evergreen-education-brief.txt',txt(root.querySelector('[data-edit-doc]')));return;}
 if(a==='Assign to Leena'){state.assignment=true;(b.querySelector('p')||b).textContent='Assigned to Leena';b.disabled=true;b.setAttribute('aria-disabled','true');return;}
 if(a==='Other matches'){localMenu(b,['Leena Thomas · 79%','Sara Kim · 68%','Ravi Menon · 51%'],v=>{const el=node(root,'1:7139')||node(root,'222:15905');if(el)el.textContent=v.split(' ·')[0];const label=node(root,'1:7145')||node(root,'222:15911')||b;(label.querySelector?.('p')||label).textContent='Assign to '+v.split(' ')[0];});return;}
 if(/^Approve/.test(a)){state.approved.add(b.dataset.nodeId);(b.querySelector('p')||b).textContent='Approved';b.disabled=true;b.setAttribute('aria-label','Approved');return;}
 if(/^Decline/.test(a)){(b.querySelector('p')||b).textContent='Declined';b.disabled=true;return;}
 if(/^Delegate|^Assign\b/.test(a)){localMenu(b,['Aisha Kapoor','Neha Rao','Martin Lee','Leena Thomas'],v=>{(b.querySelector('p')||b).textContent=v;});return;}
 if(a==='Review next →'){const target=root.querySelector('button[data-fui-action^="Approve"]:not(:disabled)');target?.focus();return;}
 if(a==='Edit'&&key==='settings'){const row=b.closest('[data-name^="Stage ·"]');if(row){const fields=[...row.querySelectorAll(':scope > p')];fields.slice(1).forEach(p=>{p.setAttribute('contenteditable','true');p.setAttribute('role','textbox');});fields[1]?.focus();(b.querySelector('p')||b).textContent='Save';b.dataset.fuiAction='save-stage';}return;}
 if(a==='save-stage'){const row=b.closest('[data-name^="Stage ·"]');row.querySelectorAll('[contenteditable]').forEach(p=>{p.setAttribute('contenteditable','false');state.edits.set(p.dataset.nodeId,p.textContent);});(b.querySelector('p')||b).textContent='Edit';b.dataset.fuiAction='Edit';return;}
 if(a==='Delete'&&key==='settings'){b.closest('[data-name^="Stage ·"]')?.remove();arrangeStages(root);return;}
 if(a==='Add'&&key==='settings'){
  const input=root.querySelector('[data-stage-field="name"]');if(!input?.value.trim()){input?.focus();return;}
  const table=name(root,'Stages table');
  const seed=table.querySelector('[data-name^="Stage ·"]')||document.createRange().createContextualFragment(screens.settings.main).querySelector('[data-name^="Stage ·"]');
  const row=seed.cloneNode(true);row.dataset.name='Stage · '+input.value.trim();
  row.removeAttribute('data-node-id');row.querySelectorAll('[data-node-id]').forEach(n=>n.removeAttribute('data-node-id'));
  row.querySelectorAll('[contenteditable]').forEach(n=>n.setAttribute('contenteditable','false'));
  const ps=row.querySelectorAll(':scope > p');ps[1].textContent=input.value.trim();ps[2].textContent=root.querySelector('[data-stage-field="slug"]').value.trim()||input.value.trim().toLowerCase().replaceAll(' ','-');
  const color=root.querySelector('[data-stage-field="color"]').value.trim()||'#6B7280';
  if(/^#[0-9a-f]{6}$/i.test(color)){ps[3].textContent=color.toUpperCase();name(row,'Swatch').style.backgroundColor=color;}
  const badge=row.querySelector('[data-name^="Badge ·"]');badge.dataset.name='Badge · No';badge.querySelector('p').textContent='No';
  table.appendChild(row);arrangeStages(root);root.querySelectorAll('[data-stage-field]').forEach(e=>e.value='');return;
 }
 if(a==='Cancel'&&key==='settings'){root.querySelectorAll('[data-stage-field]').forEach(e=>e.value='');return;}
 if(/New chat/.test(a)){const field=root.querySelector('[data-fui-compose]');if(field){field.value='';field.focus();}const title=node(root,'1:9214');if(title)title.textContent='New conversation';return;}
 if(a==='Send'){
  const field=root.querySelector('[data-fui-compose]');if(!field?.value.trim()){field?.focus();return;}
  const user=name(root,'User Message');const paragraph=user?.querySelector('p:last-child');if(paragraph)paragraph.textContent=field.value.trim();
  const reply=node(root,'1:9230');if(reply)reply.textContent='This preview can open the records shown here. Review the connected work before making changes.';
  const query=field.value;field.value='';localMenu(b,/asset|creative/i.test(query)?['Open Ad Library','Open campaign']:['Open Review Inbox','Open People & capacity','Open campaign'],v=>go(v.includes('Review')?'reviews':v.includes('capacity')?'people':v.includes('Library')?'library':'workspace'));return;
 }
 if(a==='Collapse rail'){const rail=name(root,'Conversation Rail');if(rail)rail.hidden=!rail.hidden;return;}
 if(['Attach','Select Files','Image'].includes(a)){const f=document.createElement('input');f.type='file';f.accept=a==='Image'?'image/*':'*/*';f.onchange=()=>{if(f.files[0])(b.querySelector('p')||b).textContent=f.files[0].name;};f.click();return;}
 if(a==='Post'){const input=root.querySelector('[data-fui-compose]');if(input?.value.trim()){const discussion=name(root,'Composer');const p=document.createElement('p');p.className='fui-local-comment';p.textContent=input.value;discussion?.after(p);input.value='';}return;}
 if(a==='Revoke'){const p=[...root.querySelectorAll('p')].find(e=>txt(e)==='Link active');if(p)p.textContent='Link revoked';(b.querySelector('p')||b).textContent='Revoked';b.disabled=true;return;}
 if(['Undo','Redo'].includes(a)){document.execCommand(a.toLowerCase());return;}
 if(a==='Comment'){const paper=root.querySelector('[data-edit-doc]')||root.querySelector('[data-sheet-cell]');paper?.focus();return;}
 if(key==='canvas'&&['Select','Hand','Theme','Sub-theme','Note','Shape','Text','Table','Link'].includes(a)){
  root.querySelectorAll('[data-name="Canvas tools"] button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  if(['Note','Text','Theme','Sub-theme'].includes(a)){const area=name(root,'Creative direction canvas');const card=root.querySelector('[data-canvas-card]').cloneNode(true);card.dataset.name='Board card · New '+a;card.style.left='80px';card.style.top='430px';card.querySelectorAll('p').forEach((p,i)=>{p.textContent=i===0?a:i===1?'Write your '+a.toLowerCase():'';p.setAttribute('contenteditable','true');});area.appendChild(card);}return;
 }
 if(key==='sheets'&&['Content plan','Budget','Assets','Placements'].includes(a)){root.querySelectorAll('[data-name="Sheet tabs"] button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));const title=[...root.querySelectorAll('p')].find(p=>txt(p)==='Campaign Asset Tracker');if(title)title.textContent=a+' · Campaign Asset Tracker';return;}
 if(key==='analytics'&&/weeks$/.test(a)){b.parentElement.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));return;}
 if(a==='Version history'){const panel=name(root,'Field · Version history');panel?.setAttribute('tabindex','-1');panel?.focus();return;}
 if(a==='View summary'||a==='Summary'){go('creative-summary');return;}
 if(key==='reviews'&&/^(All ·|Stage moves|Ad review|Ideas|Proposals|Polls)/.test(a)){filter(root,a.startsWith('All')?'':a.startsWith('Stage')?'STAGE MOVE':a.startsWith('Ad')?'AD REVIEW':a.startsWith('Ideas')?'IDEA':a.startsWith('Proposals')?'PROPOSAL':'POLL');return;}
 if(a==='Only mine'||a==='My queue'){filter(root,'Aisha');b.setAttribute('aria-pressed','true');return;}
 if(a==='All ads'){filter(root,'');return;}
 if(['All roles','Available','All owners','All assignees','All campaigns','All themes','All formats','All priorities'].includes(a)){
  const choices=a.includes('role')?['All roles','Designer','Creator','Editor']:a.includes('campaign')?['All campaigns','Monsoon','Brand','Retargeting']:a.includes('format')?['All formats','Video','Carousel','1:1']:a==='Available'?['All people','Available','At capacity']:a.includes('priorit')?['All priorities','In review','Draft','Live']:['All','Aisha','Neha','Martin'];localMenu(b,choices,v=>{filter(root,/^All/.test(v)?'':v);(b.querySelector('p')||b).textContent=v;});return;
 }
 if(/Sort/.test(a)){const rows=[...root.querySelectorAll('[data-fui-record]')];rows.reverse().forEach(row=>row.parentElement.appendChild(row));return;}
 if(a==='Request handoff'){(b.querySelector('p')||b).textContent='Handoff requested';b.disabled=true;return;}
 if(a==='Schedule'||a==='+ Schedule content'){go('draft');return;}
 if(['‹','›','Today'].includes(a)&&key.startsWith('calendar')){const label=[...root.querySelectorAll('p')].find(p=>/August 2026/.test(txt(p)));if(label){host._dateShift=a==='Today'?0:(host._dateShift||0)+(a==='›'?1:-1);const date=new Date(2026,7,17+(key==='calendar-day'?1:7)*host._dateShift);label.textContent=date.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});root.querySelectorAll('[data-name="card"]').forEach(c=>c.hidden=host._dateShift!==0);}return;}
 // Navigation for the remaining source controls uses the corresponding original screen.
 if(/content|draft|handoff/i.test(a))go('draft');else if(/workstream|stage|styles|format/i.test(a))go('settings');else if(/review/i.test(a))go('reviews');else if(/team|person/i.test(a))go('people');else if(/template|tab|Space/i.test(a))go('resources');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fui-go],[data-fui-action]');if(!b)return;const host=b.closest('.fui-host');if(!host)return;e.preventDefault();const root=host.querySelector('.fui-root');if(b.dataset.fuiGo)mount(host,b.dataset.fuiGo);else action(b,host,root,host.dataset.screen);});
document.addEventListener('input',e=>{const root=e.target.closest('.fui-root');if(!root)return;if(e.target.hasAttribute('data-fui-search'))filter(root,e.target.value);if(e.target.matches('[contenteditable]')&&e.target.dataset.nodeId)state.edits.set(e.target.dataset.nodeId,e.target.textContent);});
document.addEventListener('keydown',e=>{const b=e.target.closest('[data-fui-go],[data-fui-action],[data-configuration-action]');if(b&&b.tagName!=='BUTTON'&&['Enter',' '].includes(e.key)){e.preventDefault();b.click();}if(e.key==='Escape')document.querySelectorAll('.fui-menu').forEach(m=>m.remove());});
document.addEventListener('click',e=>{if(!e.target.closest('.fui-menu,[data-fui-action],[data-social-action]'))document.querySelectorAll('.fui-menu').forEach(m=>m.remove());});
window.ContentHubUI={mount,resolve,state};
})();

