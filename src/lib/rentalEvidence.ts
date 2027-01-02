/** Ephemeral, buyer-entered evidence. No portal scraping, automatic valuation or registry query. */
export type RentKind = 'asking' | 'contract';
export type RentObservation = { id: string; kind: RentKind; rent: string; observedOn: string; reference: string; comparable: boolean };
export const MIN_COMPARABLES = 3;
export const MAX_AGE_DAYS = 90;
export const RENT_MARKET_SOURCES = [
  {name:'MoSPI consumer price / housing index',url:'https://esankhyiki.mospi.gov.in/catalogue-main/catalogue?product=CPI',note:'Official aggregate price changes, not flat-level rent or a lease comparable.'},
  {name:'Magicbricks published rental research',url:'https://property.magicbricks.com/microsite/research-insights/rental-index/index.html',note:'Published platform-based market trends. Check period, geography and methodology; not signed lease evidence.'}
] as const;
const DAY=86400000;
/** Indian calendar date for local records, independent of browser/CI timezone. */
export function indiaToday(now:Date=new Date()):string {
  const parts=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const value=(kind:string)=>parts.find(part=>part.type===kind)?.value??'';
  return value('year')+'-'+value('month')+'-'+value('day');
}
export function dateOnly(value:string):number|null {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const date=new Date(value+'T00:00:00.000Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date.getTime():null;
}
export function isReviewedDate(value:string,today=indiaToday()){
  const date=dateOnly(value),now=dateOnly(today);return date!==null&&now!==null&&date<=now;
}
export function summarizeRents(rows:RentObservation[],kind:RentKind,today=indiaToday()){
  const now=dateOnly(today); const seen=new Set<string>(); const amounts:number[]=[];
  let excluded=0;
  for(const row of rows.filter(r=>r.kind===kind)){
    const day=dateOnly(row.observedOn),rent=Number(row.rent);
    const ref=row.reference.trim().toLowerCase().replace(/\s+/g,' ');
    if(now===null||day===null||day>now||now-day>MAX_AGE_DAYS*DAY||!row.rent.trim()||!Number.isFinite(rent)||rent<=0||rent>100000000||ref.length<3||ref.length>240||(/[<>]/.test(ref)||Array.from(ref).some(char=>char.charCodeAt(0)<=31))||!row.comparable||seen.has(ref)){excluded++;continue;}
    seen.add(ref);amounts.push(rent);
  }
  amounts.sort((a,b)=>a-b);
  const count=amounts.length;
  const sufficient=count>=MIN_COMPARABLES;
  return {count,excluded,median:sufficient?(count%2?amounts[Math.floor(count/2)]:(amounts[count/2-1]+amounts[count/2])/2):null,min:sufficient?amounts[0]:null,max:sufficient?amounts[count-1]:null};
}
