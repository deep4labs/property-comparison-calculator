import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {resolve,extname,sep} from 'node:path';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin='https://property-v3-qa.invalid',root=resolve('dist-intelligence');
let n=0;const check=(ok,label)=>{assert.ok(ok,label);console.log('PASS '+label);n++};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{for(const width of [390,1280]){
const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});let mapRequests=0,frameRequests=0,unexpected=0;
await ctx.route('**/*',async route=>{const u=new URL(route.request().url());
 if(u.hostname==='tile.openstreetmap.org'){mapRequests++;return route.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF9sAAAAASUVORK5CYII=','base64')})}
 if(u.hostname==='www.openstreetmap.org'){frameRequests++;return route.fulfill({status:200,contentType:'text/html',body:'<h1>Mock OSM embed / no live map tiles</h1>'})}
 if(u.origin!==origin){unexpected++;return route.abort()}
 const path=resolve(root,u.pathname.slice(1)||'index.html');if(!path.startsWith(root+sep))return route.abort();try{return route.fulfill({status:200,body:await readFile(path),contentType:{'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'}[extname(path)]||'application/octet-stream'})}catch{return route.fulfill({status:404})}
});
const page=await ctx.newPage();await page.goto(origin);await page.getByRole('button',{name:'Load sample properties'}).click();await page.getByRole('button',{name:'Compare Now'}).click();await page.getByRole('heading',{name:'Property Passport & map comparison'}).waitFor();
check(!mapRequests&&!frameRequests,'no provider calls before map request '+width);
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
check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow '+width);
check(unexpected===0,'no unexpected external requests '+width);
await ctx.close();
}}finally{await browser.close()}
console.log(n+' browser checks passed (mock raster tiles / no external route fetch)');
