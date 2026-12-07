/* Marketing interactions. Product rendering remains in the preserved source renderer. */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const titles={command:'Command Center',creative:'Creative Intelligence',website:'Website Intelligence',pricing:'Pricing Intelligence',dossier:'Brand Dossier',profiles:'Brand Profiles',social:'Social Tracking',email:'Email Intelligence',reviews:'Reviews & Sales',news:'News Sentiments',analysis:'Brand Analysis',recommendations:'AI Advisor & Recommendations',battlecards:'Battlecards',comparison:'Brand Comparison',forecasting:'Forecasting',brands:'Brand Registry',collections:'Collections',pipeline:'Pipeline & Health','brand-config':'Brand Configuration'};
const screenPath=(route,tab,embed=true)=>'product/'+route+'.html?'+(embed?'embed=1&':'')+(tab?'tab='+encodeURIComponent(tab):'');
const imagePath=route=>'assets/previews/'+({command:'command-center',brands:'pipeline',collections:'pipeline',profiles:'dossier','brand-config':'pipeline',changelog:'pipeline'}[route]||route)+'.png';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function feedback(el){if(!reduce.matches&&document.activeElement?.matches(':focus-visible')!==true)el.animate([{opacity:.65},{opacity:1}],{duration:180,easing:'ease-out'});}
function showDialog(dialog){dialog.showModal();document.documentElement.classList.add('no-scroll');}
$$('dialog').forEach(dialog=>{dialog.addEventListener('close',()=>{document.documentElement.classList.remove('no-scroll');if(dialog.id==='product-dialog')$('#product-frame').removeAttribute('src');});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});});
function openProduct(route='command',tab='',note='Original product interface · illustrative data'){
 if(!titles[route])return;
 $('#product-title').textContent=titles[route]+(tab?' / '+tab:'');$('#product-note').textContent=note;$('#product-frame').src=screenPath(route,tab);$('#product-frame').title=titles[route]+' — original interactive product screen';$('#product-new-tab').href=screenPath(route,tab,false);showDialog($('#product-dialog'));
}
document.addEventListener('click',e=>{const p=e.target.closest('[data-product]');if(p)openProduct(p.dataset.product,p.dataset.tab||'');if(e.target.closest('[data-demo]'))showDialog($('#demo-dialog'));const close=e.target.closest('[data-close]');if(close)close.closest('dialog').close();});
/* The hero search starts the existing tour; it never creates live results. */
const competitorInput=$('#competitor'),clearSearch=$('.search-clear'),searchKind=$('#search-kind');
let searchComposing=false;
competitorInput.addEventListener('compositionstart',()=>{searchComposing=true;});
competitorInput.addEventListener('compositionend',()=>{searchComposing=false;});
function resetSearch(){competitorInput.removeAttribute('aria-invalid');$('#search-feedback').textContent='';clearSearch.hidden=!competitorInput.value;}
function goToSection(target,focus=false){
 const navHeight=$('.topnav').getBoundingClientRect().height;
 const viewportSection=target.matches('#why,#workflow')&&matchMedia('(min-width: 1100px) and (min-height: 700px)').matches;
 const top=Math.max(0,target.getBoundingClientRect().top+window.scrollY-navHeight-(viewportSection?0:18));
 if(focus){const heading=$('h2',target)||target;heading.tabIndex=-1;heading.focus({preventScroll:true});}
 window.scrollTo({top,behavior:reduce.matches?'instant':'smooth'});
}
$('#competitor-search').addEventListener('submit',e=>{
 e.preventDefault();if(searchComposing)return;
 const query=competitorInput.value.trim();
 if(!query||!/[\p{L}\p{N}]/u.test(query)){
  competitorInput.setAttribute('aria-invalid','true');$('#search-feedback').textContent='Enter a competitor brand or website to explore the platform.';competitorInput.focus();return;
 }
 competitorInput.removeAttribute('aria-invalid');
 $('#search-feedback').textContent='Explore the product tour for “'+query+'”. The screens use illustrative data; no live analysis is run.';
 selectStory(0);
 goToSection($('#why'),true);
});
competitorInput.addEventListener('input',resetSearch);
clearSearch.addEventListener('click',()=>{competitorInput.value='';resetSearch();competitorInput.focus();});
searchKind.addEventListener('change',()=>{resetSearch();competitorInput.focus();});
/* Native, keyboard-accessible navigation. */
const menu=$('.menu-toggle');menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');$('#mobile-nav').hidden=!open;});
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
 const target=$(a.getAttribute('href'));if(!target)return;e.preventDefault();
 $('#mobile-nav').hidden=true;menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation');
 goToSection(target);
 if(a.classList.contains('skip')){target.tabIndex=-1;target.focus({preventScroll:true});}
}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mobile-nav').hidden){$('#mobile-nav').hidden=true;menu.setAttribute('aria-expanded','false');menu.focus();}});
/* Shared tab behavior: roving focus, arrows, Home and End. */
function tabs(root,select){const list=$$('button[role="tab"]',root);list.forEach((b,i)=>b.addEventListener('click',()=>select(i)));root.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.key))return;const i=list.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+list.length)%list.length;select(n);list[n].focus({preventScroll:true});if(root.scrollWidth>root.clientWidth)root.scrollTo({left:list[n].offsetLeft-root.offsetLeft-16,behavior:'instant'});});}
function paintTabs(root,index){$$('button[role="tab"]',root).forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});}
function swipe(el,action){let start=null;el.addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('button,input,a,gsc-product-preview,.screen-selector,.workflow-tabs'))return;start={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});el.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)action(dx<0?1:-1);start=null;},{passive:true});}
/* Problem → solution: a manual horizontal card rail with a visible next slide. */
const story=[
 {step:'THE SIGNAL',title:'The signals are everywhere.',problem:'An ad library in one tab. A pricing page in another. Social posts, emails, and news somewhere else.',solution:'Bring competitor activity together. Start with the evidence in view.',route:'command',action:'Explore signals',fragment:'card/brand-overview',width:664},
 {step:'THE CONTEXT',title:'A change isn’t the whole story.',problem:'A new offer or advertisement tells you little without the product, website, and brand activity around it.',solution:'Connect the ads, products, prices, and website activity behind a brand.',route:'dossier',action:'Explore a dossier',fragment:'card/insights',width:520},
 {step:'THE INTERPRETATION',title:'Research needs a point of view.',problem:'Collecting information leaves the harder questions: what is different, what is missing, and what could change next?',solution:'Compare brands. Investigate the gaps. Put the evidence in context.',route:'comparison',action:'Compare brands',fragment:'card/insights',width:520},
 {step:'THE RESPONSE',title:'Knowing is only the beginning.',problem:'Even with the evidence in front of you, your team still needs to decide what deserves attention.',solution:'Review recommendations and their evidence. Decide what deserves your attention.',route:'recommendations',action:'View recommendations',fragment:'card/insights',width:520}
];
const storyTrack=$('#story-track'),storyViewport=$('#story-panel');
// Clone the first semantic card so there is still useful content before JS loads.
const storyTemplate=storyTrack.firstElementChild;
const storyCards=story.map((s,i)=>{
 const card=i===0?storyTemplate:storyTemplate.cloneNode(true);
 card.setAttribute('aria-label',(i+1)+' of '+story.length+': '+s.step.toLowerCase());
 $('.step-label',card).textContent=String(i+1).padStart(2,'0')+' / '+s.step;
 $('h3',card).textContent=s.title;$('.sr-only',card).textContent=s.problem;
 $('.signal-solution',card).textContent=s.solution;
 const action=$('.signal-action',card);action.dataset.product=s.route;
 action.replaceChildren(document.createTextNode(s.action+' '));
 const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';action.append(arrow);
 const preview=$('gsc-product-preview',card);
 preview.setAttribute('fragment',s.fragment);preview.setAttribute('detail-width',String(s.width));
 preview.src=imagePath(s.route);preview.alt='Original '+titles[s.route]+' product detail. Illustrative data.';
 $('figcaption',card).firstChild.textContent=titles[s.route]+' ';
 if(i)storyTrack.append(card);
 return card;
});
let storyIndex=0;
function positionStory(){
 const gap=parseFloat(getComputedStyle(storyTrack).columnGap)||0;
 storyTrack.style.transform='translate3d('+(-storyIndex*(storyViewport.clientWidth+gap))+'px,0,0)';
}
function selectStory(i){
 const next=Math.max(0,Math.min(story.length-1,i));
 if(next!==storyIndex&&storyCards[storyIndex].contains(document.activeElement))storyViewport.focus({preventScroll:true});
 storyIndex=next;
 storyCards.forEach((card,j)=>{card.inert=j!==storyIndex;card.setAttribute('aria-hidden',String(j!==storyIndex));});
 $('#story-count').textContent=String(storyIndex+1).padStart(2,'0')+' / '+String(story.length).padStart(2,'0');
 $$('#story-dots button').forEach((button,j)=>button.setAttribute('aria-current',String(j===storyIndex)));
 $('#story-prev').disabled=storyIndex===0;$('#story-next').disabled=storyIndex===story.length-1;
 positionStory();
}
$('#story-prev').addEventListener('click',()=>selectStory(storyIndex-1));
$('#story-next').addEventListener('click',()=>selectStory(storyIndex+1));
$$('#story-dots button').forEach((button,i)=>button.addEventListener('click',()=>selectStory(i)));
storyViewport.addEventListener('keydown',event=>{
 if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
 event.preventDefault();
 selectStory(event.key==='Home'?0:event.key==='End'?story.length-1:storyIndex+(event.key==='ArrowRight'?1:-1));
});
swipe(storyViewport,direction=>selectStory(storyIndex+direction));
new ResizeObserver(positionStory).observe(storyViewport);
selectStory(0);
/* Workflow screens retain the source route and tab names. */
const stages=[
{title:'See the activity behind the attention.',description:'Explore the creative, offers, and channel activity your competitors put into the world. Start with the source, not an assumption.',list:['Ads and creative formats','Website and pricing changes','Social, email, reviews, and news'],gain:'Your takeaway: a clearer starting point for competitor research.',views:[['Creative','creative'],['Website','website'],['Pricing','pricing'],['Social','social'],['Email','email'],['Reviews & Sales','reviews'],['News','news']]},
{title:'Follow one competitor. Connect the details.',description:'Move from a broad signal to a focused brand investigation. Bring related evidence into view without losing the competitor you’re researching.',list:['Brand Dossier and Brand Profiles','Product, website, and price views','Advertising intelligence and timeline'],gain:'Your takeaway: context around an individual competitor’s activity.',views:[['Brand Dossier','dossier'],['Brand Profiles','profiles'],['Products','dossier','Product Catalog'],['Website sections','dossier','Website Sections'],['Pricing','dossier','Pricing'],['Timeline','dossier','Timeline'],['Ad intelligence','dossier','VLM Intelligence']]},
{title:'Compare the evidence. Challenge the interpretation.',description:'Examine brand differences, investigate gaps, and explore forecast views. Keep directly observed changes separate from interpretations and possible future developments.',list:['Findings and brand comparison','Gap analysis and predictions','Pricing, creative, and launch forecasts'],gain:'Your takeaway: a structured set of questions and possibilities to evaluate.',views:[['Brand Analysis','analysis'],['Comparison','comparison'],['Findings','analysis','Findings'],['Gap Analysis','analysis','Gap Analysis'],['Predictions','analysis','Predictions'],['Forecasting','forecasting'],['Pricing trends','forecasting','Pricing Trends'],['Creative rotation','forecasting','Creative Rotation'],['Launch signals','forecasting','Launch Signals']]},
{title:'Give the right opportunity your attention.',description:'Review recommendations alongside available evidence and tracker agreement. Bring competitor knowledge into a battlecard for a more focused strategic discussion.',list:['AI Advisor and recommendations','Supporting evidence where available','Battlecards for structured discussion'],gain:'Your takeaway: potential responses to review—not decisions made for you.',views:[['AI Advisor','command'],['Recommendations','recommendations'],['Battlecards','battlecards']]},
{title:'Keep the research ready for the next question.',description:'Organize tracked brands and collections, then examine coverage and pipeline health. Understand what is available and where your monitoring needs attention.',list:['Brand Registry and collections','Pipeline health and Data Coverage','Change Log and brand configuration'],gain:'Your takeaway: an organized workspace with visibility into its monitoring.',views:[['Brand Registry','brands'],['Collections','collections'],['Pipeline & Health','pipeline'],['Data Coverage','pipeline','Data Coverage'],['Change Log','pipeline','Change Log'],['Brand Configuration','brand-config']]}
];
// Presentation metadata describes existing views; counts are interface counts, not performance claims.
const stagePresentation=[
 {label:'Discover activity',emphasis:'behind the attention.',summary:'intelligence views to explore competitor activity.'},
 {label:'Investigate a brand',emphasis:'Connect the details.',summary:'connected views for a closer brand investigation.'},
 {label:'Compare & interpret',emphasis:'Challenge the interpretation.',summary:'analysis views to compare what happened and what might come next.'},
 {label:'Prioritize a response',emphasis:'your attention.',summary:'ways to examine evidence and consider a response.'},
 {label:'Stay organized',emphasis:'the next question.',summary:'management and operations views to keep research organized.'}
];
let stageIndex=0,viewIndex=0;
function revealWorkflowTab(root,index){
 const tab=$$('button[role="tab"]',root)[index];
 if(tab&&root.scrollWidth>root.clientWidth)root.scrollTo({left:Math.max(0,tab.offsetLeft-root.offsetLeft-(root.clientWidth-tab.offsetWidth)/2),behavior:'instant'});
}
function selectView(i,initial=false){
 viewIndex=i;
 const [label,route,tab]=stages[stageIndex].views[i];
 paintTabs($('#screen-selector'),i);
 $('#workflow-screen-label').textContent=titles[route]+(tab?' / '+tab:'');
 const action=$('#workflow-expand');action.dataset.product=route;action.dataset.tab=tab||'';
 action.setAttribute('aria-label','Explore '+titles[route]+(tab?' / '+tab:''));
 const frame=$('#workflow-frame');frame.title='Original '+titles[route]+(tab?' — '+tab:'')+' interface';
 const src=screenPath(route,tab);
 // Native iframe lazy loading handles visibility. A data-src without a loader
 // left the first stage empty until someone selected another screen.
 if(frame.getAttribute('src')!==src)frame.src=src;
 delete frame.dataset.src;
 revealWorkflowTab($('#screen-selector'),i);
}
function selectStage(i,initial=false){
 stageIndex=Math.max(0,Math.min(stages.length-1,i));
 const s=stages[stageIndex],presentation=stagePresentation[stageIndex];
 paintTabs($('#workflow-tabs'),stageIndex);
 $('#workflow-panel').setAttribute('aria-labelledby','stage-'+stageIndex);
 $('#workflow-kicker').textContent=String(stageIndex+1).padStart(2,'0')+' / '+presentation.label;
 const heading=$('#workflow-title'),emphasis=document.createElement('strong');
 emphasis.textContent=presentation.emphasis;
 heading.replaceChildren(document.createTextNode(s.title.slice(0,-presentation.emphasis.length)),emphasis);
 $('#workflow-description').textContent=s.description;
 $('#workflow-list').replaceChildren(...s.list.map(x=>{const li=document.createElement('li');li.textContent=x;return li;}));
 const gain=s.gain.replace(/^Your takeaway: /,'');
 $('#workflow-gain').textContent=gain.charAt(0).toUpperCase()+gain.slice(1);
 $('#workflow-view-count').textContent=s.views.length;
 $('#workflow-view-description').textContent=presentation.summary;
 $('#workflow-count').textContent=String(stageIndex+1).padStart(2,'0')+' / 05';
 $('#workflow-prev').disabled=stageIndex===0;$('#workflow-next').disabled=stageIndex===stages.length-1;
 const old=$('#screen-selector'),selector=old.cloneNode(false);old.replaceWith(selector);
 s.views.forEach(([label],j)=>{const b=document.createElement('button');b.type='button';b.role='tab';b.id='view-'+stageIndex+'-'+j;b.setAttribute('aria-controls','workflow-frame');b.textContent=label;selector.append(b);});
 tabs(selector,selectView);selectView(0,initial);revealWorkflowTab($('#workflow-tabs'),stageIndex);
}
tabs($('#workflow-tabs'),selectStage);
$('#workflow-prev').addEventListener('click',()=>selectStage(stageIndex-1));
$('#workflow-next').addEventListener('click',()=>selectStage(stageIndex+1));
swipe($('.workflow-copy'),d=>selectStage(stageIndex+d));
swipe($('.workflow-insights'),d=>selectStage(stageIndex+d));
selectStage(0,true);

