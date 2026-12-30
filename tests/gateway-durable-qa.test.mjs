import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createGateway } from '../staging-gateway/gateway.mjs';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
const db=new PGlite();
const checks=[];
const verify=(description,condition)=>{assert.ok(condition,description);checks.push(description)};
const one='a'.repeat(64),two='b'.repeat(64),three='c'.repeat(64);
const base={mode:'single',language:'en',city:'Synthetic QA',locality:'Fixture',projectName:'Demo A',builderName:'',reraNumber:'',registryStatus:'Not verified',possessionStatus:'Unknown',propertyType:'Flat',price:5000000,area:1000,areaUnit:'sq.ft.'};
const report={schema_version:1,language:'en',generated_at:'2026-12-31T00:00:00Z',city:'Synthetic QA',locality:'Fixture',project_name:'Demo A',builder_name:'',data_basis:'insufficient_input',insufficient_data_reason:'Synthetic only',locality_profile:{summary:'Information not independently verified'},merits:[],demerits:[],registry_legal:{registry_verified:false,rera_registered:null,restrictions:[],registry_status:'Registry status requires official confirmation.'},builder_background:{},risk_scores:Object.fromEntries(['locality','legal_registry','builder','construction_possession','infrastructure','investment_resale'].map(k=>[k,{score:null,confidence:'Low',reason:'Synthetic fixture'}])),red_flags:[],documents_to_verify:[],questions_for_builder:[],sources:[],final_caution:'Synthetic test only'};
let providerCalls=0;let broken=false;let spoof=false;let failCommit=false;
const rpc=async(sql,params)=>{const r=await db.query(sql,params);return r.rows[0].v};
const reserve=(s,r,f)=>rpc('select public.property_gateway_reserve_qa_v1($1,$2,$3) as v',[s,r,f]);
const finish=(s,r,l,o)=>failCommit?false:rpc('select public.property_gateway_finish_qa_v1($1,$2,$3,$4::jsonb) as v',[s,r,l,o===null?null:JSON.stringify(o)]);
const handle=createGateway({enabled:true,authenticate:async(t)=>({validOne:one,validTwo:two,validThree:three}[t]||null),reserve,finish,
 fixtureProvider:async()=>{providerCalls++;await new Promise(r=>setTimeout(r,20));if(broken)throw Error('fixture network ambiguity');return {status:200,body:{analysis:spoof?{...report,registry_legal:{registry_verified:true,rera_registered:true,restrictions:[]}}:report}}}});
const req=(requestId,body=base,authorization='Bearer validOne')=>({requestId,body,authorization});
const id=()=>crypto.randomUUID();
try{
 await db.exec('create role anon; create role authenticated; create role service_role;');
 await db.exec(await readFile('staging-gateway/guard.sql','utf8'));
 verify('default application disabled',(await createGateway({})(req(id()))).status===503);
 verify('database guard also defaults closed',(await handle(req(id()))).status===503&&providerCalls===0);
 await db.exec('update property_gateway_qa.config set enabled=true,global_daily_cap=5,user_daily_cap=3');
 verify('missing authentication denied',(await handle(req(id(),base,''))).status===401);
 verify('anon or invalid token denied',(await handle(req(id(),base,'Bearer public-anon-key'))).status===401);
 verify('invalid request id denied',(await handle(req('bad'))).status===400);
 verify('private unexpected fields denied',(await handle(req(id(),{...base,email:'fixture@example.invalid'}))).status===400);
 verify('non-fixture data denied',(await handle(req(id(),{...base,city:'Real city'}))).status===400);
 verify('no provider calls for rejected input',providerCalls===0);
 const first=id(),responses=await Promise.all([handle(req(first)),handle(req(first))]);
 verify('simultaneous exact replay admits one provider call',providerCalls===1&&responses.some(r=>r.status===200)&&responses.every(r=>[200,409].includes(r.status)));
 assert.deepEqual(await handle(req(first)),responses.find(r=>r.status===200)); verify('completed replay returns equivalent prior JSON response',providerCalls===1);
 verify('same request id different input rejected',(await handle(req(first,{...base,price:6000000}))).status===409&&providerCalls===1);
 verify('another account cannot replay first account result',(await handle(req(first,base,'Bearer validTwo'))).status===200&&providerCalls===2);
 broken=true;const ambiguous=id();
 verify('ambiguous provider failure never returned as verified report',(await handle(req(ambiguous))).status===503&&providerCalls===3);
 broken=false;
 verify('ambiguous request cannot automatically retry',(await handle(req(ambiguous))).status===409&&providerCalls===3);
 spoof=true;const unsafe=id();
 verify('unverified legal claim rejected by actual shared gate',(await handle(req(unsafe))).status===502&&providerCalls===4);
 spoof=false;
 verify('per-account daily limit includes failed outcomes',(await handle(req(id()))).status===429&&providerCalls===4);
 failCommit=true;const unconfirmed=id();
 verify('failed durable finalization does not claim success',(await handle(req(unconfirmed,base,'Bearer validTwo'))).status===503&&providerCalls===5);
 failCommit=false;
 verify('failed finalization cannot re-admit duplicate',(await handle(req(unconfirmed,base,'Bearer validTwo'))).status===409&&providerCalls===5);
 verify('global cap applies across accounts',(await handle(req(id(),base,'Bearer validThree'))).status===429&&providerCalls===5);
 const rows=(await db.query('select subject_hash,request_id,fingerprint,state,output from property_gateway_qa.requests')).rows;
 verify('exactly five durable request rows and no raw input',rows.length===5&&rows.every(r=>r.subject_hash.length===64&&r.fingerprint.length===64)&&!JSON.stringify(rows).includes('validOne'));
 const good=rows.find(r=>r.subject_hash===one&&r.request_id===first);
 verify('fresh lease cannot rewrite completion',await finish(one,first,id(),null)===false&&good.state==='complete');
 await db.exec('set role anon');
 let denied=false;try{await reserve(one,id(),'d'.repeat(64))}catch{denied=true}
 verify('anon cannot call reservation RPC',denied);
 await db.exec('reset role; set role authenticated');
 denied=false;try{await db.query('select * from property_gateway_qa.requests')}catch{denied=true}
 verify('authenticated cannot read private ledger',denied);
 await db.exec('reset role; set role service_role');
 verify('service role can replay through RPC only',(await reserve(one,first,good.fingerprint)).state==='replay');
 denied=false;try{await db.query('select * from property_gateway_qa.requests')}catch{denied=true}
 verify('service role lacks direct private ledger read',denied);
 await db.exec('reset role; update property_gateway_qa.config set enabled=false');
 verify('kill switch closes even replay',(await handle(req(first))).status===503&&providerCalls===5);
 console.log(JSON.stringify({passed:checks.length,checks,fixtureProviderCalls:providerCalls,externalProviderCalls:0},null,2));
} finally{await db.close()}
