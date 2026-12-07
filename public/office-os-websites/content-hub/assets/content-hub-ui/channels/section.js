(() => {
  'use strict';
  const section=document.getElementById('verticals'),frame=document.getElementById('channel-frame');
  const tabs=[...section.querySelectorAll('[data-channel]')],panel=section.querySelector('[role=tabpanel]');
  const home=section.querySelector('.channel-viewport'),dialog=document.getElementById('channel-dialog');
  const open=section.querySelector('.channel-open'),zoom=document.getElementById('channel-zoom');
  const details={
    verticals:['Workspaces & verticals','Give each channel its own stages, owner and members.'],
    social:['Social Media','Plan platform-specific content and keep formats, feedback and publishing work together.'],
    linkedin:['LinkedIn','Coordinate profiles, posts and reshares in the same channel workspace.'],
    blog:['Blog','Bring articles, editorial reviews, content refreshes and SEO into one view.'],
    email:['Email','Keep campaigns, lists, flows and templates connected to the work.'],
    website:['Website','Organise pages, publishing readiness, SEO and redirects.'],
    performance:['Performance Marketing','Connect campaigns, ad creative, audiences, experiments and learnings.'],
    influencer:['Influencer & UGC','Keep creators, content submissions and usage rights together.'],
    outreach:['Outreach','Organise contacts, sequences and templates alongside campaign activity.'],
    pr:['PR & Earned Media','Coordinate outlets, contacts, mentions and media kits.']
  };
  let selected='verticals',ready=false;
  const client=window.ContentHubPreviewClient.connect(frame);
  function paint(key){
    if(!details[key])return;selected=key;
    tabs.forEach(t=>{const active=t.dataset.channel===key;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1});
    panel.setAttribute('aria-labelledby','channel-tab-'+key);
    section.querySelector('#channel-name').textContent=details[key][0];
    section.querySelector('#channel-description').textContent=details[key][1];
    frame.title='Content Hub · '+details[key][0];
    zoom.setAttribute('aria-pressed','false');zoom.textContent='Actual size';
  }
  function select(key){paint(key);if(ready)client.send('select',key)}
  tabs.forEach(t=>t.addEventListener('click',()=>select(t.dataset.channel)));
  section.querySelector('.channel-tabs').addEventListener('keydown',e=>{
    const index=tabs.indexOf(e.target);if(index<0)return;
    let next;if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else if(e.key==='ArrowRight')next=(index+1)%tabs.length;else if(e.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;else return;
    e.preventDefault();tabs[next].focus({preventScroll:true});select(tabs[next].dataset.channel);
  });
  function connect(event){
    const first=!ready;ready=true;
    section.querySelector('.channel-load').hidden=true;
    if(first&&event.detail.screen!==selected)client.send('select',selected);
    client.send('fit');
  }
  frame.addEventListener('content-hub:preview-ready',connect);
  frame.addEventListener('content-hub:preview-error',()=>{
      ready=false;
      const notice=section.querySelector('.channel-load');
      notice.hidden=false;notice.replaceChildren();
      const retry=document.createElement('button');retry.type='button';retry.textContent='Reload workspace';
      retry.addEventListener('click',()=>{ready=false;frame.src=frame.src});notice.append(retry);
  });
  frame.addEventListener('content-hub:channel',event=>{if(ready)paint(event.detail.key)});
  // The dialog is the inline product panel: promotion to the top layer preserves the live iframe.
  open.addEventListener('click',()=>{dialog.removeAttribute('open');dialog.dataset.expanded='true';dialog.setAttribute('role','dialog');dialog.showModal();client.send('fit')});
  document.getElementById('channel-close').addEventListener('click',()=>dialog.close());
  zoom.addEventListener('click',()=>{const actual=zoom.getAttribute('aria-pressed')!=='true';zoom.setAttribute('aria-pressed',String(actual));zoom.textContent=actual?'Fit to window':'Actual size';client.send('actual',actual)});
  dialog.addEventListener('close',()=>{dialog.dataset.expanded='false';dialog.setAttribute('role','region');dialog.setAttribute('open','');zoom.setAttribute('aria-pressed','false');zoom.textContent='Actual size';client.send('actual',false);open.focus({preventScroll:true})});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
})();