/* Team use cases. */
const teams=[
{title:'What are competitors putting into the market?',description:'Start campaign planning with a closer look at competitor messages, creative formats, offers, and channel activity.',list:['Investigate creative and advertising activity','Explore social and email patterns','Put pricing moves in channel context'],route:'creative',link:'Explore the marketing view'},
{title:'Where does our positioning meet the market?',description:'Investigate competitor offerings and price changes. Compare brand evidence and explore gaps that deserve a closer look.',list:['Explore competitor products and positioning','Investigate prices and discount patterns','Compare brands and examine gaps'],route:'comparison',link:'Explore the strategy view'},
{title:'How do we make the evidence useful?',description:'Build a focused investigation, connect brand evidence, and keep your research organized for the next strategic question.',list:['Investigate a brand across available sources','Prepare structured comparisons and battlecards','Organize material in collections'],route:'dossier',link:'Explore the research view'},
{title:'Which change deserves a conversation?',description:'Review important competitor activity and potential opportunities. Examine the evidence behind a recommendation before deciding what comes next.',list:['Review recent activity in the Command Center','Investigate recommended responses','Distinguish evidence, estimates, and predictions'],route:'command',link:'Explore the leadership view'}
];
tabs($('#team-tabs'),i=>{paintTabs($('#team-tabs'),i);const t=teams[i];$('#team-panel').setAttribute('aria-labelledby','team-'+i);$('#team-title').textContent=t.title;$('#team-description').textContent=t.description;$('#team-list').replaceChildren(...t.list.map(x=>{const li=document.createElement('li');li.textContent=x;return li;}));$('#team-image').src=imagePath(t.route);$('#team-image').alt='Original '+titles[t.route]+' interface for '+$('#team-'+i).textContent;$('#team-open').dataset.product=t.route;$('#team-open').innerHTML=t.link+' <span aria-hidden="true">↗</span>';feedback($('#team-panel'));});
/* Honest local demo brief: no network submission and no fabricated booking. */
let briefURL;
$('#demo-form').addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');if(e.target.matches('textarea')){e.target.style.height='auto';e.target.style.height=Math.min(320,e.target.scrollHeight)+'px';}});
$('#demo-form').addEventListener('submit',e=>{e.preventDefault();const form=e.target,fields=[...form.elements].filter(field=>field.matches('input,select,textarea'));fields.forEach(field=>field.removeAttribute('aria-invalid'));const invalid=fields.find(field=>!field.validity.valid||(field.required&&!field.value.trim()));if(invalid){invalid.setAttribute('aria-invalid','true');invalid.setAttribute('aria-describedby','demo-status');$('#demo-status').textContent=invalid.type==='email'?'Enter a valid work email address.':'Complete the '+(invalid.labels?.[0]?.textContent||'required field').toLowerCase()+' field.';invalid.focus();return;}const d=Object.fromEntries(new FormData(form));let saved=false;try{localStorage.setItem('gsc:competitor-demo-brief',JSON.stringify(d));saved=true;}catch{}const text='GSC Competitor Analytics — Demo brief\n\nName: '+d.name+'\nWork email: '+d.email+'\nCompany: '+d.company+'\nInterest: '+d.interest+'\nContext: '+(d.context||'Not provided')+'\n\nPrepared locally. Not sent to GSC. No meeting has been booked.';if(briefURL)URL.revokeObjectURL(briefURL);briefURL=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));$('#download-brief').href=briefURL;$('#download-brief').hidden=false;$('#demo-status').textContent=saved?'Your brief is saved in this browser and ready to download. It has not been sent to GSC.':'Your brief is ready to download. Browser storage is unavailable; it has not been sent to GSC.';});
try{const saved=JSON.parse(localStorage.getItem('gsc:competitor-demo-brief')||'null');if(saved)for(const [k,v]of Object.entries(saved)){const field=$('#demo-form').elements[k];if(field)field.value=v;}}catch{}
})();
