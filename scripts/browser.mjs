import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createApp} from '../server.mjs';
const {server,store}=createApp();
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('.entry').first().waitFor();
 await page.locator('#new').click();await page.locator('[name=title]').fill('Browser article');await page.locator('[name=body]').fill('A published sample.');await page.getByRole('button',{name:'Save draft'}).click();
 await page.getByText('Saved · revision 1').waitFor();await page.locator('#publish').click();await page.getByText('Saved · revision 2').waitFor();assert.equal(await page.locator('.published-card').filter({hasText:'Browser article'}).count(),1);
 await page.getByText('v2 · published · Browser article').waitFor();assert(await page.locator('body').evaluate(e=>e.scrollWidth<=innerWidth+1));
}finally{await browser?.close();await new Promise(r=>server.close(r));store.close();}
