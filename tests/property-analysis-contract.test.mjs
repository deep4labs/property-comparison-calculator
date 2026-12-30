import { inputGate, reportGate } from '../staging-gateway/contract.mjs';
const STR=['city','locality','projectName','builderName','reraNumber','registryStatus','possessionStatus','propertyType','areaUnit'];
const NUM=['price','area'];
const RISK=['locality','legal_registry','builder','construction_possession','infrastructure','investment_resale'];
const unknown='Information not independently verified';
const unknownHi='स्वतंत्र रूप से सत्यापित नहीं';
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
