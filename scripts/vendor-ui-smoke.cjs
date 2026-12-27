const { chromium } = require('../../f-vellure-vendor-admin-web-app/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=> {
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
   for(const width of [320,390,1280]){
     const ctx=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce'});
     try{
       const page=await ctx.newPage();
       const errors=[];
       page.on('pageerror',error=>errors.push(error.message));
       const button=name=>page.getByRole('button',{name,exact:true});
       const widthIsSafe=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
       await page.goto('http://127.0.0.1:8082');
       await button('Enter legacy demo').click({timeout:25000});
       await button('Add service').waitFor({timeout:25000});
       assert.equal(await widthIsSafe(),true);
       await button('Add service').click();
       await page.getByLabel('Service name',{exact:true}).fill('Viewport smoke example');
       await button('Category').click();
       await page.getByRole('button',{name:/\/ Havan$/}).click();
       assert.equal(await widthIsSafe(),true);
       await button('Submit for review').click();
       await page.getByText(/Enter the service name/).waitFor();
       await button('Cancel').click();
       await button('Requests').click();
       await page.getByText('Service requests',{exact:true}).waitFor();
       assert.equal(await widthIsSafe(),true);
       assert.deepEqual(errors,[]);
       console.log('PASS vendor UI: '+width+'px, reduced motion, category picker, invalid form, inbox');
     }finally{await ctx.close();}
   }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

