// Tiny CEO motion studio, based on the approved v12 reference art.
// Uses the exact same exported manifest and atlas bytes as office-app.
export async function mountMotionStudio(host) {
 if(host.shadowRoot)return;
 const studio=host.attachShadow({mode:'open'});
 const base=new URL('./',import.meta.url);
 const [markup,manifest]=await Promise.all([
   fetch(new URL('studio.html',base)).then(r=>{if(!r.ok)throw Error('Studio markup');return r.text()}),
   fetch(new URL('sprites/v12/manifest.json',base)).then(r=>{if(!r.ok)throw Error('Sprite manifest');return r.json()})
 ]);
 host.textContent='';
 studio.innerHTML=markup;
 const style=document.createElement('link');
 style.rel='stylesheet';style.href=new URL('style.css',base).href;
 studio.prepend(style);
 const paletteNames=['Lulu','Coco','Dudu','Bibi','Crow','Myna','Lovebird','Pigeon'];
 const ordered=paletteNames.map(name=>manifest.birds[name.toLowerCase()]);
 const FRAME_MAP=ordered.map(b=>b.frames);
 const ATLAS_DATA=ordered.map(b=>new URL('sprites/v12/'+b.atlas,base).href);
 const PACKED_COLS=manifest.columns;
 if(manifest.version!==12)throw Error('Incompatible sprite export');
const speciesDescriptions=['Yellow & cream','Dark grey · yellow face','Off-white · no cheeks','Light grey · yellow face','Charcoal black','Black · brown','Peach · green','Blue-grey · green neck'];
function fromTimeline(t,seq){let unit=t%seq.reduce((a,b)=>a+b[1],0);for(const [n,ms] of seq){if(unit<ms)return n;unit-=ms}return seq[0][0]}

const sources=[];
const canvas=studio.getElementById('office'), ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
const buttons=studio.getElementById('birds');
const speed=studio.getElementById('speed'), pause=studio.getElementById('pause'), auto=studio.getElementById('auto');
let selected=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,autoplay=!paused,last=0,clock=0;
let birds=[];
let raf=0, loaded=false, officeVisible=true, routeActive=true;
let dark=false;
function syncTheme(){
 dark=document.documentElement.dataset.theme==='dark';
 host.dataset.theme=dark?'dark':'light';
 scheduleRender();
}
new MutationObserver(syncTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
studio.querySelectorAll('[data-section]').forEach(button=>button.addEventListener('click',()=>studio.getElementById(button.dataset.section).scrollIntoView({block:'start'})));

const spots={desk:{x:255,y:214,action:'work',label:'Online'},coffee:{x:94,y:212,action:'water',label:'Away'},sofa:{x:555,y:220,action:'sleep',label:'Sleeping'},play:{x:405,y:310,action:'wiggle',label:'Playing'},door:{x:650,y:313,action:'idle',label:'Offline'}};
// Atlas pose numbers 65-112: distinct art frames, ordered in the six rows of the generated sprite sheet.
// Existing Lulu poses are reused without stretching or animated scaling.
const motion=[
 {title: 'Side walk →', description: 'Alternating right steps', key: 'right'},
 {title: 'Side walk ←', description: 'Alternating left steps', key: 'left'},
 {title: 'Front walk', description: 'Little footfalls', key: 'front'},
 {title: 'Tiny idle', description: 'Fully closed blink; no half eye', key: 'idle'},
 {title: 'Default sleep · one foot', description: 'Long rest with a brief eye opening; cockatiels alternate feet', key: 'rest'},
 {title: 'Meh', description: 'Unimpressed half-lidded expression', key: 'meh'},
 {title: 'Ask for scratch', description: 'Deep forehead bow, peek, close, wait, stand', key: 'scritch'},
 {title: 'Desk · typing', description: 'Alternate little feet', key: 'work'},
 {title: 'Fierce peck', description: 'Wind up, thrust the beak, strike and recover', key: 'eat'},
 {title: 'Eat seed', description: 'Look down, pick up, chew and swallow', key: 'seed'},
 {title: 'Drink water', description: 'Lean into the bowl, sip, lift and swallow', key: 'water'},
 {title: 'Away · melt', description: 'Lower, settle, melt, return upright', key: 'melt'},
 {title: 'Sleep', description: 'Quiet rest with a pair of pixel Zs', key: 'sleep'},
 {title: 'Butt wiggle · front', description: 'Wiggle in the original view', key: 'wiggle'},
 {title: 'Butt wiggle · back', description: 'Rear view. Tail left, centre, right, centre', key: 'wiggleBack'},
 {title: 'Butt wiggle · side', description: 'Side view. Original cockatiel wiggle', key: 'wiggleSide'},
 {title: 'Happy hop', description: 'Crouch, jump, land, recover', key: 'hop'},
 {title: 'New ticket !', description: 'Notice, startled eyes, alert!', key: 'ticket'},
 {title: 'Stretch wings', description: 'Unfold feathers, hold, fold', key: 'stretch'},
];
const actionMap=Object.fromEntries(motion.map(m=>[m.key,m]));
function timelineFor(m,id){
 return manifest.birds[paletteNames[id].toLowerCase()].motions[m.key];
}
function motionFrame(m,id,time){return fromTimeline(time,timelineFor(m,id))}

const cardElems=[];
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function tile(c,x,y,w,h,fill,edge){rect(c,x,y,w,h,edge);rect(c,x+2,y+2,w-4,h-4,fill)}
const cleanBow=[];
function bowOnly(source,id){
 const cvs=document.createElement('canvas');cvs.width=256;cvs.height=192;const c=cvs.getContext('2d',{willReadFrequently:true});
 c.imageSmoothingEnabled=false;const slot=FRAME_MAP[id][49];c.drawImage(source,(slot%PACKED_COLS)*128,Math.floor(slot/PACKED_COLS)*96,128,96,0,0,256,192);
 // Isolate the biggest opaque connected component. Remove detached seeds and motion marks.
 const img=c.getImageData(0,0,256,192),d=img.data,seen=new Uint8Array(256*192);let biggest=[];
 for(let k=0;k<seen.length;k++){if(seen[k]||d[k*4+3]<80)continue;const q=[k];seen[k]=1;for(let n=0;n<q.length;n++){const j=q[n],x=j%256,y=Math.floor(j/256);for(const z of [x>0?j-1:-1,x<255?j+1:-1,y>0?j-256:-1,y<191?j+256:-1]){if(z>=0&&!seen[z]&&d[z*4+3]>=80){seen[z]=1;q.push(z)}}}if(q.length>biggest.length)biggest=q;}
 const keep=new Uint8Array(seen.length);for(const n of biggest)keep[n]=1;
 for(let k=0;k<keep.length;k++)if(!keep[k]||Math.floor(k/256)>=153)d[k*4+3]=0;
 c.clearRect(0,0,256,192);c.putImageData(img,0,30);return cvs;
}
function stamp(c,index,n,x,y,w=126,mirror=false,clean=false){
 c.save();c.translate(Math.round(x),Math.round(y));if(mirror)c.scale(-1,1);c.imageSmoothingEnabled=false;
 const src=sources[index],h=w*.75;
 if(src){
   if(clean&&n===49&&index<4)c.drawImage(cleanBow[index],Math.round(-w/2),Math.round(-w*180/256),w,h);
   else {const slot=FRAME_MAP[index][n]??FRAME_MAP[index][8];c.drawImage(src,(slot%PACKED_COLS)*128,Math.floor(slot/PACKED_COLS)*96,128,96,Math.round(-w/2),Math.round(-w*180/256),w,h);}
 }
 c.restore();
}
function label(c,text,x,y,color){c.font='600 12px system-ui';const width=c.measureText(text).width+18;rect(c,x-width/2,y-16,width,19,dark?'#293c54':'#f7f8fb');rect(c,x-width/2,y+3,width,2,dark?'#849db6':'#8ba2b7');c.fillStyle=dark?'#e4eef6':color;c.textAlign='center';c.fillText(text,x,y-2);c.textAlign='left'}
function shadow(c,x,y,w=36){rect(c,x-w/2,y-2,w,4,dark?'#334355':'#a7bac9');rect(c,x-w/2+4,y-4,w-8,2,dark?'#3b4b60':'#b2c2d0')}
function choose(i){selected=i;studio.getElementById('selectedBirb').textContent='Selected · '+paletteNames[i];[...buttons.children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));scheduleRender()}
const portraits=[];
paletteNames.forEach((name,i)=>{const button=document.createElement('button'),pic=document.createElement('canvas'),t=document.createElement('strong'),sub=document.createElement('small');pic.width=96;pic.height=74;pic.setAttribute('aria-hidden','true');t.textContent=name;sub.textContent=speciesDescriptions[i];button.append(pic,t,sub);button.setAttribute('aria-label',name+' — '+speciesDescriptions[i]);button.onclick=()=>choose(i);buttons.appendChild(button);portraits.push(pic)});choose(0);
const cards=studio.getElementById('cards');
motion.forEach(m=>{
 const article=document.createElement('article');article.className='motion-card';
 const cn=document.createElement('canvas');cn.width=208;cn.height=142;cn.className='motion-preview';
 const title=document.createElement('strong');title.textContent=m.title;
 const sub=document.createElement('small');sub.className='description';sub.textContent=m.description;
 const strip=document.createElement('div');strip.className='frame-strip';strip.setAttribute('aria-label','Individual drawn sprite poses');
 const play=document.createElement('button');play.textContent='Play in office';play.onclick=()=>{playMotion(m.key);studio.getElementById('office-preview').scrollIntoView({block:'start'});};
 article.append(cn,title,sub,strip,play);cards.append(article);cardElems.push({cn,c:cn.getContext('2d'),m,strip,article})
});
const groups={'All':null,'Movement':['right','left','front','hop','wiggle','wiggleBack','wiggleSide'],'Emotions':['idle','meh','scritch','stretch'],'Rest & care':['rest','sleep','melt','seed','water'],'Office':['work','ticket','eat']};
const filters=studio.getElementById('motionFilters');
for(const [name,keys] of Object.entries(groups)){const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(name==='All'));b.onclick=()=>{[...filters.children].forEach(k=>k.setAttribute('aria-pressed',String(k===b)));let count=0;for(const c of cardElems){c.article.hidden=!!keys&&!keys.includes(c.m.key);if(!c.article.hidden)count++}studio.getElementById('motionCount').textContent=count+' motions';updateStrips();scheduleRender()};filters.append(b)}
const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const e of entries)e.target.dataset.offscreen=e.isIntersecting?'no':'yes';updateStrips();scheduleRender()},{rootMargin:'180px'}):null;
if(observer)cardElems.forEach(c=>observer.observe(c.article));
function updateStrips(){
 if(!loaded||!routeActive)return;
 for(const card of cardElems){const {strip,m,article}=card;if(article.hidden||article.dataset.offscreen==='yes'){if(card.stripSpecies!==undefined){strip.replaceChildren();card.stripSpecies=undefined}continue}if(card.stripSpecies===selected)continue;card.stripSpecies=selected;strip.replaceChildren();const frames=[...new Set(timelineFor(m,selected).map(a=>a[0]))];
 for(const n of frames){const c=document.createElement('canvas');c.width=64;c.height=50;c.title='Pose '+(n+1);stamp(c.getContext('2d'),selected,n,32,46,62,false,m.key==='scritch');strip.append(c)}}
}
function playMotion(key){
 const b=birds[selected];if(!b)return;
 if(key==='right'||key==='left'||key==='front'){setDest(b,{x:key==='right'?Math.min(660,b.x+145):key==='left'?Math.max(42,b.x-145):b.x,y:key==='front'?Math.min(319,b.y+65):b.y});return;}
 b.mode=key;b.tick=0;b.wait=0;b.label=actionMap[key]?.title||'Ready';b.manual=true;scheduleRender();
}
function setDest(b,point){
 if(!b||!point)return;
 b.tx=Math.max(42,Math.min(660,point.x));b.ty=Math.max(185,Math.min(319,point.y));b.arrival=point.action??'idle';b.nextLabel=point.label??'Walking';b.mode='walk';b.manual=false;b.distance=0;b.turn=0;b.wait=0;scheduleRender();
}
function createBirds(){return [{x:166,y:245},{x:340,y:249},{x:566,y:300},{x:453,y:216},{x:103,y:310},{x:285,y:310},{x:530,y:245},{x:411,y:301}].map((p,i)=>({...p,tx:p.x,ty:p.y,id:i,mode:'idle',face:1,distance:0,wait:1+i*.6,label:'Ready',arrival:'idle',nextLabel:'Ready',tick:0,turn:0}))}
function autoDest(b){const keys=['desk','coffee','sofa','play','door'];const k=keys[(b.id+Math.floor(clock/7))%keys.length];const pt=spots[k];setDest(b,{...pt,x:pt.x+(b.id-1.5)*19,y:pt.y+(b.id%2)*8});}
function step(b,dt){
 b.tick+=dt;
 if(b.manual&&b.mode!=='walk'){
  const m=actionMap[b.mode], duration=m?timelineFor(m,b.id).reduce((a,v)=>a+v[1],0):1800;
  if(b.tick*1000<duration)return;b.manual=false;b.mode='idle';b.wait=3;b.label='Ready';return;
 }
 if(b.mode==='walk'){
  let dx=b.tx-b.x,dy=b.ty-b.y,len=Math.hypot(dx,dy);
  if(len<1.2){b.x=b.tx;b.y=b.ty;b.mode=b.arrival;b.tick=0;b.wait=3.2+b.id*.45;b.label=b.nextLabel;b.distance=0;return}
  if(Math.abs(dx)>2)b.face=Math.sign(dx);
  let delta=Math.min(len,54*Number(speed.value)*dt);
  b.x+=dx/len*delta;b.y+=dy/len*delta;b.distance+=delta;
 }else if(autoplay){b.wait-=dt;if(b.wait<=0)autoDest(b)}
}
function officeBackground(){
 rect(ctx,0,0,700,350,dark?'#334558':'#e1e8ee');rect(ctx,0,0,700,144,dark?'#27384d':'#dbe5ed');rect(ctx,0,142,700,7,dark?'#566c85':'#8499ac');
 for(let x=0;x<700;x+=35)rect(ctx,x,149,1,201,dark?'#40556d':'#c6d4df');for(let y=149;y<350;y+=27)rect(ctx,0,y,700,1,dark?'#40556d':'#c6d4df');
 // Windows, coffee bar, desks and sofa. Pixel shapes are deliberately restrained.
 tile(ctx,16,18,146,55,'#abcbd8','#667f97');rect(ctx,20,22,138,12,'#d1e9ef');rect(ctx,83,20,3,51,'#718aa0');rect(ctx,20,42,138,3,'#718aa0');
 tile(ctx,213,18,142,55,'#abcbd8','#667f97');rect(ctx,217,22,134,12,'#d1e9ef');rect(ctx,283,20,3,51,'#718aa0');rect(ctx,217,42,134,3,'#718aa0');
 tile(ctx,492,18,164,55,'#abcbd8','#667f97');rect(ctx,496,22,156,12,'#d1e9ef');rect(ctx,573,20,3,51,'#718aa0');rect(ctx,496,42,156,3,'#718aa0');
 // Coffee station
 tile(ctx,15,112,147,71,'#d7b28a','#956d54');rect(ctx,20,118,136,8,'#f1cf9e');tile(ctx,35,90,37,40,'#728598','#41536c');tile(ctx,42,96,23,12,'#bfd8e7','#51687d');rect(ctx,49,115,12,9,'#e9edf2');tile(ctx,107,105,21,18,'#e8e3d4','#a3927d');rect(ctx,92,182,27,3,'#9fb2bd');
 // Desk and monitor
 tile(ctx,190,114,158,61,'#e8c494','#9b7754');rect(ctx,194,118,150,6,'#fbe0b5');tile(ctx,239,87,65,43,'#243c54','#8a9bb2');tile(ctx,244,92,55,31,'#81b8dc','#435a78');rect(ctx,254,103,40,3,'#bce1f6');rect(ctx,265,130,12,8,'#53667e');tile(ctx,241,140,63,13,'#dadfe7','#7b8796');rect(ctx,205,173,9,20,'#a6815f');rect(ctx,320,173,9,20,'#a6815f');
 // Second desk
 tile(ctx,358,114,113,61,'#e8c494','#9b7754');rect(ctx,362,118,105,6,'#fbe0b5');tile(ctx,381,90,65,40,'#243c54','#8a9bb2');tile(ctx,386,94,55,31,'#81b8dc','#435a78');rect(ctx,402,130,12,8,'#53667e');tile(ctx,382,140,63,13,'#dadfe7','#7b8796');rect(ctx,368,173,9,20,'#a6815f');rect(ctx,447,173,9,20,'#a6815f');
 // Quiet sofa 
 tile(ctx,495,134,174,54,'#6a87b0','#3f5779');tile(ctx,491,119,182,37,'#8ca6c8','#3f5779');tile(ctx,501,154,74,30,'#8da6c7','#4a6384');tile(ctx,584,154,74,30,'#8da6c7','#4a6384');tile(ctx,493,146,18,39,'#7998ba','#3f5779');tile(ctx,656,146,18,39,'#7998ba','#3f5779');tile(ctx,570,129,23,21,'#edcf8f','#b38e65');
 // Play zone rug and exit
 tile(ctx,352,278,109,59,'#d7e7ed','#a9bdc8');tile(ctx,635,286,52,64,'#adcbdf','#5a7e9d');rect(ctx,660,287,2,61,'#5a7e9d');rect(ctx,646,315,6,2,'#56718a');
 for(const [x,y,t] of [[74,75,'COFFEE'],[271,75,'DESK'],[415,75,'DESK'],[580,82,'QUIET']]){ctx.font='bold 11px system-ui';ctx.fillStyle=dark?'#cadceb':'#4d6983';ctx.textAlign='center';ctx.fillText(t,x,y);ctx.textAlign='left'}
}
function frameFor(b){
 const t=b.tick*1000;
 if(b.mode==='walk'){
  const i=Math.floor(b.distance/8.5)%4;
  // 4 alternating contact frames; front is only used for near-vertical paths.
  if(Math.abs(b.tx-b.x)<8&&Math.abs(b.ty-b.y)>8)return {n:[0,1,2,3][i],flip:false,lift:0};
  return {n:(b.face>0?[32,33,34,35]:[28,29,30,31])[i],flip:false,lift:0};
 }
 const m=actionMap[b.mode]||actionMap.idle;
 const n=motionFrame(m,b.id,t);
 return {n,flip:false,lift:b.mode==='hop'&&(n===82||n===44||n===55)?10:0,clean:b.mode==='scritch'};
}
function drawOffice(){officeBackground();
 const b=birds[selected];if(!b)return;if(b.mode==='walk'){rect(ctx,b.tx-9,b.ty-2,18,4,'#7ca4bd');rect(ctx,b.tx-3,b.ty-5,6,10,'#7ca4bd')}
 [...birds].sort((a,b)=>a.y-b.y).forEach(b=>{let {n,flip,lift,clean}=frameFor(b);shadow(ctx,b.x,b.y,42);stamp(ctx,b.id,n,b.x+(b.id<4&&b.mode==='wiggleSide'?(n===24?-1:1):0),b.y-lift,106,flip,clean);if(b.mode==='ticket'&&(n===39||n===84))effect(ctx,'!',b.x+30,b.y-78,clock);if(b.mode==='sleep')effect(ctx,'z',b.x+24,b.y-58,clock);label(ctx,paletteNames[b.id]+' · '+(b.mode==='walk'?'Walking':b.label),b.x,b.y-94,b.id===selected?'#2c6388':'#435971')});
}
function effect(c,type,x,y,t){
 c.save();if(type==='!'){rect(c,x,y,15,21,'#d59137');c.fillStyle='#fff';c.font='bold 17px system-ui';c.fillText('!',x+4,y+16);}else{const ink=dark?'#c4dfef':'#6f98b8';const z=['11111','00010','00100','01000','11111'];const rise=Math.floor((t*.8)%2)*2;for(const [dx,dy,px] of [[0,0,1],[9,-11,2]])for(let j=0;j<5;j++)for(let k=0;k<5;k++)if(z[j][k]==='1')rect(c,x+dx+k*px,y+dy+j*px-rise,px,px,ink)}c.restore()
}
function updateCards(t){
 updateStrips();
 for (const {cn,c,m,article} of cardElems){
  if(article.hidden||article.dataset.offscreen==="yes")continue;
  const {title}=m, age=t*1000*Number(speed.value);
  let n=motionFrame(m,selected,age),x=104,y=127,lift=0;
  if(title.startsWith('Side walk')){
    const progress=(age%3800)/3800, f=Math.min(1,progress*1.25);
    const forward=title.endsWith('→');x=forward?41+126*f:167-126*f;
    if(progress>.80)n=selected>=4?8:12;
  }
  if(title==='Happy hop'&&selected>=4&&n===82)lift=10; // airborne translation, not scaling
  if(title==='Happy hop'&&selected<4&&(n===55||n===44))lift=9;
  c.fillStyle=dark?'#405268':'#e3ebf2';c.fillRect(0,0,cn.width,cn.height);
  for(let x2=0;x2<cn.width;x2+=26)rect(c,x2,105,1,37,dark?'#536a83':'#cddbe5');rect(c,0,105,cn.width,1,dark?'#536a83':'#cddbe5');shadow(c,x,y,36);
  let mirror=title==='Side walk ←'&&n===12;
  stamp(c,selected,n,x+(selected<4&&m.key==='wiggleSide'?(n===24?-1:1):0),y-lift,128,mirror,m.key==='scritch');
  if(m.key==='ticket'&&(n===39||n===84))effect(c,'!',x+35,29,t);if(m.key==='sleep')effect(c,'z',x+37,60,t);
 }
}
function scheduleRender(){
 if(!loaded||raf||document.hidden||!routeActive)return;
 raf=requestAnimationFrame(loop);
}
function loop(ts){
 raf=0;
 if(document.hidden||!routeActive){last=0;return;}
 const visibleCards=cardElems.some(c=>!c.article.hidden&&c.article.dataset.offscreen!=='yes');
 if(!officeVisible&&!visibleCards){last=0;return;}
 if(!paused&&last&&ts-last<33){scheduleRender();return}
 const dt=last?Math.min(.05,(ts-last)/1000):0;last=ts;
 if(!paused){clock+=dt;if(officeVisible)birds.forEach(b=>step(b,dt))}
 if(officeVisible)drawOffice();
 if(visibleCards)updateCards(clock);
 if(!paused)scheduleRender();else last=0;
}
const officeObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{officeVisible=entries[0].isIntersecting;scheduleRender()},{rootMargin:'100px'}):null;
officeObserver?.observe(studio.getElementById('office-preview'));
function syncRoute(){
 routeActive=location.hash.slice(1).split('/')[0]==='tiny-ceo';
 if(!routeActive){if(raf){cancelAnimationFrame(raf);raf=0;last=0;}for(const card of cardElems){card.strip.replaceChildren();card.stripSpecies=undefined;}}
 if(routeActive)scheduleRender();
}
window.addEventListener('hashchange',syncRoute);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;last=0;}
 else scheduleRender();
});
syncRoute();
syncTheme();
canvas.addEventListener('pointerup',e=>{const r=canvas.getBoundingClientRect();setDest(birds[selected],{x:(e.clientX-r.left)*700/r.width,y:(e.clientY-r.top)*350/r.height});});
studio.querySelectorAll('[data-destination]').forEach(el=>el.onclick=()=>setDest(birds[selected],spots[el.dataset.destination]));
studio.getElementById('scritchAction').onclick=()=>playMotion('scritch');
studio.getElementById('wiggleAction').onclick=()=>playMotion('wiggleBack');
studio.getElementById('sideWiggleAction').onclick=()=>playMotion('wiggleSide');
studio.getElementById('restAction').onclick=()=>playMotion('rest');
studio.getElementById('seedAction').onclick=()=>playMotion('seed');
studio.getElementById('waterAction').onclick=()=>playMotion('water');
pause.onclick=()=>{paused=!paused;pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'Resume':'Pause';scheduleRender()};
auto.onclick=()=>{autoplay=!autoplay;auto.setAttribute('aria-pressed',String(autoplay));if(autoplay)birds.forEach(b=>b.wait=.25+b.id*.4);scheduleRender()};
speed.addEventListener('change',scheduleRender);
// A direct first visit can start before the service worker controls the page.
 // Once the worker claims this page, fetch the same exact URLs so its optional
 // offline cache is populated even if the first image loads happened earlier.
 const worker=navigator.serviceWorker;
 const alreadyControlled=Boolean(worker?.controller);
 function cacheAtlasesAfterClaim(){
  if(alreadyControlled||!worker)return;
  const cacheAtlases=()=>{void Promise.allSettled(ATLAS_DATA.map(uri=>fetch(uri)))};
  if(worker.controller)cacheAtlases();
  else worker.addEventListener('controllerchange',cacheAtlases,{once:true});
 }
 Promise.all(ATLAS_DATA.map(uri=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=uri}))).then(images=>{
 cacheAtlasesAfterClaim();sources.push(...images);sources.slice(0,4).forEach((src,id)=>cleanBow.push(bowOnly(src,id)));
 portraits.forEach((pic,i)=>stamp(pic.getContext('2d'),i,8,48,68,84));birds=createBirds();
 if(paused){pause.setAttribute('aria-pressed','true');pause.textContent='Resume';auto.setAttribute('aria-pressed','false')}loaded=true;studio.getElementById('studio-status').textContent='Interactive motion demo · no sign-in or backend required.';scheduleRender()
}).catch(()=>{studio.getElementById('studio-status').textContent='Birb sprites could not load. Open this page online and reload to retry.'});

}
