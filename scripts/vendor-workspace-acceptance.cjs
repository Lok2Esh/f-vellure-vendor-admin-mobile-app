const { chromium, expect }=require('../../f-vellure-vendor-admin-web-app/node_modules/@playwright/test');
const { join }=require('node:path');
const api='http://127.0.0.1:4100/api';
const base='http://127.0.0.1:8082';
const artifacts=join(__dirname,'../../.vellure-local/verification');
const date=new Date(Date.now()+45*86400000).toISOString().slice(0,10);
async function request(path, token, body) {
 const headers={'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})};
 const res=await fetch(api+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});
 const data=await res.json();
 if(!res.ok) throw Error(path+': '+res.status+' '+JSON.stringify(data));
 return data.data;
}
(async()=> {
 const timestamp=Date.now();
 const email='vendor-visual-'+timestamp+'@vellure.test', password='Local-test-123!#';
 const displayName='Studio Juniper | QA';
 const vendor=await request('/vendor/register',null,{email,password,displayName});
 const admin=await request('/session',null,{role:'admin'});
 const customer=await request('/session',null,{role:'customer'});
 const photos=await request('/vendor/photo-library',vendor.token);
 const setup=async suffix=>{
   const title='Visual QA '+suffix+' '+timestamp;
   const listing=await request('/vendor/listings',vendor.token,{title,description:'Fictional UI test listing, not a live service.',city:'Patiala',categoryId:'wedding',serviceType:'decor',functionIds:['wedding'],pricePaise:1250000,photos:photos.slice(0,5)});
   await request('/admin/listings/'+listing.id+'/decision',admin.token,{decision:'approved'});
   const item=await request('/requests',customer.token,{listingId:listing.id,eventDate:date,guests:30,note:'Fictional QA request.'});
   return {title,id:item.id,listingId:listing.id};
 };
 const [accepted,declined]=await Promise.all([setup('accept'),setup('decline')]);
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
   for (const [mode,width,height] of [['mobile',390,844],['desktop',1280,850]]){
     const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
     const errors=[];page.on('pageerror',error=>errors.push(error.message));
     const navigation={waitUntil:'domcontentloaded',timeout:120000};
     const byButton=name=>page.getByRole('button',{name,exact:true});
     const fill=(name,value)=>page.getByLabel(name,{exact:true}).fill(value);
     const capture=name=>page.screenshot({path:join(artifacts,'vendor-after-'+name+'-'+mode+'.png')});
     await page.goto(base,navigation);
     await expect(byButton('Sign in')).toBeVisible({timeout:60000});
     await capture('auth');
     await fill('Email',email); await fill('Password',password); await byButton('Sign in').click();
     await expect(byButton('Add service')).toBeVisible({timeout:30000});
     await capture('list');
     await byButton('Requests').click(); await byButton('Refresh requests').click();
     await capture('inbox');
     await byButton('Open request for '+accepted.title).click();
     if(mode==='mobile'){
       await byButton('Accept').click(); await expect(byButton('Send message')).toBeVisible();
       await expect(byButton('Send message')).toBeDisabled();
       await fill('Message','Fictional vendor confirms test details.'); await byButton('Send message').click();
       await expect(page.getByText('Fictional vendor confirms test details.',{exact:true})).toBeVisible();
       await fill('Offer price (INR)','bad'); await byButton('Send new offer').click();
       await expect(page.getByText('Enter a valid amount in INR.',{exact:true})).toBeVisible();
       await fill('Offer price (INR)','11500'); await byButton('Send new offer').click();
       await expect(page.getByText(/Offer sent/)).toBeVisible();
       const detail=(await request('/requests',vendor.token)).find(item=>item.id===accepted.id);
       expect(detail.offer.pricePaise).toBe(1150000);
       await capture('request');
       await byButton('Back to requests').click();
       await byButton('Open request for '+declined.title).click();
       await byButton('Decline').click(); await byButton('Keep request').click();
       await expect(byButton('Confirm decline')).toHaveCount(0);
       await byButton('Decline').click(); await byButton('Confirm decline').click();
       await expect(page.getByText('Request declined.',{exact:true})).toBeVisible();
       expect(((await request('/requests',vendor.token)).find(item=>item.id===declined.id)).status).toBe('declined');
       await expect(byButton('Send message')).toHaveCount(0);
     } else {
       await expect(page.getByText('Fictional vendor confirms test details.',{exact:true})).toBeVisible();
       await capture('request');
     }
     await byButton('Back to requests').click();await byButton('Listings').click();
     await expect(byButton('Add service')).toBeVisible();
     expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
     expect(errors).toEqual([]);
     await byButton('Sign out').click(); await expect(byButton('Sign in')).toBeVisible();
     await page.close();
     console.log('PASS vendor visual acceptance: '+mode);
   }
 } finally{
   await browser.close();
   for (const item of [accepted,declined]) await request('/admin/listings/'+item.listingId+'/decision',admin.token,{decision:'rejected'});
 }
})().catch(e=>{console.error(e);process.exitCode=1});

