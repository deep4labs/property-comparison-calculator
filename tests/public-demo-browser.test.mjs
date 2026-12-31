import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin='https://property-demo-fixture.invalid';
const base='/agyan360.com/demos/property-comparison/';
const root=resolve('dist');
const originalKey='agyan360_properties_v1', demoKey='agyan360_property_calculator_client_demo_v1';
const oldValue=JSON.stringify([{id:'original-origin-marker',name:'ORIGINAL PRIVATE FIXTURE NEVER LOADED'}]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
const checks=[];
const verify=(name,condition)=>{assert.ok(condition,name);checks.push(name)};
try {
 for(const [device,viewport] of [['mobile',{width:390,height:844}],['desktop',{width:1440,height:900}]]) {
  const ctx=await browser.newContext({viewport,isMobile:device==='mobile',hasTouch:device==='mobile',serviceWorkers:'block',acceptDownloads:true});
  const foreign=[];
  const errors=[];
  await ctx.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin||!url.pathname.startsWith(base)){foreign.push(url.href);return route.abort('blockedbyclient')}
   const path=resolve(root,url.pathname.slice(base.length)||'index.html');
   if(!path.startsWith(root+sep))return route.abort('blockedbyclient');
   const contentType={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'}[extname(path)]||'application/octet-stream';
   try{return route.fulfill({status:200,contentType,body:await readFile(path)})}catch{return route.fulfill({status:404,body:'not found'})}
  });
  await ctx.addInitScript(({origin,originalKey,oldValue})=>{
   if(location.origin===origin&&!sessionStorage.getItem('fixtureSeed')){localStorage.setItem(originalKey,oldValue);sessionStorage.setItem('fixtureSeed','1')}
   window.print=()=>{window.__PRINT_REQUESTED__=true};
  },{origin,originalKey,oldValue});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+base,{waitUntil:'domcontentloaded'});
  await page.getByText('Client demo · Sample data only.').waitFor();
  verify(device+' clear demo label',await page.getByText('Live analysis is off.').count()===1);
  verify(device+' original storage ignored',await page.getByText('ORIGINAL PRIVATE FIXTURE NEVER LOADED').count()===0 && await page.getByText('No properties added yet').isVisible());
  await page.getByRole('button',{name:'Load sample properties'}).click();
  await page.getByRole('heading',{name:'Sample Apartment B'}).waitFor();
  verify(device+' two sample properties ready',await page.getByRole('heading',{name:'Sample Apartment A'}).isVisible());
  verify(device+' original storage unchanged',await page.evaluate(({originalKey,oldValue,demoKey})=>localStorage.getItem(originalKey)===oldValue&&JSON.parse(localStorage.getItem(demoKey)).length===2,{originalKey,oldValue,demoKey}));
  await page.reload();await page.getByRole('heading',{name:'Sample Apartment B'}).waitFor();
  verify(device+' samples survive reload',await page.getByRole('heading',{name:'Sample Apartment A'}).isVisible());
  await page.getByRole('button',{name:'Edit',exact:true}).first().click();
  await page.getByLabel('Approach road width (metres)').fill('12');
  await page.getByText('RERA registration / phase · Not reviewed',{exact:true}).click();
  const review=page.locator('details').filter({hasText:'RERA registration / phase'}).first();
  verify(device+' incomplete reference cannot mark reviewed',!await review.getByRole('checkbox').isEnabled());
  await review.getByLabel('Document / case reference').fill('QA fictional reference');
  await review.getByLabel('Date reviewed').fill('2026-12-31');
  await review.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Save Changes'}).click();
  verify(device+' buyer measurements and review note persist',await page.evaluate(({demoKey})=>{const p=JSON.parse(localStorage.getItem(demoKey))[0];return p.buyerDecision.measurements.roadWidthM===12&&p.buyerDecision.references.rera.reviewed===true&&p.buyerDecision.references.rera.reference==='QA fictional reference'},{demoKey}));
  await page.getByRole('button',{name:'Open EMI Calculator'}).click();
  verify(device+' normal EMI unchanged',await page.getByText('₹21,696',{exact:true}).isVisible());
  await page.getByLabel('Loan Amount (₹)').fill('12000');
  await page.getByLabel('Annual Interest Rate (%)').fill('0');
  await page.getByLabel('Tenure (years)').fill('1');
  verify(device+' no-interest EMI',await page.getByText('₹1,000',{exact:true}).isVisible());
  await page.getByLabel('Tenure (years)').fill('0');
  verify(device+' invalid tenure blocked',await page.getByRole('status').getByText(/Enter a valid loan amount/).isVisible());
  await page.getByRole('button',{name:'Back to Home'}).click();
  await page.getByRole('button',{name:'Compare Now'}).click();
  verify(device+' actual comparison',await page.getByText('2 properties compared').isVisible());
  verify(device+' buyer priorities available',await page.getByRole('heading',{name:'Property buying priorities'}).isVisible());
  verify(device+' investment default selected',await page.getByRole('button',{name:'Rental / investment'}).getAttribute('aria-pressed')==='true'&&await page.getByRole('slider',{name:'Rental demand & net yield priority'}).inputValue()==='35');
  await page.getByRole('button',{name:'Own residence'}).click();
  verify(device+' own-residence priorities switch',await page.getByRole('slider',{name:'Public amenities priority'}).inputValue()==='25'&&await page.getByRole('slider',{name:'Rental demand & net yield priority'}).inputValue()==='10');
  verify(device+' actual net operating yield calculation available',await page.getByRole('row',{name:/Net operating yield/}).count()===1);
  verify(device+' legal gate clearly unverified',await page.getByText(/Legal checklist: 0\/6 user-noted reviews; not independently verified/).count()===1&&await page.getByText(/Legal checklist: 1\/6 user-noted reviews; not independently verified/).count()===1);
  await page.getByText('Court / RERA proceedings',{exact:true}).click();
  verify(device+' official court portal present',await page.getByRole('link',{name:'District eCourts'}).isVisible());
  await page.getByRole('button',{name:'Lowest Price: weight 3'}).click();
  verify(device+' priority choice',await page.getByRole('button',{name:'Lowest Price: weight 3'}).getAttribute('aria-pressed')==='true');
  verify(device+' comparison sharing disabled',await page.getByRole('button',{name:'Share Results'}).count()===0);
  const popupPromise=page.waitForEvent('popup');
  await page.getByRole('button',{name:'Download PDF Report'}).click();
  const popup=await popupPromise;
  await popup.getByText('CLIENT DEMO — fictitious sample figures only').waitFor();
  verify(device+' print report has clear demo watermark',await popup.getByText('CLIENT DEMO — fictitious sample figures only').isVisible());
  verify(device+' print report includes buyer decision and legal checklist',await popup.getByRole('heading',{name:'Buyer decision priorities — Own residence'}).isVisible()&&await popup.getByRole('heading',{name:'Legal due diligence — document checklist'}).isVisible());
  verify(device+' print report includes both sample figures',await popup.getByText('Sample Apartment A',{exact:true}).count()>0&&await popup.getByText('Sample Apartment B',{exact:true}).count()>0);
  // PDF itself is generated by the user's print dialog; inspect the actual report document.
  await popup.close();
  await page.getByRole('button',{name:'Verification checklist'}).click();
  verify(device+' official legal papers guide shown',await page.getByRole('heading',{name:'Papers to obtain and official checks'}).isVisible()&&await page.getByRole('link',{name:'NCLT orders'}).isVisible());
  verify(device+' offline checklist rendered',await page.getByRole('heading',{name:'Property verification checklist'}).isVisible());
  verify(device+' honest live analysis off',await page.getByText(/Live AI analysis is disabled/).isVisible()&&await page.getByRole('button',{name:'विश्लेषण शुरू करें'}).count()===0);
  const capability=await page.evaluate(async()=>{try{await fetch('https://forbidden.invalid/');return 'unexpected'}catch{return 'blocked'}});
  verify(device+' CSP blocks network even with direct fetch',capability==='blocked'&&foreign.length===0);
  await page.getByRole('button',{name:'Back to Home'}).click();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download backup JSON'}).click();
  const file=await download;
  const content=await readFile(await file.path(),'utf8');
  verify(device+' backup contains two samples not old origin',JSON.parse(content).properties.length===2&&!content.includes('ORIGINAL PRIVATE'));
  await page.getByLabel('Select property backup JSON file').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(content)});
  await page.getByRole('button',{name:'Confirm import'}).waitFor();
  await page.getByRole('button',{name:'Confirm import'}).click();
  verify(device+' replay duplicates not imported',await page.getByText(/Nothing new to import/).isVisible());
  verify(device+' still exactly two samples',await page.evaluate(({demoKey})=>JSON.parse(localStorage.getItem(demoKey)).length===2,{demoKey}));
  verify(device+' no viewport overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  verify(device+' zero page errors or external requests',errors.length===0&&foreign.length===0);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForTimeout(500);
  await page.screenshot({path:'/tmp/property-demo-'+device+'.png',fullPage:true});
  await ctx.close();
 }
 console.log(JSON.stringify({passed:checks.length,checks,externalRequests:0},null,2));
} finally{await browser.close()}
