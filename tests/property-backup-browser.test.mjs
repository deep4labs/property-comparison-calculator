import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { emptyProperty } from '../src/types.ts';
import { parseBackup } from '../src/lib/propertyBackup.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const executable = process.env.CHROMIUM_EXECUTABLE || [chromium.executablePath(),'/usr/lib/chromium/chromium','/usr/bin/google-chrome'].find(existsSync);
if (!executable || !existsSync(executable)) {
  console.error('Browser test unavailable: no installed Chromium executable. Set CHROMIUM_EXECUTABLE and rerun in an approved test environment.');
  process.exit(2);
}
const root = resolve('dist');
const pathname = '/property-comparison-calculator/';
const oldOrigin = 'https://calculator-old-fixture.invalid';
const newOrigin = 'https://calculator-new-fixture.invalid';
const key = 'agyan360_properties_v1';
const testProperty = {
  ...emptyProperty(), id:'synthetic-ui-001', name:'Synthetic Transfer Property',
  location:'Synthetic Locality', locality:'Synthetic Locality', projectName:'Synthetic Transfer Property',
  address:'Fictional address', notes:'Synthetic note only', price:6000000, area:1000,
  downPayment:1000000, monthlyRent:20000, createdAt:'2026-12-29T00:00:00.000Z',
};
const desktop = process.env.TEST_VIEWPORT === 'desktop';
const viewport = desktop ? {width:1440,height:900} : {width:390,height:844};
const checks = [];
let blocked = 0;
const verify=(label, condition)=>{assert.ok(condition,label);checks.push(label)};
const browser=await chromium.launch({executablePath:executable,headless:true,args:[
  '--no-sandbox','--disable-background-networking','--disable-features=PreconnectToSearch,NetworkPrediction',
  '--host-resolver-rules=MAP * ~NOTFOUND',
]});
try {
  const context=await browser.newContext({viewport,isMobile:!desktop,hasTouch:!desktop,acceptDownloads:true,serviceWorkers:'block'});
  // No network service is used. All app bytes are read from local dist and fulfilled by browser routing.
  await context.route('**/*', async route=>{
    const url=new URL(route.request().url());
    if (![oldOrigin,newOrigin].includes(url.origin)||!url.pathname.startsWith(pathname)){
      blocked++; return route.abort('blockedbyclient');
    }
    const name=url.pathname.slice(pathname.length)||'index.html';
    const path=resolve(root,name);
    if(!path.startsWith(root+sep))return route.abort('blockedbyclient');
    const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'}[extname(path)]||'application/octet-stream';
    try { await route.fulfill({status:200,contentType:mime,body:await readFile(path)}); }
    catch {await route.fulfill({status:404,body:'Synthetic fixture: not found'});}
  });
  await context.addInitScript(({oldOrigin,key,p})=>{
    if(location.origin===oldOrigin&&!sessionStorage.getItem('backup-fixture-seeded')){
      localStorage.setItem(key,JSON.stringify([p]));
      sessionStorage.setItem('backup-fixture-seeded','1');
    }
  },{oldOrigin,key,p:testProperty});
  const oldPage=await context.newPage();
  await oldPage.goto(oldOrigin+pathname,{waitUntil:'domcontentloaded'});
  await oldPage.getByRole('heading',{name:testProperty.name}).waitFor();
  verify('source synthetic property visible',await oldPage.getByRole('heading',{name:testProperty.name}).isVisible());
  const downloadPromise=oldPage.waitForEvent('download');
  await oldPage.getByRole('button',{name:'Download backup JSON'}).click();
  const download=await downloadPromise;
  verify('backup filename',download.suggestedFilename()==='agyan360-property-backup-v1.json');
  const chunks=[];
  for await(const b of await download.createReadStream())chunks.push(Buffer.from(b));
  const buffer=Buffer.concat(chunks);
  verify('downloaded one property intact',JSON.stringify(parseBackup(buffer.toString()).properties[0])===JSON.stringify(parseBackup(JSON.stringify({format:'agyan360-property-backup',version:1,properties:[testProperty]})).properties[0]));

  const page=await context.newPage();
  await page.goto(newOrigin+pathname,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Choose backup JSON'}).waitFor();
  const stored=()=>page.evaluate(k=>localStorage.getItem(k),key);
  await page.waitForFunction(k=>localStorage.getItem(k)==='[]',key);
  const before=await stored();
  const file=()=>page.getByLabel('Select property backup JSON file');
  const select=async(payload=buffer)=>file().setInputFiles({name:'synthetic-backup.json',mimeType:'application/json',buffer:payload});
  await select();
  await page.getByRole('button',{name:'Confirm import'}).waitFor();
  verify('file preview does not write',await stored()===before);
  await page.getByRole('button',{name:'Cancel import'}).click();
  verify('cancel leaves storage unchanged',await stored()===before);
  verify('cancelled status visible',await page.getByRole('status').innerText()==='Import cancelled. No changes made.');
  await select();
  await page.getByRole('button',{name:'Confirm import'}).click();
  await page.getByRole('heading',{name:testProperty.name}).waitFor();
  verify('confirm saves and displays one exact-ID property',JSON.parse(await stored()).length===1&&JSON.parse(await stored())[0].id===testProperty.id);
  verify('private note remains local and intact',JSON.parse(await stored())[0].notes===testProperty.notes);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:testProperty.name}).waitFor();
  const saved=await stored();
  verify('reload preserves property',JSON.parse(saved).length===1);
  await select();
  await page.getByRole('button',{name:'Confirm import'}).click();
  verify('replay reports no duplicates',/Nothing new/.test(await page.getByRole('status').innerText()));
  verify('replay leaves saved storage byte-for-byte unchanged',await stored()===saved);

  const invalid=JSON.parse(buffer.toString());invalid.properties[0].contactEmail='synthetic@example.invalid';
  await select(Buffer.from(JSON.stringify(invalid)));
  await page.getByRole('alert').filter({hasText:'unexpected field'}).waitFor();
  verify('extra private field rejected, no change',await stored()===saved);
  await select(Buffer.from('invalid json'));
  await page.getByRole('alert').filter({hasText:'Not a valid JSON'}).waitFor();
  verify('malformed JSON rejected, no change',await stored()===saved);
  const conflict=JSON.parse(buffer.toString());conflict.properties[0].price+=1;
  await select(Buffer.from(JSON.stringify(conflict)));
  await page.getByRole('alert').filter({hasText:'conflicts'}).waitFor();
  verify('conflicting identifier rejected, no overwrite',await stored()===saved);
  const newProperty={...testProperty,id:'synthetic-two',name:'Synthetic Storage Failure'};
  const secondFile=Buffer.from(JSON.stringify({...JSON.parse(buffer.toString()),properties:[newProperty]}));
  await select(secondFile);
  await page.getByRole('button',{name:'Confirm import'}).waitFor();
  const externalChange=[...JSON.parse(saved),{...testProperty,id:'other-tab',name:'Other Tab Fixture'}];
  await page.evaluate(({key,externalChange})=>localStorage.setItem(key,JSON.stringify(externalChange)),{key,externalChange});
  await page.getByRole('button',{name:'Confirm import'}).click();
  await page.getByRole('alert').filter({hasText:'Browser storage changed or could not save'}).waitFor();
  verify('stale snapshot detects other-tab changes, no overwrite',await stored()===JSON.stringify(externalChange));
  await page.evaluate(({key,saved})=>localStorage.setItem(key,saved),{key,saved});
  await select(secondFile);
  await page.getByRole('button',{name:'Confirm import'}).waitFor();
  await page.evaluate(k=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key===k)throw new DOMException('Synthetic storage failure','QuotaExceededError');
      return original.call(this,key,value);
    };
  },key);
  await page.getByRole('button',{name:'Confirm import'}).click();
  await page.getByRole('alert').filter({hasText:'Browser storage changed or could not save'}).waitFor();
  verify('failed persistence leaves old data and UI intact',await stored()===saved&&await page.getByRole('heading',{name:'Synthetic Storage Failure'}).count()===0);
  verify(`${desktop?'desktop':'mobile'} ${viewport.width} px layout has no horizontal overflow`,await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  verify('download and choose actions remain accessible',await page.getByRole('button',{name:'Download backup JSON'}).isVisible()&&await page.getByRole('button',{name:'Choose backup JSON'}).isVisible());
  console.log(JSON.stringify({scenarioChecks:checks.length,passed:checks.length,checks,externalRequestsBlockedBeforeNetwork:blocked,externalNetworkCalls:0,origins:[oldOrigin,newOrigin],viewport:`${viewport.width}x${viewport.height}`},null,2));
  await context.close();
} finally {await browser.close();}
