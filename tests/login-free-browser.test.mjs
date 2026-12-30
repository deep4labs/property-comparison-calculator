import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { emptyProperty } from '../src/types.ts';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve('dist'), base='/property-comparison-calculator/';
const origin='https://calculator-combined-fixture.invalid';
const api='https://example.invalid/functions/v1/analyze-property';
const dataKey='agyan360_properties_v1';
const markers=['PRIVATE-NICKNAME-ONE','PRIVATE-STREET-ONE','PRIVATE-NOTE-ONE','PRIVATE-NICKNAME-TWO','PRIVATE-STREET-TWO','PRIVATE-NOTE-TWO'];
const one={...emptyProperty(),id:'synthetic-one',name:markers[0],address:markers[1],notes:markers[2],city:'Synthetic City',locality:'',projectName:'',location:'',price:5000000,area:1000,downPayment:1000000,interestRate:8.5,tenureYears:20};
const two={...emptyProperty(),id:'synthetic-two',name:markers[3],address:markers[4],notes:markers[5],city:'Synthetic City',locality:'Public Sector Two',projectName:'Public Project Two',price:6000000,area:1250,downPayment:1000000,interestRate:8.5,tenureYears:20};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
const desktop=process.env.TEST_VIEWPORT==='desktop',viewport=desktop?{width:1440,height:900}:{width:390,height:844};
let blocked=0,checks=[],requests=[];
const verify=(label,ok)=>{assert.ok(ok,label);checks.push(label)};
try{
 const context=await browser.newContext({viewport,isMobile:!desktop,hasTouch:!desktop,serviceWorkers:'block'});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.href===api){
   const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   requests.push(route.request().postDataJSON());
   return route.fulfill({status:429,contentType:'application/json',headers,body:JSON.stringify({error:'Synthetic analysis unavailable; local comparison unaffected.'})});
  }
  if(url.origin!==origin||!url.pathname.startsWith(base)){blocked++;return route.abort('blockedbyclient');}
  const path=resolve(root,url.pathname.slice(base.length)||'index.html');
  if(!path.startsWith(root+sep))return route.abort('blockedbyclient');
  const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'}[extname(path)]||'application/octet-stream';
  try{return await route.fulfill({status:200,contentType:mime,body:await readFile(path)})}catch{return route.fulfill({status:404,body:'Fixture not found'})}
 });
 await context.addInitScript(({origin,dataKey,one,two})=>{if(location.origin===origin&&!sessionStorage.getItem('seed')){localStorage.setItem(dataKey,JSON.stringify([one,two]));sessionStorage.setItem('seed','1')}},{origin,dataKey,one,two});
 const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+base,{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:markers[0]}).waitFor();
 await page.getByRole('heading',{name:markers[3]}).waitFor(); verify('both fixtures visible without login',await page.getByRole('heading',{name:markers[3]}).isVisible());
 await page.getByRole('button',{name:'Open EMI Calculator'}).click();
 await page.getByRole('heading',{name:'EMI Calculator'}).waitFor();
 verify('normal EMI amount',await page.getByText('₹21,696',{exact:true}).isVisible());
 await page.getByLabel('Tenure (years)').fill('0');
 verify('invalid tenure suppresses output',await page.getByRole('status').getByText(/Enter a valid loan amount/).isVisible()&&await page.getByText('Monthly EMI',{exact:true}).count()===0);
 await page.getByLabel('Loan Amount (₹)').fill('12000');await page.getByLabel('Annual Interest Rate (%)').fill('0');await page.getByLabel('Tenure (years)').fill('1');
 verify('zero-interest EMI correct',await page.getByText('₹1,000',{exact:true}).isVisible());
 await page.getByLabel('Loan Amount (₹)').fill('-1');
 verify('negative principal suppressed',await page.getByRole('status').getByText(/Enter a valid loan amount/).isVisible());
 await page.getByRole('button',{name:'Back to Home'}).click();
 await page.getByRole('button',{name:'Compare Now'}).click();
 await page.getByRole('heading',{name:'Comparison Dashboard'}).waitFor();
 verify('two property comparison independent of online service',await page.getByText('2 properties compared',{exact:true}).isVisible()&&requests.length===0);
 verify('comparison priority controls work',await page.getByRole('button',{name:'Lowest Price: weight 3'}).isEnabled());
 await page.getByRole('button',{name:'Lowest Price: weight 3'}).click();
 verify('priority selected',await page.getByRole('button',{name:'Lowest Price: weight 3'}).getAttribute('aria-pressed')==='true');
 await page.getByRole('button',{name:'Back to Home'}).click();
 await page.getByRole('button',{name:/AI Property Intelligence/}).click();
 await page.getByRole('button',{name:'विश्लेषण शुरू करें'}).click();
 await page.getByText('Synthetic analysis unavailable; local comparison unaffected.').waitFor();
 verify('single remote request stubbed safely',requests.length===1&&requests[0].mode==='single');
 verify('normalized nickname and private address omitted from single payload',requests[0].city==='Synthetic City'&&requests[0].locality===''&&requests[0].projectName===''&&!markers.some(m=>JSON.stringify(requests[0]).includes(m)));
 await page.getByRole('button',{name:'प्रॉपर्टी A बनाम B'}).click();
 await page.getByRole('button',{name:'विश्लेषण शुरू करें'}).click();
 await page.getByText('Synthetic analysis unavailable; local comparison unaffected.').waitFor();
 verify('comparison request only contains public data',requests.length===2&&requests[1].mode==='compare'&&requests[1].localityB==='Public Sector Two'&&requests[1].projectNameB==='Public Project Two'&&!markers.some(m=>JSON.stringify(requests[1]).includes(m)));
 await page.getByRole('button',{name:'होम पर वापस जाएँ'}).click();
 await page.getByRole('button',{name:'Compare Now'}).click();
 await page.getByRole('heading',{name:'Comparison Dashboard'}).waitFor();
 verify('local comparison remains usable after remote refusal',await page.getByText('2 properties compared',{exact:true}).isVisible());
 verify('viewport has no horizontal document overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.getByRole('button',{name:'Back to Home'}).click();
 // Replace ONLY fixture storage to test a legacy record with no public identity.
 await page.evaluate(({key,one})=>localStorage.setItem(key,JSON.stringify([{...one,city:'',location:'',locality:'',projectName:''}])),{key:dataKey,one});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/AI Property Intelligence/}).click();await page.getByRole('button',{name:'विश्लेषण शुरू करें'}).click();
 await page.getByText(/Add a public city, locality or project name/).waitFor();
 verify('no public identity fails locally, sends no request',requests.length===2);
 verify('private fixtures not changed by analysis',JSON.parse(await page.evaluate(key=>localStorage.getItem(key),dataKey))[0].notes===markers[2]);
 verify('no browser page errors',errors.length===0);
 console.log(JSON.stringify({viewport,passed:checks.length,checks,stubbedAnalysisRequests:requests.length,blockedExternalRequests:blocked,externalNetworkCalls:0},null,2));
 await context.close();
}finally{await browser.close()}
