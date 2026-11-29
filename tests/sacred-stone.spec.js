const {test,expect}=require('@playwright/test');
test('intro plays and unlocks',async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#skip-intro')).toBeVisible();
 await expect.poll(()=>page.locator('#temple-intro-image').evaluate(img=>img.complete&&img.naturalWidth>0)).toBeTruthy();
 await expect(page.locator('#entrance svg, #entrance canvas, #intro-photo')).toHaveCount(0);
 await expect(page.locator('.intro-ai-label')).toHaveText('AI-generated illustration');
 await page.screenshot({path:info.outputPath('intro.png')});
 await expect(page.locator('#entrance')).toBeHidden({timeout:15000});
 await expect(page.locator('#home h1')).toBeVisible();
 expect(errors).toEqual([]);
});
test('skip, replay and title outline',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.locator('#skip-intro').click();
 await expect(page.locator('#entrance')).toBeHidden();
 expect(await page.locator('#home h1').evaluate(e=>getComputedStyle(e).outlineStyle)).toBe('none');
 await page.locator('#replay-intro').click();
 await expect(page.locator('#skip-intro')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('#entrance')).toBeHidden();
});
test('reduced motion and responsive homepage',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#entrance')).toBeHidden();
 await expect(page.locator('#home h1')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBeTruthy();
 await page.screenshot({path:info.outputPath('homepage.png')});
});
for(const lab of [{id:'build',range:'build-range',max:9},{id:'caves',range:'cave-range',max:7}]){
 test(lab.id+' scroll forward and backward',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/#'+lab.id,{waitUntil:'domcontentloaded'});
 const range=page.locator('#'+lab.range);
 await expect(range).toBeVisible();
 await range.evaluate((e,max)=>{e.value=max;e.dispatchEvent(new Event('input',{bubbles:true}));},lab.max);
 await expect(range).toHaveValue(String(lab.max));
 await page.screenshot({path:info.outputPath(lab.id+'.png')});
 await page.evaluate(id=>document.querySelector('#'+id+' .lab-step').scrollIntoView({block:'center',behavior:'instant'}),lab.id);
 await expect.poll(async()=>Number(await range.inputValue())).toBeLessThan(lab.max);
 await page.evaluate(id=>document.querySelector('#'+id+' .lab-step:last-of-type')?.scrollIntoView({block:'center',behavior:'instant'}),lab.id);
 await expect.poll(async()=>Number(await range.inputValue())).toBeGreaterThan(0);
 });
}
test('certificate personalized SVG and PNG downloads',async({page},info)=>{
 await page.addInitScript(()=>localStorage.setItem('sacred-stone-completed-v1','yes'));
 await page.goto('/certificate.html',{waitUntil:'domcontentloaded'});
 await page.locator('#name').fill('Sacred Stone Test');
 await page.getByRole('button',{name:'Create certificate'}).click();
 await expect(page.locator('#vector')).toBeEnabled();
 await page.screenshot({path:info.outputPath('certificate.png')});
 for(const id of ['vector','png']){
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#'+id).click()]);
 expect(await download.failure()).toBeNull();
 expect(download.suggestedFilename()).toMatch(id==='vector'?/\.svg$/i:/\.png$/i);
 }
});
test('visual regression: certificate layout',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-11-29T12:00:00Z'));
 await page.addInitScript(()=>localStorage.setItem('sacred-stone-completed-v1','yes'));
 await page.goto('/certificate.html',{waitUntil:'domcontentloaded'});
 await page.locator('#name').fill('Sacred Stone Test');
 await page.getByRole('button',{name:'Create certificate'}).click();
 await expect(page.locator('#vector')).toBeEnabled();
 await expect(page).toHaveScreenshot('certificate-layout.png',{animations:'disabled',maxDiffPixelRatio:.015});
});
test('finale, sources and certificate wording',async({page})=>{
 await page.goto('/#finale',{waitUntil:'domcontentloaded'});
 expect(await page.evaluate(()=>Boolean(document.querySelector('#certificate').compareDocumentPosition(document.querySelector('#references'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBeTruthy();
 await expect(page.locator('footer')).toContainText('School project');
 await page.addInitScript(()=>localStorage.setItem('sacred-stone-completed-v1','yes'));
 await page.goto('/certificate.html');
 await expect(page.locator('body')).not.toContainText('Not an official qualification');
 await expect(page.locator('body')).not.toContainText('Your name stays on your device');
});

test('certificate requires full journey, not a menu jump',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/#certificate',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#certificate-menu')).toBeVisible();
 await expect(page.locator('#certificate-percent')).not.toHaveText('100%');
 await expect(page.locator('#certificate-link')).toHaveAttribute('aria-disabled','true');
 await page.goto('/certificate.html');
 await expect(page.locator('#locked-certificate')).toBeVisible();
 await page.goto('/?v=11.5',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=Math.max(100,innerHeight*1.2)){window.scrollTo(0,y);await new Promise(requestAnimationFrame);}window.scrollTo(0,document.documentElement.scrollHeight);await new Promise(requestAnimationFrame);});
 await expect(page.locator('#certificate-link')).toHaveAttribute('aria-disabled','false',{timeout:10000});
 await expect(page.locator('#certificate-percent')).toHaveText('100%');
 await page.reload();await expect(page.locator('#certificate-percent')).toHaveText('100%');
 await page.goto('/certificate.html');
 await expect(page.locator('#name')).toBeVisible();
});

test('above 70 percent can finish early only after confirmation',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/#home',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{const counts={home:1,intro:1,build:5,caves:4,monuments:6,museum:4,quiz:2,finale:1,references:1};const keys=[...document.querySelectorAll('#home,#intro,.chapter,#build,#caves,#monuments,#museum,#quiz,#finale,#references')].flatMap(el=>Array.from({length:counts[el.id]||1},(_,i)=>el.id+':'+i));localStorage.setItem('sacred-stone-progress-v2',JSON.stringify(keys.slice(0,Math.ceil(keys.length*.76))));});
 await page.goto('/?v=11.4#certificate',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#certificate-link')).toHaveAttribute('aria-disabled','false');
 await page.locator('#certificate-link').click();
 await expect(page.locator('#finish-journey')).toBeVisible();
 await page.locator('#finish-continue').click();
 await expect(page.locator('#finish-journey')).toBeHidden();
 expect(await page.evaluate(()=>localStorage.getItem('sacred-stone-early-claim-v1'))).toBeNull();
 await page.locator('#certificate-link').click();
 await page.locator('#finish-confirm').click();
 await expect(page.locator('#name')).toBeVisible();
});

test('logo has transparent corners and loads in the header',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?v=11.5',{waitUntil:'domcontentloaded'});
 const logo=page.locator('header .brand img');
 await expect(logo).toBeVisible();
 await expect.poll(()=>logo.evaluate(e=>e.complete&&e.naturalWidth>0)).toBeTruthy();
 await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href','assets/sacred-stone-round.svg');
 const pixels=await logo.evaluate(img=>{const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,96,96);return [ctx.getImageData(0,0,1,1).data[3],ctx.getImageData(48,48,1,1).data[3]];});
 expect(pixels).toEqual([0,255]);
});
test('monument filter, details, glossary and quiz',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/#monuments',{waitUntil:'domcontentloaded'});
 await page.locator('#tabs [data-site="Badami"]').click();
 await page.locator('#search').fill('Cave 3');
 await expect(page.locator('#cards article')).toHaveCount(1);
 await page.locator('#cards [data-mon]').click();
 await expect(page.locator('#detail')).toBeVisible();
 await page.locator('#detail .close').click();
 await expect(page.locator('#detail')).toBeHidden();
 await page.locator('#term-search').fill('Garbhagriha');
 await expect(page.locator('#dictionary article')).toHaveCount(1);
 await page.locator('[data-q="0"][data-a="2"]').click();
 await expect(page.locator('#answer-0')).toHaveText('Correct.');
});
