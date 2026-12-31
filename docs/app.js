
const root=document.documentElement,button=document.querySelector('.toggle');
try{root.dataset.theme=localStorage.getItem('smolbrain-theme')||'light';}catch{root.dataset.theme='light';}
function label(){button.textContent=root.dataset.theme==='dark'?'☀ Light':'☾ Dark';button.setAttribute('aria-pressed',root.dataset.theme==='dark');}
label();button.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('smolbrain-theme',root.dataset.theme)}catch{}label()};
const quotes=["Stay curious. Ship smol things.","Learn a little. Build a little. Share a lot.","Learn it, break it, make it better.","A smol brain with big ideas.","Good ideas deserve to leave the nest."];
let prev=-1;try{prev=Number(sessionStorage.getItem('smolbrain-quote-index')??-1)}catch{}const choices=quotes.map((_,i)=>i).filter(i=>i!==prev);const q=choices[Math.floor(Math.random()*choices.length)];document.querySelector('#quote').textContent=quotes[q];try{sessionStorage.setItem('smolbrain-quote-index',String(q))}catch{}
function route(){let [page,anchor]=location.hash.slice(1).split('/');if(page==='skill'){page='skill-'+anchor;anchor=null;}document.querySelectorAll('.detail').forEach(x=>x.classList.remove('active'));const home=document.querySelector('#home');const head=document.querySelector('header');const detail=document.getElementById(page);if(detail?.classList.contains('detail')){home.hidden=true;head.querySelector('div').hidden=true;head.style.justifyContent='flex-end';detail.classList.add('active');if(anchor&&page!=='topic'){requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView())}else window.scrollTo(0,0);}else{home.hidden=false;head.querySelector('div').hidden=false;head.style.justifyContent='space-between';window.scrollTo(0,0);}}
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

const track=document.getElementById('blog-track');
document.querySelectorAll('.blog-scroll').forEach(button=>button.addEventListener('click',()=>{
 const card=track.querySelector('.post-card');track.scrollBy({left:Number(button.dataset.dir)*(card.getBoundingClientRect().width+14),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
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
 document.querySelectorAll('#blog-list .post-card').forEach(card=>{card.hidden=topic!=='all'&&card.dataset.topic!==topic;});
}));
