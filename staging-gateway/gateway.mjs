import { inputGate, reportGate } from './contract.mjs';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
const reply=(status,body)=>({status,body});
const fail=(status,error,code)=>reply(status,{error,code});

// Detached staging adapter. No outbound fetch, no default provider, no production path.
// Authenticate must verify a user token (not just an anon key) server-side and return
// a stable server-HMAC pseudonym. All injected dependencies belong to the QA environment.
export function createGateway({enabled=false,authenticate,reserve,finish,fixtureProvider}) {
  return async function handle({authorization,requestId,body}) {
    if(!enabled)return fail(503,'Analysis is disabled','CLOSED');
    if(typeof authorization!=='string'||!authorization.startsWith('Bearer '))return fail(401,'Sign-in required','AUTH_REQUIRED');
    let subject;
    try{subject=await authenticate(authorization.slice(7))}catch{return fail(401,'Sign-in required','AUTH_REQUIRED')}
    if(typeof subject!=='string'||!/^[a-f0-9]{64}$/.test(subject))return fail(401,'Sign-in required','AUTH_REQUIRED');
    if(typeof requestId!=='string'||!uuid.test(requestId))return fail(400,'Valid request ID required','REQUEST_ID');
    if(!body||typeof body!=='object'||Array.isArray(body)||'body' in body||JSON.stringify(body).length>16384)return fail(400,'Invalid request','INVALID_INPUT');
    const gate=inputGate(body);
    if(!gate.ok)return fail(gate.status,gate.body.error,'INVALID_INPUT');
    // Reject non-fixture input before reserving or reaching provider. Do not
    // treat this synthetic adapter as a real online analysis endpoint.
    if(gate.payload.city!=='Synthetic QA'||(gate.payload.mode==='compare'&&gate.payload.cityB!=='Synthetic QA'))return fail(400,'QA fixture only','FIXTURE_ONLY');
    const key=await hash(JSON.stringify(gate.payload));
    let reservation;
    try{reservation=await reserve(subject,requestId,key)}catch{return fail(503,'Admission guard unavailable','GUARD_UNAVAILABLE')}
    if(reservation?.state==='replay')return reservation.output;
    if(reservation?.state==='conflict')return fail(409,'Request ID already used for different input','ID_CONFLICT');
    if(['global_limit','user_limit'].includes(reservation?.state))return fail(429,'Daily QA quota reached','LIMIT');
    if(['reserved','uncertain'].includes(reservation?.state))return fail(409,'Existing request has no confirmed result; do not retry automatically','ALREADY_RESERVED');
    if(reservation?.state!=='reserved_new'||!reservation.lease)return fail(503,'Analysis is disabled','CLOSED');
    let outcome;
    try{
      const raw=await fixtureProvider(gate.payload);
      outcome=reportGate(gate,raw);
      // Only preserve a successful, validated result; failure/ambiguity stays
      // reserved, and no automatic provider retry can incur a duplicate call.
      if(outcome.status!==200){await finish(subject,requestId,reservation.lease,null);return outcome}
      if(!await finish(subject,requestId,reservation.lease,outcome))return fail(503,'Result not durably confirmed','UNCONFIRMED');
      return outcome;
    }catch{
      try{await finish(subject,requestId,reservation.lease,null)}catch{/* fail closed */}
      return fail(503,'Result not durably confirmed','UNCONFIRMED');
    }
  };
}
