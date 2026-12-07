/* Original screen markup, shared theme, one data load; previews stay non-interactive. */
(() => {
  'use strict';
  const routes={
    'command-center':'724:7',creative:'991:24',website:'724:1821',pricing:'724:3509',
    dossier:'921:2',social:'724:8408',email:'724:9806',reviews:'724:10892',news:'724:11802',
    analysis:'724:14369',recommendations:'724:16918',battlecards:'724:17406',
    comparison:'724:17768',forecasting:'724:18091',pipeline:'724:20940'
  };
  let screenData;
  function loadScreens(){
    if(window.CAFigmaScreens)return Promise.resolve(window.CAFigmaScreens);
    if(!screenData)screenData=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='assets/product/screens.js';
      script.onload=()=>resolve(window.CAFigmaScreens);script.onerror=()=>reject(new Error('Product preview unavailable'));
      document.head.append(script);
    });
    return screenData;
  }
  const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
    if(isIntersecting){observer.unobserve(target);target.ready=true;target.render();}
  }),{rootMargin:'400px'});
  class ProductPreview extends HTMLElement{
    static get observedAttributes(){return ['src','alt','fragment','tone','detail-width'];}
    constructor(){super();this.attachShadow({mode:'open'});this.resize=new ResizeObserver(()=>this.fit());this.contentResize=new ResizeObserver(()=>this.fit());}
    connectedCallback(){
      this.setAttribute('role','img');this.setAttribute('aria-label',this.alt||'Competitor Analytics product screen');
      this.resize.observe(this);
      if(this.hasAttribute('eager')){this.ready=true;this.render();}else observer.observe(this);
    }
    disconnectedCallback(){observer.unobserve(this);this.resize.disconnect();this.contentResize.disconnect();}
    attributeChangedCallback(name){
      if(name==='alt')this.setAttribute('aria-label',this.alt);
      if(name!=='alt'&&this.ready)this.render();
    }
    get src(){return this.getAttribute('src')||'';}
    set src(value){this.setAttribute('src',value);}
    get alt(){return this.getAttribute('alt')||'';}
    set alt(value){this.setAttribute('alt',value);}
    async render(){
      const revision=Symbol();this.revision=revision;
      try{
        const screens=await loadScreens();if(this.revision!==revision||!this.isConnected)return;
        const route=this.src.split('/').pop().replace('.png',''),screen=screens[routes[route]];
        if(!screen)throw new Error('Unknown product preview');
        const css=document.createElement('link');css.rel='stylesheet';css.href='assets/product/source.css';
        const style=document.createElement('style');
        style.textContent=':host{display:block;overflow:auto;position:relative;scrollbar-width:thin;overscroll-behavior:contain}:host(:focus-visible){outline:2px solid var(--accent);outline-offset:3px}.product-story{position:relative;overflow:hidden;pointer-events:none;user-select:none}.story-canvas{position:absolute;top:0;left:0;transform-origin:top left;width:1440px}.caf-screen{width:1440px}.ca-figma img{max-width:100%}';
        const body=document.createElement('div');body.className='product-story';body.inert=true;body.setAttribute('aria-hidden','true');
        const fragment=this.getAttribute('fragment');
        if(fragment){
          const template=document.createElement('template');template.innerHTML=screen.html;
          const detail=[...template.content.querySelectorAll('[data-name]')].find(node=>node.dataset.name===fragment);
          if(!detail)throw new Error('Unknown product detail');
          const width=Math.max(320,Math.min(1000,Number(this.getAttribute('detail-width'))||620));
          this.canvasWidth=width;
          body.classList.add('detail-preview');
          body.innerHTML='<div class="story-canvas"><div class="ca-app ca-figma"><div class="caf-detail"></div></div></div>';
          body.querySelector('.caf-detail').append(detail);
          style.textContent+=' .detail-preview .story-canvas,.detail-preview .story-canvas>.ca-app.ca-figma{width:'+width+'px;min-width:'+width+'px}.ca-figma .caf-detail{padding:20px 22px}.ca-figma .caf-detail>div{width:100%;max-width:100%;height:auto;min-height:0;border:0;background:transparent}';
          if(this.getAttribute('tone')==='dark'){
            body.querySelector('.ca-figma').setAttribute('data-ca-theme','dark');
            // Local skin only: original content, geometry, and semantic statuses stay intact.
            style.textContent+=' .detail-preview .ca-app.ca-figma[data-ca-theme="dark"]{--ink:var(--hero-fg);--paper:var(--hero-bg);--surface:var(--hero-bg);--primary:var(--hero-bg);--border:color-mix(in srgb,var(--hero-fg) 17%,transparent);--color-text-muted:var(--hero-muted);background:var(--hero-bg);color:var(--hero-fg)}.detail-preview .ca-figma[data-ca-theme="dark"] .caf198{background:var(--hero-bg)}.detail-preview .ca-figma[data-ca-theme="dark"] :is(.caf812,.caf841){color:var(--hero-muted)}.detail-preview .ca-figma[data-ca-theme="dark"] .caf206{border-color:var(--border)}';
          }
        }else{
          this.canvasWidth=1440;
          body.innerHTML='<div class="story-canvas"><div class="ca-app ca-figma"><div class="caf-screen" style="height:'+screen.height+'px">'+screen.html+'</div></div></div>';
        }
        this.screenHeight=fragment?0:screen.height;
        const decorative=!!this.closest('button,[aria-hidden="true"]');
        this.setAttribute('role',fragment||decorative?'img':'region');
        this.tabIndex=fragment||decorative?-1:0;
        this.contentResize.disconnect();
        this.shadowRoot.replaceChildren(css,style,body);
        const canvas=body.querySelector('.story-canvas');
        this.contentResize.observe(canvas);
        css.addEventListener('load',()=>this.fit(),{once:true});
        body.querySelectorAll('img').forEach(img=>img.addEventListener('load',()=>this.fit(),{once:true}));
        this.scrollTop=0;this.scrollLeft=0;this.fit();
        document.fonts?.ready.then(()=>{if(this.revision===revision)this.fit();});
      }catch(error){
        const fallback=document.createElement('span');fallback.textContent='Product preview unavailable. Open the workspace to explore.';
        fallback.style.cssText='display:block;padding:20px;font:14px/1.5 sans-serif;color:var(--fg)';this.shadowRoot.replaceChildren(fallback);
      }
    }
    fit(){
      const canvas=this.shadowRoot.querySelector('.story-canvas');
      if(!canvas||!this.clientWidth)return;
      const fragment=this.hasAttribute('fragment');
      const width=Math.max(this.canvasWidth||1440,canvas.scrollWidth);
      const height=Math.max(this.screenHeight||0,canvas.scrollHeight,canvas.offsetHeight);
      const contain=fragment&&getComputedStyle(this).getPropertyValue('--preview-fit').trim()==='contain';
      // Bounded marketing cards must fit BOTH dimensions. Other source details
      // retain their natural height so phone layouts can flow normally.
      if(contain&&this.style.height)this.style.removeProperty('height');
      const scale=contain&&this.clientHeight?Math.min(this.clientWidth/width,this.clientHeight/height):this.clientWidth/width;
      canvas.style.transform='scale('+scale+')';
      canvas.style.left=contain?Math.max(0,(this.clientWidth-width*scale)/2)+'px':'0';
      canvas.style.top=contain?Math.max(0,(this.clientHeight-height*scale)/2)+'px':'0';
      const body=canvas.parentElement;
      body.style.width='100%';
      body.style.height=contain?this.clientHeight+'px':Math.ceil(height*scale)+'px';
      // Short source details grow to their full content height. Long screens
      // retain a bounded, keyboard-scrollable viewport instead of a hidden crop.
      if(fragment&&!contain)this.style.height=Math.ceil(height*scale)+'px';
    }
  }
  customElements.define('gsc-product-preview',ProductPreview);
})();
