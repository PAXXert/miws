/* Like, commentaire et partage dans la visionneuse. Chargé par site.js, aucune page HTML à modifier.
   L'identifiant d'une photo est le nom de son fichier (img/p80 → p80) : une nouvelle photo marche toute seule.
   Likes et commentaires sont stockés dans Firestore (règles : firestore.rules).
   Tant que FIREBASE est vide, seul le partage s'affiche. La clé web Firebase est publique par nature. */
(()=>{
const FIREBASE={key:'',project:''};

const lb=document.querySelector('.lb'),bar=lb&&lb.querySelector('.bar');if(!bar)return;
const ON=!!(FIREBASE.key&&FIREBASE.project);
const ROOT=`projects/${FIREBASE.project}/databases/(default)/documents`,DB=`https://firestore.googleapis.com/v1/${ROOT}`;
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- accès à la base (REST, sans bibliothèque) ---------- */
async function call(url,o={}){const r=await fetch(url,o);if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}return r.json()}
const post=(url,body,token)=>call(url,{method:'POST',headers:{'Content-Type':'application/json',...(token&&{Authorization:`Bearer ${token}`})},body:JSON.stringify(body)});

/* visiteur anonyme, créé seulement au premier like ou commentaire */
let me=store.get('miws-me',null),pending=null;
const keep=(token,refresh,uid,s)=>{me={token,refresh,uid,exp:Date.now()+(s-120)*1000};store.set('miws-me',me);return me};
function auth(){if(me&&me.exp>Date.now())return Promise.resolve(me);
 return pending??=(async()=>{
  if(me)try{const r=await call(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE.key}`,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:me.refresh})});
   return keep(r.id_token,r.refresh_token,r.user_id,+r.expires_in)}catch(e){if(e.status!==400)throw e}
  const r=await post(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE.key}`,{returnSecureToken:true});
  return keep(r.idToken,r.refreshToken,r.localId,+r.expiresIn)})().finally(()=>pending=null)}

const count=(id,c)=>post(`${DB}/photos/${id}:runAggregationQuery`,{structuredAggregationQuery:{structuredQuery:{from:[{collectionId:c}]},aggregations:[{alias:'n',count:{}}]}})
 .then(r=>+r[0].result.aggregateFields.n.integerValue);
async function setLike(id,on){const u=await auth();
 if(on)try{await post(`${DB}/photos/${id}/likes?documentId=${u.uid}`,{fields:{}},u.token)}catch(e){if(e.status!==409)throw e}
 else await call(`${DB}/photos/${id}/likes/${u.uid}`,{method:'DELETE',headers:{Authorization:`Bearer ${u.token}`}})}
const list=id=>post(`${DB}/photos/${id}:runQuery`,{structuredQuery:{from:[{collectionId:'comments'}],orderBy:[{field:{fieldPath:'at'},direction:'DESCENDING'}],limit:100}})
 .then(r=>r.filter(x=>x.document).map(({document:d})=>({path:d.name,name:d.fields.name.stringValue,text:d.fields.text.stringValue,uid:d.fields.uid.stringValue,at:new Date(d.fields.at.timestampValue)})));
async function addComment(id,name,text){const u=await auth(),c=[...crypto.getRandomValues(new Uint8Array(10))].map(x=>x.toString(16).padStart(2,'0')).join('');
 await post(`${DB}:commit`,{writes:[{update:{name:`${ROOT}/photos/${id}/comments/${c}`,fields:{name:{stringValue:name},text:{stringValue:text},uid:{stringValue:u.uid}}},
  updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]},u.token)}
async function delComment(path){const u=await auth();await call(`https://firestore.googleapis.com/v1/${path}`,{method:'DELETE',headers:{Authorization:`Bearer ${u.token}`}})}

/* ---------- interface ---------- */
const svg=d=>`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const soc=document.createElement('div');soc.className='soc';
soc.innerHTML=(ON?`<button type="button" class="s-like" aria-label="Like" aria-pressed="false">${svg('<path d="M8 13.4S2.2 10 2.2 6.1A3 3 0 0 1 8 5a3 3 0 0 1 5.8 1.1C13.8 10 8 13.4 8 13.4z"/>')}<i></i></button>
<button type="button" class="s-com" aria-label="Comments" aria-expanded="false">${svg('<path d="M13.6 7.7c0 2.8-2.5 5-5.6 5-.8 0-1.500-.1-2.200-.4L2.600 13.300l.9-2.500A4.700 4.700 0 0 1 2.400 7.700c0-2.800 2.500-5 5.600-5s5.600 2.200 5.600 5z"/>')}<i></i></button>`:'')
+`<button type="button" class="s-share" aria-label="Share">${svg('<path d="M8 9.800V2.400M5.300 4.900 8 2.200l2.700 2.700M3.200 8.200v5.200h9.600V8.200"/>')}</button>`;
bar.insertBefore(soc,bar.querySelector('.arrows'));
const say=document.createElement('div');say.className='say';say.setAttribute('role','status');lb.append(say);
let sayT;const toast=(t,mid)=>{say.textContent=t;say.classList.toggle('mid',!!mid);if(mid)say.insertAdjacentHTML('afterbegin',svg('<path d="M3 8.5l3.300 3.300L13 4.800"/>'));say.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>say.classList.remove('on'),2200)};
const $=s=>lb.querySelector(s);
let id='';

/* partage : feuille du téléphone, sinon copie du lien */
$('.s-share').addEventListener('click',async()=>{const url=`${location.origin}${location.pathname}#${id}`;
 if(navigator.share&&matchMedia('(hover:none)').matches){try{await navigator.share({title:document.title,url})}catch(e){if(e.name!=='AbortError')toast('Could not share')}return}
 try{await navigator.clipboard.writeText(url);toast('Link copied',true)}catch(e){prompt('Copy this link',url)}});

