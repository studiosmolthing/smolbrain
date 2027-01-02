
const root=document.documentElement,button=document.querySelector('.toggle');
try{root.dataset.theme=localStorage.getItem('smolbrain-theme')||'light';}catch{root.dataset.theme='light';}
function label(){const dark=root.dataset.theme==='dark';button.textContent=dark?'☀':'☾';button.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');button.setAttribute('aria-pressed',String(dark));}
label();button.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('smolbrain-theme',root.dataset.theme)}catch{}label()};
const quotes=["Stay curious. Ship smol things.","Learn a little. Build a little. Share a lot.","Learn it, break it, make it better.","A smol brain with big ideas.","Good ideas deserve to leave the nest."];
let prev=-1;try{prev=Number(sessionStorage.getItem('smolbrain-quote-index')??-1)}catch{}const choices=quotes.map((_,i)=>i).filter(i=>i!==prev);const q=choices[Math.floor(Math.random()*choices.length)];document.querySelector('#quote').textContent=quotes[q];try{sessionStorage.setItem('smolbrain-quote-index',String(q))}catch{}
// Reuse the existing app and learning cards rather than maintaining duplicate markup.
for(const card of document.querySelectorAll('#apps .app-card:not([data-planned])')){
 document.getElementById('play-cards').append(card.cloneNode(true));
}
for(const section of document.querySelectorAll('.desktop-learning > section')){
 const copy=section.cloneNode(true);copy.removeAttribute('id');copy.classList.add('learning-group');
 copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
 document.getElementById('learn-content').append(copy);
}
function tabFor(page){
 if(!page||page==='home')return 'home';
 if(['play','smolpet','tiny-ceo','playground'].includes(page))return 'play';
 if(page==='blog'||page.startsWith('post-'))return 'blog';
 if(page==='ai'||page.startsWith('ai-')||page.startsWith('skill-')||['slack-bot','cloud-agent'].includes(page))return 'ai';
 return 'learn';
}
function route(){
 let [page,anchor]=location.hash.slice(1).split('/');
 if(page==='skill'){page='skill-'+anchor;anchor=null;}
 if(page==='skills-hub')page='ai';
 if(['slack-bot','cloud-agent'].includes(page)){page='ai-bots';anchor=null;}
 if(page==='ai'&&anchor){if(['harnesses','terminals','bots'].includes(anchor))page='ai-'+anchor;anchor=null;}
 document.querySelectorAll('.detail').forEach(el=>el.classList.remove('active'));
 const home=document.querySelector('#home'),head=document.querySelector('header'),detail=document.getElementById(page);
 const back=document.getElementById('header-back');
 const active=Boolean(detail?.classList.contains('detail'));
 home.hidden=active;head.firstElementChild.hidden=active;back.hidden=!active;
 document.querySelectorAll('.mobile-nav a').forEach(link=>{
  if(link.dataset.tab===tabFor(active?page:'home'))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 });
 if(active){
  const local=detail.querySelector(':scope > .back');
  back.href=local?.getAttribute('href')||'#home';back.textContent=local?.textContent||'← Back to knowledge base';
  detail.classList.add('active');
 }
 if(active&&anchor&&page!=='topic')requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView());
 else window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);route();
// Load the studio only when the project page is opened. No atlas downloads on home.
let motionStudioStarted=false;
function openMotionStudio(){
 if(motionStudioStarted||location.hash.slice(1).split('/')[0]!=='tiny-ceo')return;
 const host=document.getElementById('motion-studio');
 if(!host)return;
 motionStudioStarted=true;
 import('./assets/tiny-ceo/motion-studio/studio.js')
  .then(module=>module.mountMotionStudio(host))
  .catch(()=>{
   const message=document.createElement('p');
   message.textContent='Motion studio could not load. Open online and reload this page to retry.';
   (host.shadowRoot||host).replaceChildren(message);
  });
}
window.addEventListener('hashchange',openMotionStudio);openMotionStudio();

document.querySelectorAll('.copy-btn').forEach(btn=>btn.addEventListener('click',async()=>{
 const value=document.getElementById(btn.dataset.copy).textContent;
 try {await navigator.clipboard.writeText(value);}
 catch(e){const t=document.createElement('textarea');t.value=value;document.body.appendChild(t);t.select();if(!document.execCommand('copy')) {t.remove();btn.textContent='Select text';return;}t.remove();}
 btn.textContent='Copied!';setTimeout(()=>btn.textContent='Copy',1200);
}));

