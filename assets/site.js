(()=>{
const HERE=document.currentScript.src;
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)],B=document.body;
const show=()=>{B.classList.remove('leaving');B.classList.add('shown')};
requestAnimationFrame(show);addEventListener('pageshow',show);

/* loader : seulement à la première visite de la séance */
const ld=$('.loader'),ready=()=>B.classList.add('ready');
if(ld){let vu=null;try{vu=sessionStorage.getItem('miws')}catch(e){}
 if(vu){ld.remove();ready()}else{try{sessionStorage.setItem('miws','1')}catch(e){}B.classList.add('lock');
  setTimeout(()=>{ld.classList.add('done');B.classList.remove('lock');ready()},1800)}}else ready();

/* transitions entre pages */
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented)return;
 if(a.target||e.metaKey||e.ctrlKey||e.shiftKey||a.origin!==location.origin||a.getAttribute('href').startsWith('#'))return;
 e.preventDefault();B.classList.add('leaving');setTimeout(()=>location.href=a.href,330)});

/* apparitions */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -10% 0px'});
$$('.ph,.act,.pair,.mason .cell,.slist .emb').forEach(el=>io.observe(el));

/* hero en fondu */
const hf=$$('.hero figure'),cnt=$('.hero .count');
if(hf.length>1){let k=0;setInterval(()=>{if(document.hidden)return;hf[k].classList.remove('on');k=(k+1)%hf.length;hf[k].classList.add('on');if(cnt)cnt.textContent=String(k+1).padStart(2,'0')},6500)}

/* texte qui s'allume au défilement */
const st=$('#st');let W=[];
if(st){st.innerHTML=st.textContent.trim().split(/\s+/).map(w=>`<span class="w">${w}</span>`).join(' ');W=$$('.w',st)}

/* pistes horizontales collantes */
const H=$$('.hz').map(el=>({el,tr:$('.track',el),bar:$('.progress i',el)}));
function size(){H.forEach(h=>{const d=h.tr.scrollWidth-innerWidth;h.d=Math.max(0,d);h.el.style.height=(innerHeight+h.d)+'px'})}

let tick=false;
function frame(){tick=false;const vh=innerHeight;
 if(W.length){const r=st.getBoundingClientRect(),p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.25)));
  const n=Math.round(p*W.length);W.forEach((w,i)=>w.classList.toggle('lit',i<n))}
 H.forEach(h=>{const r=h.el.getBoundingClientRect(),p=h.d?Math.min(1,Math.max(0,-r.top/h.d)):0;
  h.tr.style.transform=`translate3d(${-p*h.d}px,0,0)`;if(h.bar)h.bar.style.transform=`scaleX(${p})`})}
const req=()=>{if(!tick){tick=true;requestAnimationFrame(frame)}};
addEventListener('scroll',req,{passive:true});addEventListener('resize',()=>{size();req()});
size();frame();addEventListener('load',()=>{size();frame()});

/* aperçu au survol de la liste des séries */
const pk=$('.peek');
if(pk&&matchMedia('(hover:hover)').matches){const pi=$('img',pk);
 $$('.slist a').forEach(a=>{a.addEventListener('mouseenter',()=>{pi.src=a.dataset.peek;pk.classList.add('on')});
  a.addEventListener('mouseleave',()=>pk.classList.remove('on'))});
 addEventListener('mousemove',e=>{pk.style.left=e.clientX+'px';pk.style.top=e.clientY+'px'},{passive:true})}

/* Spotlight : le faisceau suit la souris */
const bm=$('.beam');if(bm&&matchMedia('(hover:hover)').matches)addEventListener('mousemove',e=>{bm.style.setProperty('--mx',e.clientX+'px');bm.style.setProperty('--my',e.clientY+'px')},{passive:true});

/* filtres de l'index */
const fb=$$('.filters button'),nb=$('#nb');
fb.forEach(b=>b.addEventListener('click',()=>{fb.forEach(x=>x.classList.toggle('on',x===b));const f=b.dataset.f;let n=0;
 $$('.mason .cell').forEach(c=>{const ok=f==='*'||c.dataset.s===f;c.style.display=ok?'':'none';if(ok){n++;c.classList.add('in')}});
 if(nb)nb.textContent=n;scrollTo({top:$('.filters').offsetTop-90,behavior:'smooth'})}));

/* visionneuse : Close toujours cliquable, Échap et le bouton retour du navigateur la ferment */
const lb=$('.lb');if(!lb)return;
const li=$('img',lb),cap=$('#lbc b',lb);let L=[],k=0,open=false;
const big=()=>innerWidth*devicePixelRatio>1700?2560:1600;
const pid=el=>el.dataset.full.split('/').pop();
function draw(){const el=L[k];li.classList.add('fade');const src=`${el.dataset.full}-${big()}.avif`;const im=new Image();
 im.onload=im.onerror=()=>{li.src=src;li.classList.remove('fade')};im.src=src;
 cap.textContent=`${(el.dataset.cap||'').replace(/<[^>]*>/g,'')}  ·  ${k+1} / ${L.length}`;const dl=$('.dl',lb);if(dl){dl.href=`${el.dataset.full}.jpg`;dl.setAttribute('download',`MIWS-${el.dataset.full.split('/').pop()}.jpg`)}
 lb.dataset.id=pid(el);dispatchEvent(new Event('miws:photo'));
 [L[k+1],L[k-1]].forEach(x=>{if(x)new Image().src=`${x.dataset.full}-${big()}.avif`})}
function openLb(el){L=$$('[data-full]').filter(x=>x.offsetParent!==null||x.closest('.hz'));k=Math.max(0,L.indexOf(el));
 open=true;lb.classList.add('open');lb.setAttribute('aria-hidden','false');B.classList.add('lock');draw();
 try{history.pushState({lb:1},'')}catch(e){}$('.x',lb).focus({preventScroll:true})}
function shut(){if(!open)return;open=false;lb.classList.remove('open');lb.setAttribute('aria-hidden','true');B.classList.remove('lock');dispatchEvent(new Event('miws:close'))}
function close(){if(!open)return;if(history.state&&history.state.lb)history.back();else shut()}
const go=d=>{k=(k+d+L.length)%L.length;draw()};
addEventListener('popstate',shut);
document.addEventListener('click',e=>{const el=e.target.closest('[data-full]');if(!el||e.target.closest('figcaption a')||lb.contains(el))return;e.preventDefault();openLb(el)});
$('.x',lb).addEventListener('click',e=>{e.stopPropagation();close()});
$('.zone.p',lb).addEventListener('click',()=>go(-1));$('.zone.n',lb).addEventListener('click',()=>go(1));
$('.ap',lb).addEventListener('click',()=>go(-1));$('.an',lb).addEventListener('click',()=>go(1));
lb.addEventListener('click',e=>{if(e.target===lb)close()});
addEventListener('keydown',e=>{if(!open)return;if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1)});
let x0=null;lb.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
lb.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50)go(dx<0?1:-1);x0=null});

/* like, commentaires, partage */
document.head.append(Object.assign(document.createElement('script'),{src:new URL('social.js',HERE).href}));
/* lien partagé : page.html#p80 ouvre directement la photo p80 */
const h=location.hash.slice(1),hit=h&&$$('[data-full]').find(x=>pid(x)===h);
if(hit){history.replaceState(null,'',location.pathname+location.search);openLb(hit)}
})();