if(!ON){addEventListener('miws:photo',()=>{id=lb.dataset.id});id=lb.dataset.id||'';return}

const like=$('.s-like'),com=$('.s-com'),mine=new Set(store.get('miws-likes',[])),seen={};
const paint=()=>{const s=seen[id]||{};like.classList.toggle('on',mine.has(id));like.setAttribute('aria-pressed',mine.has(id));
 like.lastChild.textContent=s.likes||'';com.lastChild.textContent=s.comments||'';
 like.setAttribute('aria-label',`Like${s.likes?` (${s.likes})`:''}`);com.setAttribute('aria-label',`Comments${s.comments?` (${s.comments})`:''}`)};
const busy=new Set();
like.addEventListener('click',async()=>{const p=id;if(busy.has(p))return;busy.add(p);
 const on=!mine.has(p),s=seen[p]??={};
 const flip=v=>{v?mine.add(p):mine.delete(p);s.likes=Math.max(0,(s.likes||0)+(v?1:-1));store.set('miws-likes',[...mine]);paint()};
 flip(on);try{await setLike(p,on)}catch(e){flip(!on);toast('Could not save, try again')}busy.delete(p)});

/* panneau des commentaires */
const pan=document.createElement('aside');pan.className='coms';pan.setAttribute('aria-label','Comments');pan.inert=true;
pan.innerHTML=`<header><span>Comments</span><button type="button" class="c-x" aria-label="Close comments">${svg('<path d="M3 3l10 10M13 3 3 13"/>')}</button></header><ul></ul>
<form><input name="name" maxlength="40" required placeholder="Name" aria-label="Name" autocomplete="nickname"><textarea name="text" maxlength="500" rows="2" required placeholder="Say something" aria-label="Comment"></textarea><button type="submit">Send</button></form>`;
lb.append(pan);
const ul=pan.querySelector('ul'),form=pan.querySelector('form');
const field=n=>form.elements.namedItem(n);field('name').value=store.get('miws-name','');
const isOpen=()=>pan.classList.contains('on');
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const note=t=>ul.replaceChildren(el('li','c-none',t));
async function fill(){const p=id;note('…');
 try{const L=await list(p);if(p!==id)return;(seen[p]??={}).comments=Math.max(L.length,L.length<100?0:seen[p].comments||0);paint();
  if(!L.length)return note('Nothing yet.');
  ul.replaceChildren(...L.map(c=>{const li=el('li'),h=el('div','c-h');h.append(el('b','',c.name),el('time','',c.at.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})));
   if(me&&c.uid===me.uid){const d=el('button','c-del','Delete');d.type='button';d.addEventListener('click',async()=>{d.disabled=true;try{await delComment(c.path);if(p===id)fill()}catch(e){d.disabled=false;toast('Could not delete, try again')}});h.append(d)}
   li.append(h,el('p','',c.text));return li}))
 }catch(e){if(p===id)note('Comments are unavailable right now.')}}
function panel(on){pan.classList.toggle('on',on);pan.inert=!on;lb.classList.toggle('talk',on);com.setAttribute('aria-expanded',on);if(on)fill()}
com.addEventListener('click',()=>panel(!isOpen()));
pan.querySelector('.c-x').addEventListener('click',()=>{panel(false);com.focus()});
form.addEventListener('submit',async e=>{e.preventDefault();const p=id,name=field('name').value.trim(),text=field('text').value.trim(),b=form.querySelector('button');
 if(!name||!text)return;if(/https?:\/\/|www\./i.test(name+' '+text))return toast('Links are not allowed');
 b.disabled=true;try{await addComment(p,name,text);store.set('miws-name',name);field('text').value='';if(p===id)fill()}catch(e){toast('Could not send, try again')}b.disabled=false});

/* clavier et gestes : le panneau garde ses touches et ses glissements pour lui, Échap le ferme en premier */
addEventListener('keydown',e=>{if(!isOpen())return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();panel(false);com.focus()}else if(pan.contains(e.target))e.stopImmediatePropagation()},true);
['touchstart','touchend'].forEach(t=>pan.addEventListener(t,e=>e.stopPropagation(),{passive:true}));

let wait;
function photo(){id=lb.dataset.id;paint();if(isOpen())fill();if(seen[id]?.ok)return;
 clearTimeout(wait);const p=id;wait=setTimeout(async()=>{try{const[l,c]=await Promise.all([count(p,'likes'),count(p,'comments')]);
  if(busy.has(p))return;seen[p]={likes:l,comments:c,ok:true};if(p===id)paint()}catch(e){}},250)}
addEventListener('miws:photo',photo);addEventListener('miws:close',()=>panel(false));
if(lb.dataset.id)photo();
})();
