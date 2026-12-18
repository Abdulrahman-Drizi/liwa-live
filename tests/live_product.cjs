// Opt-in only. Consumes one free generation for the public demo basket.
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const host=await browser.newPage();
    await host.goto('https://liwa-live.onrender.com/#sell');
    await host.locator('#create').click();
    await host.locator('#source').waitFor({timeout:120000});
    const link=await host.locator('.share a').getAttribute('href');
    await host.locator('#source').selectOption({label:'Reconstruct from phone photos'});
    const views=host.locator('#views input');
    await views.nth(0).setInputFiles('front.jpg');
    await views.nth(2).setInputFiles('side.jpg');
    await host.locator('#consent').check();
    await host.locator('#submitJob').click();
    for(let i=0;i<90;i++){
      await host.waitForTimeout(5000);
      const msg=await host.locator('#jobMsg').innerText();
      console.log('RESULT',msg);
      if(msg.includes('shape ready'))break;
      if(await host.locator('#submitJob').isEnabled()||i===89)throw Error('No shape');
    }
    await host.locator('#preview').click();
    const loaded=page=>page.waitForFunction(()=>document.querySelector('model-viewer')?.loaded,null,{timeout:60000});
    await loaded(host);
    console.log('RESULT preview rendered');
    await host.locator('#publish').click();
    await host.waitForURL(/#tent-1$/);
    const guest=await browser.newPage();
    await guest.goto(link.replace('#map','#tent-1'));
    await guest.getByRole('button',{name:'Inspect product',exact:true}).click();
    await loaded(guest);
    console.log('PASS: real product rendered in independent visitor session');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
