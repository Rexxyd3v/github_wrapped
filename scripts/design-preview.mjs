import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch();
const page = await browser.newPage({reducedMotion:'reduce'});
const issues=[];
page.on('pageerror', error => issues.push(error.message));
await mkdir('.next/design-previews', {recursive:true});
for (const [width,height] of [[1440,900],[375,812],[812,375],[320,720]]) {
 await page.setViewportSize({width,height});
 for (const path of (width===320?['/']:['/','/generate','/explore','/dashboard','/about','/account','/signin','/privacy','/terms','/report/demo', ...Array.from({length:9},(_,i)=>'/wrapped/demo?chapter='+(i+1))])) {
  await page.goto('http://localhost:3000'+path);
  await page.locator('h1').first().waitFor({timeout:15000});
  await page.evaluate(() => document.fonts.ready);
  if (path.startsWith('/wrapped')) await page.waitForFunction(chapter => document.querySelector('.story-page')?.dataset.chapter===chapter, path.split('=').at(-1));
  const overflow = await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth);
  if (overflow) issues.push({width,path,overflow});
  if ((width===1440 || width===375) && ['/', '/generate','/explore','/wrapped/demo?chapter=6'].includes(path)) await page.screenshot({caret:'initial',path:'.next/design-previews/'+width+'-'+(path.replaceAll(/[^a-z0-9]+/g,'-').slice(1)||'home')+'.png'});
 }
}
console.log(JSON.stringify(issues));
await browser.close();

