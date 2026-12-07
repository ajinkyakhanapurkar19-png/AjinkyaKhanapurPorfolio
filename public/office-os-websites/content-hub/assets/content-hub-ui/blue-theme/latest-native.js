/* One current Figma source for inline previews and expanded product views. */
(() => {
  'use strict';
  const flat=n=>(n?.textContent||'').replace(/\s+/g,' ').trim();
  const nav={
    'Command Center':'hero','Campaigns':'campaigns','Pipeline':'board','Content Calendar':'calendar','Calendar':'calendar','My work':'my-work','My Work':'my-work','Ideas':'ideas','Review Inbox':'reviews','Review inbox':'reviews','AI Assistant':'assistant','Analytics':'analytics','Resource Hub':'resources','Resources Hub':'resources','Templates':'templates','Ad Library':'library','Library':'content-library','Social Media':'social','LinkedIn':'linkedin','Blog':'blog','Blogs':'blog','Email':'email','Website':'website','Performance Marketing':'performance','Influencer & UGC':'influencer','Outreach':'outreach','PR & Earned Media':'pr','Settings':'settings','Workspaces':'verticals','Manage verticals':'verticals','Brand Guidelines':'custom-brand','AI Prompts':'custom-ai','Workspaces & Stages':'settings','Workstreams & Stages':'settings','People & capacity':'people'
  };
  Object.assign(nav,{'Performance marketing':'performance','Influencer and UGC':'influencer','PR and Earned Media':'pr','Personal Notes':'personal-notes','My Time Off':'time-off','Notifications':'notifications','Magnific AI':'magnific','Social Feed':'social-feed'});
  const local={Overview:null,Pipeline:'board',Calendar:'calendar',Library:'content-library',Analytics:'analytics','Ad Library':'library','Ads Manager':'library'};
  const channelTools={social:{Batch:'social-batch',Series:'social-series',Hashtags:'social-hashtags',Trends:'social-trends'},linkedin:{Profiles:'linkedin-profiles',Reshares:'linkedin-reshares',Performance:'analytics'},blog:{Refresh:'blog-refresh',SEO:'blog-seo',Articles:'blog-articles'},email:{Lists:'email-lists',Flows:'email-flows',Templates:'email-templates'},website:{Pages:'website-pages',SEO:'website-seo',Redirects:'website-redirects',Performance:'analytics'},performance:{Experiments:'performance-experiments',Audiences:'performance-audiences',Learnings:'performance-learnings'},influencer:{Creators:'influencer-creators','UGC Inbox':'influencer-inbox'},outreach:{Sequences:'outreach-sequences',Templates:'outreach-templates',Contacts:'outreach-contacts',Import:'outreach-import'},pr:{Outlets:'pr-outlets',Contacts:'pr-contacts',Mentions:'pr-mentions','Media Kits':'pr-kits'}};
  function go(node,route){if(!node||!route)return;node.dataset.fuiGo=route;node.removeAttribute('data-fui-action');node.setAttribute('role','link');node.tabIndex=0;}
  function apply(win,requested){
    if(!win.ContentHubScreens||!win.ContentHubCurrentScreens)return;
    if(!win.__contentHubLatestOriginal){
      win.__contentHubLatestOriginal={...win.ContentHubScreens};
      win.__contentHubLatestPrepared=new Set();win.__contentHubLatestApplied=[];
      Object.assign(win.ContentHubScreens,win.ContentHubCurrentScreens);
    }
    if(!requested||win.__contentHubLatestPrepared.has(requested))return;
    const doc=win.document,transfers=[];
    for(const [key,entry] of Object.entries(win.ContentHubCurrentScreens)){
      if(key!==requested)continue;
      const old=doc.createElement('template'),fresh=doc.createElement('template');
      old.innerHTML=win.__contentHubLatestOriginal[key]?.html||'';fresh.innerHTML=entry.html;
      const previous=[...old.content.querySelectorAll('[data-node-id]')],byId=new Map(previous.map(n=>[n.dataset.nodeId,n])),byName=new Map(),byText=new Map(),uniqueName=new Map();
      for(const n of previous){const name=n.dataset.name;if(name)uniqueName.set(name,uniqueName.has(name)?null:n);}
      for(const n of previous){const text=flat(n);if(n.dataset.name){const id=n.dataset.name+'\0'+text;if(!byName.has(id))byName.set(id,n)}if(text&&text.length<160){const id=n.tagName+'\0'+text;if(!byText.has(id))byText.set(id,n);else byText.set(id,null)}}
      let copied=0;
      for(let node of [...fresh.content.querySelectorAll('[data-node-id]')]){
        const text=flat(node),prior=byId.get(node.dataset.nodeId)||byName.get(node.dataset.name+'\0'+text)||byText.get(node.tagName+'\0'+text)||uniqueName.get(node.dataset.name);
        if(prior){
          if(prior.dataset.nodeId!==node.dataset.nodeId)node.dataset.legacyNodeId=prior.dataset.nodeId;
          if(['INPUT','TEXTAREA','BUTTON'].includes(prior.tagName)&&node.tagName!==prior.tagName){
            const control=doc.createElement(prior.tagName.toLowerCase());for(const a of node.attributes)control.setAttribute(a.name,a.value);
            if(prior.tagName==='INPUT')control.setAttribute('value',prior.value||text);else control.innerHTML=node.innerHTML;
            node.replaceWith(control);node=control;
          }
          for(const a of prior.attributes)if(/^(data-(fui-|canvas-|social-|vertical-|configuration-|edit-|draft-)|aria-|role$|tabindex$|contenteditable$|placeholder$|type$)/.test(a.name)){node.setAttribute(a.name,a.value);copied++}
        }
        const name=node.dataset.name||'';
        if(name.startsWith('Nav · ')||name.startsWith('Setting · ')||name.startsWith('Nav Item · ')){
          const label=name.replace(/^(Nav|Nav Item|Setting) · /,'').split(' · ')[0],route=nav[label]||nav[text];
          if(route&&win.ContentHubCurrentScreens[route]){node.dataset.fuiGo=route;node.removeAttribute('data-fui-action');node.role='link';node.tabIndex=0}
        }
        if(node.dataset.fuiGo&&!win.ContentHubCurrentScreens[node.dataset.fuiGo]&&!win.ContentHubScreens[node.dataset.fuiGo])node.removeAttribute('data-fui-go');
      }
      const root=fresh.content.firstElementChild;root.dataset.screen=key;
      const home=key.split('-')[0];
      root.querySelectorAll('[data-name^="Local Nav ·"],[data-name^="Tool ·"]').forEach(n=>{const label=n.dataset.name.split(' · ')[1],route=label==='Overview'?home:channelTools[home]?.[label]||local[label];if(win.ContentHubCurrentScreens[route])go(n,route);});
      root.querySelectorAll('[data-name^="Group header ·"]').forEach(n=>{n.dataset.fuiAction='group';n.dataset.navGroup=n.dataset.name.split(' · ')[1];n.role='button';n.tabIndex=0;});
      root.querySelectorAll('p').forEach(n=>{const route={'My work →':'my-work','Review inbox →':'reviews','Calendar →':'calendar','Pipeline →':'board','Open review':'review-decision'}[flat(n)];if(route)go(n,route);});
      if(key==='hero')go(root.querySelector('[data-name="Tab · People & capacity"]'),'people');
      if(key==='reviews'){
        root.querySelectorAll('[data-name^="Action · Review"]').forEach(n=>{
          const kind=n.dataset.name.replace('Action · Review ','');
          go(n,{'Ad review':'review-ads','Idea':'review-ideas','Proposal':'review-proposals','Poll':'review-poll'}[kind]||'review-decision');
          const row=n.parentElement?.parentElement;
          if(row&&row!==root&&flat(row).length<1000)row.dataset.fuiRecord='';
        });
        root.querySelectorAll('[data-fui-action="Review next →"]').forEach(n=>go(n,'review-decision'));
      }
      if(key.startsWith('review'))root.querySelectorAll('p').forEach(n=>{
        const route={'Assigned to me':'reviews','Requested by me':'review-requested','Submitted by me':'review-submitted','Review inbox':'reviews'}[flat(n)];
        if(route)go(n,route);
      });
      if(key==='verticals'){
        for(const [field,label] of [['name','NAME'],['icon','ICON NAME'],['owner','OWNER']]){
          const group=root.querySelector('[data-name="Field · '+label+'"]');let value=group?.querySelector('input,p');if(!value)continue;
          if(value.tagName!=='INPUT'){const input=doc.createElement('input');input.type='text';input.value=flat(value);input.style.cssText=value.style.cssText+';width:calc(100% - 22px);height:20px;padding:0;border:0;background:transparent';value.replaceWith(input);value=input}
          value.dataset.verticalField=field;value.setAttribute('aria-label','Workspace '+field);
        }
        const actions={'Add vertical':'add','Active':'active','Archived':'archived','Save identity':'save','Archive':'archive','Delete':'delete','Add member':'add-member'};
        for(const [name,action] of Object.entries(actions)){const n=root.querySelector('[data-name="'+name+'"]');if(n){n.dataset.socialAction=action;n.role='button';n.tabIndex=0}}
        root.querySelectorAll('[data-name^="Vertical ·"]').forEach(n=>{n.dataset.socialAction='select';n.role='button';n.tabIndex=0});
        root.querySelectorAll('[data-name^="Member ·"] [data-name="Remove"]').forEach(n=>{n.dataset.socialAction='remove-member';n.role='button';n.tabIndex=0});
        // Existing local editing keeps legacy ids as aliases; Figma node ids remain traceable.
        root.querySelectorAll('[data-node-id]').forEach(n=>{const id=n.dataset.nodeId.match(/^222:(\d+)$/);if(id&&+id[1]>=26378&&+id[1]<=26568)n.dataset.legacyNodeId='1:'+(+id[1]-7994)});
      }
      win.ContentHubScreens[key]={...entry,html:root.outerHTML,main:root.querySelector('.fui-main')?.outerHTML||root.innerHTML};
      win.__contentHubLatestPrepared.add(key);
      transfers.push({screen:key,source:entry.source,attributes:copied});
    }
    win.__contentHubLatestApplied.push(...transfers);
  }
  window.ContentHubLatestUI={apply,nav};
})();
