const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const waitForAtlasCache=page=>page.waitForFunction(async()=>{
 const keys=await caches.keys();
 const key=keys.find(k=>k.startsWith('smolbrain-v1:'));
 if(!key)return false;
 const c=await caches.open(key);
 return (await c.keys()).filter(r=>r.url.includes('/motion-studio/sprites/')&&r.url.endsWith('.webp')).length===8;
});
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'allow'});
 const page=await context.newPage();const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.goto('http://127.0.0.1:8766/');
 await page.waitForFunction(()=>navigator.serviceWorker.controller);
 assert.equal(requests.filter(n=>n.includes('/motion-studio/sprites/')&&n.endsWith('.webp')).length,0);
 // The desktop home is a balanced Bento grid, with canonical app links.
 const totalPosts=await page.locator('#blog-list .post-card').count();
 assert.equal(await page.locator('#home .blog-track .post-card:visible').count(),Math.min(totalPosts,6));
 const rows=await page.locator('#home .blog-track .post-card').evaluateAll(cards=>cards.map(c=>Math.round(c.getBoundingClientRect().top)));
 const expectedRows=Math.min(totalPosts,6);
 if(expectedRows===6){assert.equal(new Set(rows).size,2,JSON.stringify(rows));assert.equal(rows.filter(y=>y===rows[0]).length,3);}
 assert.equal(await page.locator('#home #ai-skills .skill-button').count(),4);
 assert.equal(await page.locator('.mobile-nav').isVisible(),false);
 assert.equal(await page.locator('#home .app-card[href="#smolpet"]').count(),1);

 await page.locator('#home a[href="#tiny-ceo"]').click();
 await page.getByText('Interactive motion demo · no sign-in or backend required.').waitFor({timeout:30000});
 await page.locator('#birds button').first().scrollIntoViewIfNeeded();
 assert.equal(await page.locator('#birds button').count(),8);
 if(process.env.MOTION_EVIDENCE)await page.screenshot({path:process.env.MOTION_EVIDENCE+'/desktop.png'});
 for(const name of ['Lulu','Coco','Dudu','Bibi','Crow','Myna','Lovebird','Pigeon']){
  await page.getByRole('button',{name:new RegExp('^'+name+' —')}).click();
  assert.equal(await page.locator('#selectedBirb').textContent(),'Selected · '+name);
  await page.getByRole('button',{name:'Movement',exact:true}).click();
  assert.equal(await page.locator('.motion-card:visible').count(),7);
  await page.getByRole('button',{name:'All',exact:true}).click();
  assert.equal(await page.locator('.motion-card:visible').count(),19);
 }
 await page.getByRole('button',{name:'Office preview',exact:true}).click();
 await page.getByRole('button',{name:'Autoplay',exact:true}).click();
 await page.getByRole('button',{name:'Wiggle · side',exact:true}).click();
 await page.waitForTimeout(250);
 const canvas=page.locator('#office');
 const data1=await canvas.evaluate(c=>c.toDataURL());
 await page.waitForTimeout(230);
 const data2=await canvas.evaluate(c=>c.toDataURL());
 assert.notEqual(data1,data2);
 await canvas.evaluate(c=>{
  const ctx=c.getContext('2d'),original=ctx.fillRect;
  c.dataset.paintCount='0';
  ctx.fillRect=function(...args){c.dataset.paintCount=String(Number(c.dataset.paintCount)+1);return original.apply(this,args)};
 });
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 await page.waitForTimeout(100);
 const p1=await canvas.evaluate(c=>c.toDataURL()),paints=await canvas.getAttribute('data-paint-count');await page.waitForTimeout(350);assert.equal(await canvas.evaluate(c=>c.toDataURL()),p1);assert.equal(await canvas.getAttribute('data-paint-count'),paints);
 await page.locator('.toggle').click();
 assert.equal(await page.locator('#motion-studio').getAttribute('data-theme'),'dark');
 await page.locator('#office').scrollIntoViewIfNeeded();
 if(process.env.MOTION_EVIDENCE)await page.screenshot({path:process.env.MOTION_EVIDENCE+'/dark.png'});
 assert.equal(errors.length,0,errors.join('\n'));
 // Smolpet remains the real animated landing page, using the canonical local atlas.
 await page.goto('http://127.0.0.1:8766/#home');
 await page.locator('#home .app-card[href="#smolpet"]').click();
 await page.locator('#smolpet.active').waitFor();
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#smolpet .star')).backgroundImage.includes('lulu.webp'));
 assert.equal(await page.locator('#smolpet .list [data-move]').count(),8);
 await page.locator('#smolpet [data-m="seed"]').click();
 assert.equal(await page.locator('#smolpet .play').getAttribute('href'),'https://smolpet.dubiluco.workers.dev/');
 await page.goto('http://127.0.0.1:8766/#blog');
 await page.locator('#blog.active').waitFor();
 assert.equal(await page.locator('#article-count').textContent(),totalPosts+' articles');
 const blogRows=await page.locator('#blog-list .post-card:visible').evaluateAll(cards=>cards.map(c=>Math.round(c.getBoundingClientRect().top)));
 assert.equal(new Set(blogRows).size,totalPosts,'Blog must be one article per row');
 assert.ok(await page.locator('#blog-list').evaluate(el=>Math.abs(el.clientWidth-el.parentElement.clientWidth)<3));
 // Published articles have metadata pixel icons without redundant section buttons.
 assert.equal(await page.locator('#blog-list .post-card .post-tag-row .meta-pixel').count(),totalPosts);
 for(const slug of ['morning','alert','review','routing','smolprint','java-versions']){
  assert.equal(await page.locator('#blog-list a[href="#post-'+slug+'"] .meta-pixel svg').count(),1);
  await page.goto('http://127.0.0.1:8766/#post-'+slug);
  const article=page.locator('#post-'+slug+'.active');
  await article.waitFor();
  assert.equal(await article.locator('.article-heading-meta .meta-pixel svg').count(),1);
  assert.equal(await article.locator('.article-heading-row .article-title-icon').count(),0);
  assert.equal(await article.locator('nav.note-shortcuts').count(),0);
  assert.equal(await article.getByText('Article outline',{exact:true}).count(),0);
 }
 await page.goto('http://127.0.0.1:8766/#post-review');
 await page.getByText('BirbBot: three RFC versions',{exact:false}).first().waitFor();
 await page.locator('#post-review a[href="#ai-bots"]').click();
 await page.locator('#ai-bots.active').waitFor();
 await page.getByText('Implementation outline',{exact:false}).first().waitFor();
 for(const alias of ['slack-bot','cloud-agent']){
  await page.goto('http://127.0.0.1:8766/#'+alias);
  await page.locator('#ai-bots.active').waitFor();
 }
 await page.goto('http://127.0.0.1:8766/#blog');
 await page.locator('#blog-list a[href="#post-java-versions"]').click();
 await page.locator('#post-java-versions.active').waitFor();
 await page.locator('#post-java-versions .bookmark').click();
 await page.locator('#header-back').click();
 await page.locator('#blog.active').waitFor();
 assert.ok(await page.locator('.saved-posts a[href="#post-java-versions"]').isVisible());
 await page.goto('http://127.0.0.1:8766/#ai/harnesses');
 await page.locator('#ai-harnesses.active').waitFor();
 await page.locator('#header-back').click();
 await page.locator('#ai.active').waitFor();
 await page.goto('http://127.0.0.1:8766/#tiny-ceo');
 await page.locator('#tiny-ceo.active').waitFor();
 // Reopened from cached offline resources.
 await waitForAtlasCache(page);
 await context.setOffline(true);
 await page.reload();
 await page.getByText('Interactive motion demo · no sign-in or backend required.').waitFor({timeout:30000});
 await page.goto('http://127.0.0.1:8766/#home');
 await page.goto('http://127.0.0.1:8766/#post-routing');
 await page.reload();
 await page.locator('#post-routing.active').waitFor();
 await page.locator('#post-routing .office-figure').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('#post-routing .office-figure img').naturalWidth>0);
 await page.goto('http://127.0.0.1:8766/#home');
 await page.getByRole('button',{name:'Search knowledge base'}).click();
 await page.locator('#search-input').fill('PWA');
 await page.waitForTimeout(250);
 assert.ok(await page.locator('#search-results a').count()>0);
 await context.close();
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const mp=await mobile.newPage();mp.on('pageerror',e=>errors.push(e.message));
 await mp.goto('http://127.0.0.1:8766/#tiny-ceo');
 await mp.getByText('Interactive motion demo · no sign-in or backend required.').waitFor({timeout:30000});
 await mp.locator('#birds button').first().scrollIntoViewIfNeeded();
 assert.equal(await mp.locator('#birds button').count(),8);
 assert.ok(await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const bounds=await mp.locator('#birds button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
 assert.equal(new Set(bounds).size,1);
 if(process.env.MOTION_EVIDENCE)await mp.screenshot({path:process.env.MOTION_EVIDENCE+'/mobile.png'});
 await mp.getByRole('button',{name:'Pigeon — Blue-grey · green neck'}).tap();
 await mp.getByRole('button',{name:'Office preview',exact:true}).tap();
 await mp.getByRole('button',{name:'Coffee break',exact:true}).tap();
 await mp.locator('#office').tap({position:{x:175,y:100}});
 // Mobile bottom navigation stays stationary while the document scrolls.
 await mp.goto('http://127.0.0.1:8766/#home');
 const nav=mp.locator('.mobile-nav');
 assert.equal(await nav.isVisible(),true);
 assert.equal(await mp.locator('#home .blog-track .post-card:visible').count(),Math.min(totalPosts,6));
 const navBefore=await nav.boundingBox();await mp.evaluate(()=>window.scrollTo(0,500));await mp.waitForTimeout(150);
 const navAfter=await nav.boundingBox();assert.ok(Math.abs(navBefore.y-navAfter.y)<1);
 await nav.locator('[data-tab="play"]').click();await mp.locator('#play.active').waitFor();
 await mp.locator('#play .app-card[href="#smolpet"]').click();await mp.locator('#smolpet.active').waitFor();
 await mp.waitForFunction(()=>getComputedStyle(document.querySelector('#smolpet .star')).backgroundImage.includes('lulu.webp'));
 await nav.locator('[data-tab="blog"]').click();await mp.locator('#blog.active').waitFor();
 assert.ok(await mp.locator('#header-back').isVisible());
 const headerBack=await mp.locator('#header-back').boundingBox(),search=await mp.locator('#search-open').boundingBox();
 assert.ok(Math.abs(headerBack.y+headerBack.height/2-search.y-search.height/2)<3);
 // Verify selected metadata icon layout and diagrams at mobile width, including dark mode.
 await mp.emulateMedia({reducedMotion:'reduce'});
 for(const slug of ['review','alert','morning','routing','smolprint']){
  await mp.goto('http://127.0.0.1:8766/#post-'+slug);
  await mp.locator('#post-'+slug+'.active').waitFor();
  assert.equal(await mp.locator('#post-'+slug+' .meta-pixel .spark').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.ok(await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await mp.goto('http://127.0.0.1:8766/#ai-bots');
 await mp.locator('#ai-bots.active').waitFor();
 await mp.locator('.toggle').click();
 assert.ok(await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await nav.locator('[data-tab="learn"]').click();await mp.locator('#learn.active').waitFor();
 assert.ok(await mp.locator('#learn-content .card[href="#learning-system-design"]').isVisible());
 await mp.goto('http://127.0.0.1:8766/#tiny-ceo');
 await waitForAtlasCache(mp);
 await mobile.setOffline(true);
 await mp.reload();
 await mp.getByText('Interactive motion demo · no sign-in or backend required.').waitFor({timeout:30000});
 assert.equal(errors.length,0,errors.join('\n'));
 await browser.close();
 console.log('PASS: real Chromium desktop/mobile, 8 birds, 19 motions, group filter, office wiggle, pause, global dark mode, touch, no home atlas network, cached offline, search, no JS errors');
})().catch(e=>{console.error(e);process.exit(1)});
