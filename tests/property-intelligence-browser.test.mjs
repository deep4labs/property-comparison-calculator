import assert from 'node:assert/strict';
import {indiaToday} from '../src/lib/rentalEvidence.ts';
import {readFile} from 'node:fs/promises';import {resolve,extname,sep} from 'node:path';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin='https://property-v3-qa.invalid',root=resolve('dist-intelligence');
let n=0;const check=(ok,label)=>{assert.ok(ok,label);console.log('PASS '+label);n++};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{for(const width of [360,390,412,1440]){
const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',geolocation:{latitude:28.5355,longitude:77.391,accuracy:42},permissions:['geolocation']});let mapRequests=0,frameRequests=0,unexpected=0;
await ctx.route('**/*',async route=>{const u=new URL(route.request().url());
 if(u.hostname==='tile.openstreetmap.org'){mapRequests++;return route.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF9sAAAAASUVORK5CYII=','base64')})}
 if(u.hostname==='www.openstreetmap.org'){frameRequests++;return route.fulfill({status:200,contentType:'text/html',body:'<h1>Mock OSM embed / no live map tiles</h1>'})}
 if(u.origin!==origin){unexpected++;return route.abort()}
 const path=resolve(root,u.pathname.slice(1)||'index.html');if(!path.startsWith(root+sep))return route.abort();try{return route.fulfill({status:200,body:await readFile(path),contentType:{'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'}[extname(path)]||'application/octet-stream'})}catch{return route.fulfill({status:404})}
});
const page=await ctx.newPage();await page.goto(origin);await page.getByRole('button',{name:'Load sample properties'}).click();await page.getByRole('button',{name:'Compare Now'}).click();await page.getByRole('heading',{name:'Property Passport & map comparison'}).waitFor();
check(!mapRequests&&!frameRequests,'no provider calls before map request '+width);
await page.getByRole('button',{name:'Get my current location'}).click();
await page.getByText('Current device location only — not confirmed property identity.').waitFor();
check(await page.getByLabel('Latitude property 1').inputValue()===''&&mapRequests===0,'one-time GPS not applied or sent automatically '+width);
await page.getByRole('button',{name:'Copy to Property 1 as unconfirmed pin'}).click();
check(await page.getByLabel('Latitude property 1').inputValue()==='28.5355'&&await page.getByText('Unconfirmed pin',{exact:true}).isVisible(),'GPS copy explicit and unconfirmed '+width);
await page.getByRole('button',{name:'Clear current location'}).click();
check(await page.getByText('Location cleared.').isVisible(),'GPS reading can be cleared '+width);
await page.getByRole('button',{name:'Load illustrative Noida pins'}).click();
await page.getByText('Map tiles loaded. Check streets and labels before confirming the pin.').waitFor({timeout:20000});
check(mapRequests>0,'map initialized using mocked provider '+width);
check(await page.getByLabel('Property PIN 1').count()===1&&await page.getByLabel('Property PIN 2').count()===1,'two visible map pin elements '+width);
check(await page.getByText('Unconfirmed pin',{exact:true}).count()===2,'sample coordinates not auto confirmed '+width);
await page.getByRole('checkbox',{name:'I confirm the entrance pin'}).first().check();
await page.getByRole('checkbox',{name:'I confirm the entrance pin'}).nth(1).check();
await page.getByLabel('Common destination').fill('Noida Sector 62 Metro');
const links=page.getByRole('link',{name:'Directions to common destination'});check(await links.count()===2,'two direction links '+width);
const a=new URL(await links.first().getAttribute('href')),b=new URL(await links.nth(1).getAttribute('href'));
check(a.searchParams.get('destination')===b.searchParams.get('destination')&&a.searchParams.get('origin')!==b.searchParams.get('origin'),'same destination different origin '+width);
check(await page.getByText('Live authority connector not enabled.',{exact:true}).count()===2,'live source not misrepresented '+width);
await page.getByRole('button',{name:'Try fictional reference lookup'}).first().click();
await page.getByLabel('RERA registration / reference').first().fill('QA-DEMO-001');
check(await page.getByText('Exact reference found in fictional test file').isVisible(),'exact fictional match '+width);
await page.getByLabel('RERA registration / reference').first().fill('UPRERAPRJ000000000');
check(await page.getByText('No exact reference in loaded file.',{exact:false}).isVisible(),'unknown reference not mislabelled '+width);
await page.getByLabel('Search project name').first().fill('Demo Apartment');
await page.getByRole('button',{name:'Find project references'}).first().click();
await page.getByRole('button',{name:'Use reference QA-DEMO-001'}).click();
check(await page.getByLabel('RERA registration / reference').first().inputValue()==='QA-DEMO-001','explicit selection copies ID '+width);
await page.getByRole('button',{name:'Clear loaded references'}).click();
await page.getByLabel('RERA registration / reference').first().fill('QA-only example RERA');
await page.getByLabel('Exact project phase').first().fill('QA-only phase');
await page.getByLabel('Municipal building / approval ID').first().fill('QA-only approval');
await page.getByLabel('Record checked date').first().fill('2026-12-31');
await page.getByLabel('Latitude property 1').fill('91');check(await page.getByRole('checkbox',{name:'I confirm the entrance pin'}).first().isDisabled(),'invalid pin blocks confirmation '+width);
check(await page.getByText('Pin changed: prior identity references need recheck. Notes retained.').isVisible(),'changed pin marks notes stale '+width);
await page.getByLabel('Latitude property 1').fill('28.5355');await page.getByRole('checkbox',{name:'I confirm the entrance pin'}).first().check();
check(await page.getByText('Pin changed: prior identity references need recheck. Notes retained.').isVisible(),'reconfirmation alone does not clear stale evidence '+width);
check(await page.getByLabel('RERA registration / reference').first().inputValue()==='QA-only example RERA','original reference preserved '+width);
await page.getByRole('button',{name:'Mark references rechecked for this pin'}).click();
check(await page.getByText('Pin changed: prior identity references need recheck. Notes retained.').count()===0,'explicit recheck action clears stale marker '+width);
await page.getByLabel('RERA registration / reference').first().fill('');
check(await page.getByRole('link',{name:'OpenStreetMap pin'}).count()===2&&frameRequests===0,'keyless external pin links; no legacy WebGL iframe '+width);
check(await page.getByText('Evidence incomplete — no adverse conclusion.').count()===2,'missing evidence not a negative claim '+width);
const rental=page.getByRole('region',{name:'Rental evidence property 1'});
await rental.getByRole('button',{name:'Try fictional rents'}).click();
check(await rental.getByText('Median ₹24,000/month',{exact:false}).isVisible(),'fictional median visible '+width);
check(await rental.getByText('FICTIONAL demo comparables',{exact:false}).isVisible(),'fictional evidence unmistakable '+width);
check(await page.getByRole('region',{name:'Rental evidence property 2'}).getByText('Median ₹24,000/month',{exact:false}).count()===0,'rental evidence isolated to property '+width);
await rental.getByRole('button',{name:'Clear rent evidence'}).click();
for(let k=1;k<=3;k++){await rental.getByRole('button',{name:'Add rental observation'}).click();await rental.getByLabel('Comparable rent '+k).fill(String(20000+k*2000));await rental.getByLabel('Rent observed date '+k).fill(indiaToday());await rental.getByLabel('Rent source reference '+k).fill('QA distinct '+k);await rental.getByRole('checkbox',{name:'Same locality, comparable unit, distinct dwelling confirmed by me'}).nth(k-1).check();}
check(await rental.getByText('Median ₹24,000/month',{exact:false}).isVisible(),'buyer-entered comparison median '+width);
await rental.getByLabel('Rent source reference 3').fill('QA distinct 1');
check(await rental.getByText('Insufficient evidence',{exact:false}).count()===2,'duplicate source blocks median '+width);
await rental.getByLabel('Rent source reference 3').fill('QA distinct 3');
await page.getByLabel('Latitude property 1').fill('28.54');
check(await page.getByRole('region',{name:'Rental evidence property 1'}).getByLabel('Comparable rent 1').count()===0,'property pin change resets ephemeral rental evidence '+width);

check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow '+width);
check(unexpected===0,'no unexpected external requests '+width);
await ctx.close();
}}finally{await browser.close()}
console.log(n+' browser checks passed (mock raster tiles / no external route fetch)');
