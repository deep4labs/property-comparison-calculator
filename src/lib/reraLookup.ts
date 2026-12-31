export type ReraRecord={id:string;name:string;district:string;type:string};
export type ReraSnapshot={retrievedDate:string;sources:{district:string;url:string;count:number}[];records:ReraRecord[];synthetic:boolean};
const norm=(value:string)=>value.trim().toUpperCase().replace(/\s+/g,'');
export const DEMO_SNAPSHOT:ReraSnapshot={retrievedDate:'2026-12-31',synthetic:true,sources:[],records:[
 {id:'QA-DEMO-001',name:'Demo Apartment A (fictional)',district:'Example district',type:'Residential'},
 {id:'QA-DEMO-002',name:'Demo Apartment B (fictional)',district:'Example district',type:'Residential'}
]};
export function findReraReference(snapshot:ReraSnapshot|null,value:string):ReraRecord|undefined{
 const id=norm(value); if(!id||id.length>120)return undefined;
 return snapshot?.records.find(record=>norm(record.id)===id);
}
export function findReraCandidates(snapshot:ReraSnapshot|null,value:string):ReraRecord[]{
 const query=value.trim().toLowerCase();if(query.length<4||query.length>120)return [];
 return (snapshot?.records||[]).filter(r=>r.name.toLowerCase().includes(query)).slice(0,8);
}
export function validateReraSnapshot(value:unknown):ReraSnapshot {
 if(!value||typeof value!=='object')throw new Error('Invalid reference file');
 const v=value as Record<string,unknown>;
 if(typeof v.retrievedDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.retrievedDate)||isNaN(Date.parse(v.retrievedDate))||v.retrievedDate>new Date().toISOString().slice(0,10))throw new Error('A valid source retrieval date is required');
 if(!Array.isArray(v.records)||v.records.length<1||v.records.length>25000||!Array.isArray(v.sources)||v.sources.length<1||v.sources.length>100)throw new Error('Invalid source list or reference count');
 const text=(x:unknown,max=200):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[<>\u0000-\u001f]/.test(x);
 const officialHosts=['up-rera.in','haryanarera.gov.in','rera.delhi.gov.in','maharera.maharashtra.gov.in','rera.karnataka.gov.in','rera.telangana.gov.in','rera.tn.gov.in','rera.wb.gov.in','gujrera.gujarat.gov.in'];
 const sources=v.sources.map(raw=>{
  if(!raw||typeof raw!=='object'||!text(raw.district)||!text(raw.url,1000)||!Number.isInteger(raw.count)||raw.count<1)throw new Error('Invalid source');
  const url=new URL(raw.url);if(url.protocol!=='https:'||url.username||url.password||!officialHosts.includes(url.hostname.replace(/^www\./,'')))throw new Error('Source must be HTTPS on an allowed official authority host');
  return {district:raw.district,url:url.toString(),count:raw.count as number};
 });
 const seen=new Set<string>();
 const records=v.records.map(raw=>{
   if(!raw||typeof raw!=='object'||!text(raw.id,120)||!text(raw.name)||!text(raw.district)||!text(raw.type)||seen.has(norm(raw.id))||!sources.some(s=>s.district===raw.district))throw new Error('Invalid or duplicate reference');
   seen.add(norm(raw.id));return {id:raw.id,name:raw.name,district:raw.district,type:raw.type};
 });
 for(const source of sources)if(records.filter(r=>r.district===source.district).length!==source.count)throw new Error('Source count mismatch');
 if(new Set(sources.map(s=>s.district)).size!==sources.length)throw new Error('Duplicate source district');
 return {retrievedDate:v.retrievedDate,sources,records,synthetic:false};
}
