const {test,expect}=require('@playwright/test');
test('intro plays and unlocks',async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#skip-intro')).toBeVisible();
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
 await page.goto('/certificate.html',{waitUntil:'domcontentloaded'});
 await page.locator('#name').fill('Sacred Stone Test');
 await page.getByRole('button',{name:'Create certificate'}).click();
 await expect(page.locator('#vector')).toBeEnabled();
 await expect(page).toHaveScreenshot('certificate-layout.png',{animations:'disabled',maxDiffPixelRatio:.015});
});