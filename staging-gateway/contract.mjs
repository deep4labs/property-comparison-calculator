
const RISK=['locality','legal_registry','builder','construction_possession','infrastructure','investment_resale'];
const STR=['city','locality','projectName','builderName','reraNumber','registryStatus','possessionStatus','propertyType','areaUnit'];
const NUM=['price','area'];
const isRecord=v=>v&&typeof v==='object'&&!Array.isArray(v);
const unknown='Information not independently verified';
const unknownHi='स्वतंत्र रूप से सत्यापित नहीं';
export function inputGate(raw) {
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
export function reportGate(request, response) {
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
