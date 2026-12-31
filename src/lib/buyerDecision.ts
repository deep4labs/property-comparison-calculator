import type { Property } from '../types.ts';
import { computeMetrics } from './calculations.ts';

export const MEASUREMENTS = [
  {key:'roadWidthM', label:'Approach road width (metres)', group:'location', unit:'m', max:200, better:'high'},
  {key:'employmentMin', label:'Travel to employment hub (minutes)', group:'location', unit:'min', max:600, better:'low'},
  {key:'transportMin', label:'Walk to metro / bus (minutes)', group:'location', unit:'min', max:600, better:'low'},
  {key:'marketMin', label:'Daily market travel (minutes)', group:'public', unit:'min', max:600, better:'low'},
  {key:'schoolMin', label:'School travel (minutes)', group:'public', unit:'min', max:600, better:'low'},
  {key:'hospitalMin', label:'Hospital travel (minutes)', group:'public', unit:'min', max:600, better:'low'},
  {key:'parkMin', label:'Park / open space travel (minutes)', group:'public', unit:'min', max:600, better:'low'},
  {key:'vacancyMonths', label:'Expected vacancy per year (months)', group:'rental', unit:'months', max:12, better:'low'},
  {key:'monthlyOperatingCost', label:'Monthly maintenance / recurring costs (₹)', group:'rental', unit:'₹', max:100000000, better:'low'},
  {key:'annualOwnerCosts', label:'Annual owner taxes, repairs and other costs (₹)', group:'rental', unit:'₹', max:100000000, better:'low'},
] as const;
export const CONDITIONS = [
  {key:'water', label:'Reliable water supply', group:'infrastructure'},
  {key:'drainage', label:'Drainage / no observed waterlogging', group:'infrastructure'},
  {key:'electricity', label:'Reliable electricity / backup', group:'infrastructure'},
  {key:'sewer', label:'Sewerage / sanitation', group:'infrastructure'},
  {key:'traffic', label:'Acceptable traffic and noise', group:'infrastructure'},
  {key:'condition', label:'Building condition suitable', group:'society'},
  {key:'parking', label:'Parking documented', group:'society'},
  {key:'lift', label:'Lift / accessibility suitable', group:'society'},
  {key:'security', label:'Security and access arrangements', group:'society'},
  {key:'facilities', label:'Society amenities suitable', group:'society'},
  {key:'rentDemand', label:'Comparable rental demand observed', group:'rental'},
  {key:'resale', label:'Comparable resale demand observed', group:'rental'},
] as const;
export const LEGAL_CHECKS = [
  {key:'rera', label:'RERA registration / phase', papers:'Registration certificate, declared phase, promoter and completion timeline. Match registration number and project details with your state RERA.', links:[['UP RERA','https://www.up-rera.in/'],['Haryana RERA (Gurugram)','https://haryanarera.gov.in/login/loginview/2'],['Haryana RERA (Panchkula)','https://www.haryanarera.gov.in/login/loginview/1']]},
  {key:'title', label:'Title, ownership & encumbrance', papers:'Title chain, latest deed, land record, encumbrance certificate, mutation and authority dues. Obtain through seller, state registration/land records and qualified property counsel.', links:[['UP Bhulekh','https://upbhulekh.gov.in/bhulekh/']]},
  {key:'approvals', label:'Building and possession approvals', papers:'Sanctioned plan, applicable approvals, completion/occupancy certificate, possession and land-use permission. Match issuing development authority records and the exact unit/phase.', links:[]},
  {key:'litigation', label:'Court / RERA proceedings', papers:'Ask for written disclosure and lawyer review. Search relevant jurisdiction and exact legal promoter/project identifiers. Retrieve case number, latest order, current status, and applicable phase. A pending case is not an adverse finding; a missing result is not a clearance.', links:[['District eCourts','https://services.ecourts.gov.in/ecourtindia_v6/casestatus/'],['High Courts','https://hcservices.ecourts.gov.in/hcservices/main.php'],['Supreme Court','https://www.sci.gov.in/']]},
  {key:'insolvency', label:'Promoter insolvency / NCLT', papers:'Verify exact company legal identity and any relevant orders or proceedings with counsel. Read the latest operative order, not a name match or media allegation.', links:[['NCLT case status','https://efiling.nclt.gov.in/nclt/public/case_status.php'],['NCLT orders','https://nclt.gov.in/order-cp-wise']]},
  {key:'contract', label:'Agreement, registry and society dues', papers:'Review sale agreement, deed/registry eligibility, maintenance and transfer charges, parking allotment, lender release/NOC where applicable and society/authority dues.', links:[]},
] as const;
export type MeasurementKey = typeof MEASUREMENTS[number]['key'];
export type ConditionKey = typeof CONDITIONS[number]['key'];
export type LegalKey = typeof LEGAL_CHECKS[number]['key'];
export type BuyerDecision = {
  measurements?: Partial<Record<MeasurementKey, number>>;
  conditions?: Partial<Record<ConditionKey, 'yes'|'no'|'unknown'>>;
  references?: Partial<Record<LegalKey, {reviewed:boolean; reference:string; checkedOn:string}>>;
  rentBasis?: string;
  measurementBasis?: string;
};
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
// Strict allowlist. Old records without the optional field remain backwards compatible.
export function validateDecision(value:unknown):BuyerDecision | undefined {
 if(value===undefined)return undefined;
 if(!obj(value)||Object.keys(value).some(k=>!['measurements','conditions','references','rentBasis','measurementBasis'].includes(k)))throw Error('Invalid buyer decision fields');
 const result:BuyerDecision={};
 if(value.measurements!==undefined){if(!obj(value.measurements))throw Error('Invalid measurements');const m:NonNullable<BuyerDecision['measurements']>={};for(const [k,v] of Object.entries(value.measurements)){const f=MEASUREMENTS.find(x=>x.key===k);if(!f||typeof v!=='number'||!Number.isFinite(v)||v<0||v>f.max)throw Error('Invalid measurement');m[f.key]=v;} result.measurements=m;}
 if(value.conditions!==undefined){if(!obj(value.conditions))throw Error('Invalid conditions');const c:NonNullable<BuyerDecision['conditions']>={};for(const [k,v] of Object.entries(value.conditions)){const f=CONDITIONS.find(x=>x.key===k);if(!f||(v!=='yes'&&v!=='no'&&v!=='unknown'))throw Error('Invalid condition');c[f.key]=v;}result.conditions=c;}
 if(value.references!==undefined){if(!obj(value.references))throw Error('Invalid review references');const refs:NonNullable<BuyerDecision['references']>={};for(const [k,v] of Object.entries(value.references)){const f=LEGAL_CHECKS.find(x=>x.key===k);if(!f||!obj(v)||Object.keys(v).some(x=>!['reviewed','reference','checkedOn'].includes(x))||typeof v.reviewed!=='boolean'||typeof v.reference!=='string'||v.reference.length>1000||typeof v.checkedOn!=='string'||(v.checkedOn!==''&&(!/^\d{4}-\d{2}-\d{2}$/.test(v.checkedOn)||!Number.isFinite(Date.parse(v.checkedOn))||new Date(v.checkedOn).toISOString().slice(0,10)!==v.checkedOn))||(v.reviewed&&(!v.reference.trim()||!v.checkedOn)))throw Error('Invalid review reference');refs[f.key]={reviewed:v.reviewed,reference:v.reference,checkedOn:v.checkedOn};}result.references=refs;}
 for(const k of ['rentBasis','measurementBasis'] as const){if(value[k]!==undefined){if(typeof value[k]!=='string'||value[k].length>1000)throw Error('Invalid evidence note');result[k]=value[k];}}
 return result;
}
export function decisionOf(p:Property):BuyerDecision{try{return validateDecision(p.buyerDecision)||{}}catch{return {}}}
export function investmentMetrics(p:Property){const m=computeMetrics(p);const d=decisionOf(p).measurements||{}; const gross=m.monthlyRent>0&&m.totalAcquisitionCost>0?m.monthlyRent*12/m.totalAcquisitionCost*100:null;const established=m.monthlyRent>0&&d.vacancyMonths!==undefined&&d.monthlyOperatingCost!==undefined&&d.annualOwnerCosts!==undefined&&m.totalAcquisitionCost>0;const annualNet=established?m.monthlyRent*(12-d.vacancyMonths!)-12*d.monthlyOperatingCost!-d.annualOwnerCosts!:null;return {gross,annualNet,netYield:annualNet===null?null:annualNet/m.totalAcquisitionCost*100,monthlyCashflow:annualNet===null?null:annualNet/12-m.monthlyEmi};}
export const PROFILES={investment:{rental:35,location:25,public:15,infrastructure:10,society:5,price:10},home:{rental:10,location:25,public:25,infrastructure:20,society:10,price:10}} as const;
export type Profile=keyof typeof PROFILES;
export type Group=keyof typeof PROFILES.investment;
export const GROUP_LABELS:Record<Group,string>={rental:'Rental demand & net yield',location:'Location & connectivity',public:'Public amenities',infrastructure:'Infrastructure & environment',society:'Property / society quality',price:'Acquisition cost & affordability'};
// Score only measurements known for every property; never treat unknown as zero/bad or reward missing inputs.
export function decisionComparison(properties:Property[],weights:Record<Group,number>){
 const rows:{group:Group; label:string; values:(number|null)[]; better:'high'|'low'}[]=[];
 for(const f of MEASUREMENTS.filter(x=>x.group!=='rental'))rows.push({group:f.group,label:f.label,values:properties.map(p=>decisionOf(p).measurements?.[f.key]??null),better:f.better});
 for(const f of CONDITIONS){rows.push({group:f.group,label:f.label,values:properties.map(p=>{const v=decisionOf(p).conditions?.[f.key];return v==='yes'?1:v==='no'?0:null}),better:'high'});}
 rows.push({group:'rental',label:'Net yield',values:properties.map(p=>investmentMetrics(p).netYield),better:'high'});
 rows.push({group:'price',label:'Total acquisition cost',values:properties.map(p=>computeMetrics(p).totalAcquisitionCost||null),better:'low'});
 rows.push({group:'price',label:'Monthly EMI',values:properties.map(p=>computeMetrics(p).monthlyEmi),better:'low'});
 const groups=Object.keys(GROUP_LABELS) as Group[];
 const weightSum=groups.reduce((a,k)=>a+Math.max(0,weights[k]),0);
 const common=rows.filter(r=>properties.length>1&&r.values.every(v=>v!==null&&Number.isFinite(v)));
 const comparedGroups=groups.filter(g=>weights[g]>0&&common.some(r=>r.group===g));
 const coveredWeight=comparedGroups.reduce((a,k)=>a+weights[k],0);
 const groupScores=properties.map((_,i)=>Object.fromEntries(groups.map(g=>{const rs=common.filter(r=>r.group===g);if(!rs.length)return [g,null];const scores=rs.map(r=>{const vs=r.values as number[];const min=Math.min(...vs),max=Math.max(...vs);return min===max?50:100*(r.better==='high'?(vs[i]-min)/(max-min):(max-vs[i])/(max-min))});return [g,scores.reduce((a,b)=>a+b,0)/scores.length];})) as Record<Group,number|null>);
 const scored=properties.map((p,i)=>({property:p,groupScores:groupScores[i],score:coveredWeight>0?comparedGroups.reduce((a,g)=>a+weights[g]*groupScores[i][g]!,0)/coveredWeight:null,reviewed:LEGAL_CHECKS.filter(x=>decisionOf(p).references?.[x.key]?.reviewed).length}));
 return {scored,rows,commonCount:common.length,totalCount:rows.length,coverage:weightSum?coveredWeight/weightSum*100:0};
}