const list=document.getElementById('blog-list'),sort=document.getElementById('blog-sort');
if(list&&sort){const items=[...list.children];sort.onchange=()=>{items.slice().sort((a,b)=>{const d=a.dataset.date.localeCompare(b.dataset.date),tie=items.indexOf(a)-items.indexOf(b);return sort.value==='old'?(d||-tie):(-d||tie)}).forEach(c=>list.append(c));};}

const esc=(s)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
document.querySelectorAll('pre.syntax code').forEach(code=>{
 const raw=code.textContent, pattern=/(\/\/[^\n]*|#[0-9A-Fa-f]{3,8}\b|^[ \t]*#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:public|private|protected|return|new|class|if|else|boolean|true|false|null|void|int|final|static|async|await|import|const|let|var|function)\b|\b\d+(?:\.\d+)?\b|\b[A-Z][A-Za-z0-9_]*\b|\b[a-zA-Z_]\w*(?=\s*\())/gm;
 let cur=0,result='',m;while((m=pattern.exec(raw))!==null){result+=esc(raw.slice(cur,m.index));const v=m[0];let cls=v.startsWith('//')||/^\s*#(?![0-9a-fA-F]{3,8}\b)/.test(v)?'com':/^#[0-9a-fA-F]{3,8}$/.test(v)?'str':v[0]==='"'||v[0]==="'"?(raw.slice(pattern.lastIndex).trimStart().startsWith(':')?'key':'str'):/^\d/.test(v)?'num':/^(public|private|protected|return|new|class|if|else|boolean|true|false|null|void|int|final|static|async|await|import|const|let|var|function)$/.test(v)?'kw':/^[A-Z]/.test(v)?'typ':'fn';result+='<span class="'+cls+'">'+esc(v)+'</span>';cur=pattern.lastIndex;}code.innerHTML=result+esc(raw.slice(cur));
});

document.querySelectorAll('.topic-filter').forEach(button=>button.addEventListener('click',()=>{
 const topic=button.dataset.topic;
 document.querySelectorAll('.topic-filter').forEach(b=>{b.classList.toggle('is-active',b===button);b.setAttribute('aria-pressed',String(b===button));});
 const cards=[...document.querySelectorAll('#blog-list .post-card')];cards.forEach(card=>{card.hidden=topic!=='all'&&card.dataset.topic!==topic;});
 const shown=cards.filter(card=>!card.hidden).length;document.getElementById('article-count').textContent=(topic==='all'?cards.length:shown+' of '+cards.length)+' articles';
}));

// Reading bookmarks are stored only on this device. No tracking or account required.
function getBookmarks(){
 try{const value=JSON.parse(localStorage.getItem('smolbrain-bookmarks')||'[]');return Array.isArray(value)?value.filter(v=>typeof v==='string'):[];}catch{return [];}
}
const savedList=document.createElement('div');savedList.className='panel saved-posts';savedList.hidden=true;
document.getElementById('article-count').after(savedList);
function refreshBookmarks(){
 const saved=getBookmarks();
 document.querySelectorAll('.bookmark').forEach(btn=>{
  const active=saved.includes(btn.closest('.detail').id);btn.textContent=active?'♥ Saved':'♡ Save';
  btn.setAttribute('aria-label',active?'Remove bookmark':'Bookmark article');btn.setAttribute('aria-pressed',String(active));
 });
 savedList.replaceChildren();
 const pages=saved.map(id=>document.getElementById(id)).filter(page=>page?.classList.contains('detail')&&page.id.startsWith('post-'));
 savedList.hidden=!pages.length;
 if(pages.length){
  const title=document.createElement('strong');title.textContent='Saved posts';savedList.append(title);
  for(const page of pages){const row=document.createElement('p'),link=document.createElement('a');link.href='#'+page.id;link.textContent=page.querySelector('h1').textContent;row.append(link);savedList.append(row);}
 }
}
document.querySelectorAll('.bookmark').forEach(btn=>btn.addEventListener('click',()=>{
 const id=btn.closest('.detail').id,saved=getBookmarks();
 try{localStorage.setItem('smolbrain-bookmarks',JSON.stringify(saved.includes(id)?saved.filter(x=>x!==id):[...saved,id]));}catch{return;}
 refreshBookmarks();
}));
refreshBookmarks();
