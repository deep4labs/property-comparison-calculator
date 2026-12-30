
const RISK=['locality','legal_registry','builder','construction_possession','infrastructure','investment_resale'];
const STR=['city','locality','projectName','builderName','reraNumber','registryStatus','possessionStatus','propertyType','areaUnit'];
const NUM=['price','area'];
const isRecord=v=>v&&typeof v==='object'&&!Array.isArray(v);
const unknown='Information not independently verified';
const unknownHi='स्वतंत्र रूप से सत्यापित नहीं';
function inputGate(raw) {
 const b=raw?.body??raw;
 if(!isRecord(b)||!['single','compare'].includes(b.mode)||!['hi','en'].includes(b.language??'hi')) return {ok:false,status:400,body:{error:'Invalid mode or language'}};
 const allowed=new Set(['mode','language',...STR,...NUM,...(b.mode==='compare'?[...STR,...NUM].map(k=>k+'B'):[])]);
 if(Object.keys(b).some(k=>!allowed.has(k))) return {ok:false,status:400,body:{error:'Unexpected field; do not send contact data, notes, or full saved property records'}};
 const payload={mode:b.mode,language:b.language??'hi'};
 for(const s of (b.mode==='compare'?['','B']:[''])) {
  for(const k of STR) {
   const v=b[k+s]??'';
   if(typeof v!=='string'||v.length>250||/[\u0000-\u001f]/.test(v)) return {ok:false,status:400,body:{error:'Invalid field '+k+s}};
   payload[k+s]=v.trim();
  }
  for(const k of NUM) {
   const v=b[k+s]??0;
   if(typeof v!=='number'||!Number.isFinite(v)||v<0) return {ok:false,status:400,body:{error:'Invalid number '+k+s}};
   payload[k+s]=v;
  }
  if(payload['areaUnit'+s]&&!['sq.ft.','sq.yd.','sq.m.'].includes(payload['areaUnit'+s])) return {ok:false,status:400,body:{error:'Unsupported area unit'}};
  if(!payload['city'+s]&&!payload['locality'+s]&&!payload['projectName'+s]) return {ok:false,status:400,body:{error:'Property identity missing'}};
 }
 return {ok:true,status:200,payload};
}
function reportGate(request, response) {
 if(!request.ok) return {status:request.status, body:request.body};
 if(!isRecord(response)) return {status:502,body:{error:'Invalid analysis response',code:'INVALID_REPORT'}};
 const status=response.statusCode??response.status??200, body=response.body??response;
 if(!isRecord(body)) return {status:502,body:{error:'Invalid analysis response',code:'INVALID_REPORT'}};
 if(status===429) return {status:429,body:{error:'Too many requests. Try again later.'}};
 if(body.code==='AI_UNAVAILABLE') return {status:503,body:{code:'AI_UNAVAILABLE',error:'Analysis service unavailable; no verified report generated.'}};
 if(status!==200) return {status:502,body:{error:'Analysis service failed',code:'UPSTREAM_FAILURE'}};
 if(request.payload.mode==='single') {
  const d=body.analysis;
  if(!isRecord(d)||d.schema_version!==1||d.language!==request.payload.language||!isRecord(d.locality_profile)||!isRecord(d.registry_legal)||!isRecord(d.builder_background)||!isRecord(d.risk_scores)||!RISK.every(k=>isRecord(d.risk_scores[k]))||!Array.isArray(d.registry_legal.restrictions)||!['merits','demerits','sources','red_flags','documents_to_verify','questions_for_builder'].every(k=>Array.isArray(d[k]))) return {status:502,body:{error:'Incomplete single report',code:'INVALID_REPORT'}};
  // This provider has no live search. Reject all apparent verification, including cache.
  if(d.data_basis==='live_ai_research'||d.registry_legal.registry_verified!==false||d.registry_legal.rera_registered!==null||d.sources.length!==0||RISK.some(k=>d.risk_scores[k].score!==null)) return {status:502,body:{error:'Evidence gate rejected unverified claims; human review required',code:'EVIDENCE_REQUIRED'}};
  return {status:200,body:{analysis:d}};
 }
 const d=body.comparison;
 if(!isRecord(d)||d.schema_version!==1||d.language!==request.payload.language||!isRecord(d.verdict)||!Array.isArray(d.factors)||!['red_flags_a','red_flags_b'].every(k=>Array.isArray(d[k]))||!['missing_information','verify_before_paying'].every(k=>Array.isArray(d.verdict[k]))) return {status:502,body:{error:'Incomplete comparison report',code:'INVALID_REPORT'}};
 // This is conservative staging. No claim of verified superiority without independent sources.
 if(d.factors.some(f=>!isRecord(f)||f.better!=='unknown')||d.verdict.better_verified_fundamentals!==(request.payload.language==='hi'?unknownHi:unknown)) return {status:502,body:{error:'Evidence gate rejected unsupported comparison',code:'EVIDENCE_REQUIRED'}};
 return {status:200,body:{comparison:d}};
}
const base={mode:'single',language:'en',city:'Synthetic Test City',locality:'Fixture',projectName:'Demo A',builderName:'',reraNumber:'',registryStatus:'Not verified',possessionStatus:'Unknown',propertyType:'Flat',price:5000000,area:1000,areaUnit:'sq.ft.'};
const second=Object.fromEntries([...STR,...NUM].map(k=>[k+'B',k==='projectName'?'Demo B':base[k]]));
const singleFixture=(language='en')=>({schema_version:1,language,generated_at:'2026-12-29T00:00:00Z',city:'Synthetic Test City',locality:'Fixture',project_name:'Demo A',builder_name:'',data_basis:'insufficient_input',insufficient_data_reason:'Synthetic test only',locality_profile:{summary:unknown},merits:[],demerits:[],registry_legal:{registry_verified:false,rera_registered:null,restrictions:[],registry_status:'Registry status requires official confirmation.'},builder_background:{},risk_scores:Object.fromEntries(RISK.map(k=>[k,{score:null,confidence:'Low',reason:unknown}])),red_flags:[],documents_to_verify:[],questions_for_builder:[],sources:[],final_caution:'Synthetic test only; no property advice.'});
const compareFixture=(language='en')=>({schema_version:1,language,generated_at:'2026-12-29T00:00:00Z',a_name:'Demo A',b_name:'Demo B',factors:[{factor:'Registry',a:unknown,b:unknown,better:'unknown'}],verdict:{better_verified_fundamentals:language==='hi'?unknownHi:unknown,greater_legal_registry_risk:unknown,better_infrastructure:unknown,more_documented_concerns:unknown,missing_information:[],verify_before_paying:[]},overall_risk_comment:unknown,red_flags_a:[],red_flags_b:[],final_caution:'Synthetic test only; no property advice.'});
function runTests() {
 const cases=[
 ['single success',base,{body:{analysis:singleFixture()},statusCode:200},200],
 ['compare success',{...base,mode:'compare',...second},{body:{comparison:compareFixture()},statusCode:200},200],
 ['Hindi preserves language',{...base,language:'hi'},{body:{analysis:singleFixture('hi')},statusCode:200},200],
 ['extra private data rejected',{...base,email:'demo@example.invalid'},null,400],
 ['invalid mode',{...base,mode:'sell'},null,400],
 ['negative price',{...base,price:-1},null,400],
 ['bad unit',{...base,areaUnit:'acre'},null,400],
 ['missing second property',{...base,mode:'compare'},null,400],
 ['upstream 503 preserved',base,{statusCode:503,body:{code:'AI_UNAVAILABLE'}},503],
 ['upstream rate limit',base,{statusCode:429,body:{}},429],
 ['bad output',base,{statusCode:200,body:{analysis:{}}},502],
 ['unverified legal claim blocked',base,{statusCode:200,body:{analysis:{...singleFixture(),registry_legal:{registry_verified:true,rera_registered:true,restrictions:[]}}}},502],
 ['fake sources blocked',base,{statusCode:200,body:{analysis:{...singleFixture(),sources:[{url:'https://example.invalid'}]}}},502],
 ['unverified score blocked',base,{statusCode:200,body:{analysis:{...singleFixture(),risk_scores:{...singleFixture().risk_scores,locality:{score:5}}}}},502],
 ['comparison unsupported ranking blocked',{...base,mode:'compare',...second},{statusCode:200,body:{comparison:{...compareFixture(),factors:[{better:'a'}]}}},502],
 ['wrong language response rejected',base,{statusCode:200,body:{analysis:singleFixture('hi')}},502],
 ['provider fault',base,{statusCode:500,body:{error:'private upstream detail'}},502],
 ];
 const results=cases.map(([name,request,response,expected])=>{const result=reportGate(inputGate(request),response);return {name,expected,actual:result.status,pass:result.status===expected}});
 return {total:results.length,passed:results.filter(t=>t.pass).length,external_calls:0,db_writes:0,results};
}

const result=runTests(); console.log(JSON.stringify(result,null,2)); if(result.passed!==result.total)process.exit(1);
