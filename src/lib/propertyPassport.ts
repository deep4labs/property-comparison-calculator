export type Pin = { lat: number; lng: number };
export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const INDIA_RERA_DIRECTORY = 'https://www.mohua.gov.in/documents/acts-and-policies/rera-YDM4EzMtQWa';
export const CITY_SOURCES = [
  {name:'Noida / Greater Noida / Ghaziabad', rera:'https://up-rera.in/', authority:'https://www.noidaauthorityonline.in/', office:'Noida Authority (confirm local jurisdiction)'},
  {name:'Delhi', rera:'https://rera.delhi.gov.in/', authority:'https://dda.gov.in/', office:'DDA (confirm MCD/NDMC jurisdiction)'},
  {name:'Gurugram / Faridabad', rera:'https://haryanarera.gov.in/', authority:'https://www.gmda.gov.in/', office:'GMDA (confirm local jurisdiction)'},
  {name:'Mumbai', rera:'https://maharera.maharashtra.gov.in/', authority:'https://portal.mcgm.gov.in/irj/portal/anonymous/MyBMC-Building-ID?guest_user=english', office:'MyBMC Building ID (Mumbai municipal limits)'},
  {name:'Pune', rera:'https://maharera.maharashtra.gov.in/', authority:'https://www.pmc.gov.in/', office:'Pune Municipal Corporation (confirm jurisdiction)'},
  {name:'Bengaluru', rera:'https://rera.karnataka.gov.in/', authority:'https://site.bbmp.gov.in/buildingplan.html', office:'BBMP building planning guidance'},
  {name:'Hyderabad', rera:'https://rera.telangana.gov.in/SearchRegistryInfo', authority:'https://www.hmda.gov.in/DPMS/', office:'HMDA / TG-bPASS building permission guidance'},
  {name:'Chennai', rera:'https://rera.tn.gov.in/', authority:'https://www.chennaicorporation.gov.in/departments/town-planning/townPlaning.htm', office:'Greater Chennai Corporation town planning guidance'},
  {name:'Kolkata', rera:'https://rera.wb.gov.in/', authority:'https://www.kmcgov.in/', office:'Kolkata Municipal Corporation (confirm jurisdiction)'},
  {name:'Ahmedabad', rera:'https://gujrera.gujarat.gov.in/', authority:'https://ahmedabadcity.gov.in/', office:'Ahmedabad Municipal Corporation (confirm jurisdiction)'},
  {name:'Other city / state', rera:INDIA_RERA_DIRECTORY, authority:'', office:'Find the jurisdiction-specific authority independently'},
] as const;
export function parsePin(lat:string,lng:string):Pin|null{
  if(!lat.trim()||!lng.trim())return null;
  const a=Number(lat),b=Number(lng);
  return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=85&&Math.abs(b)<=180?{lat:a,lng:b}:null;
}
export function mapPinUrl(pin:Pin){
  const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',pin.lat+','+pin.lng);return u.toString();
}
export function directionsUrl(pin:Pin,destination:string){
  if(!destination.trim()||destination.length>200)return null;
  const u=new URL('https://www.google.com/maps/dir/');u.searchParams.set('api','1');u.searchParams.set('origin',pin.lat+','+pin.lng);u.searchParams.set('destination',destination.trim());u.searchParams.set('travelmode','driving');return u.toString();
}
export function nearbyUrl(pin:Pin,category:'schools'|'hospitals'|'markets'|'metro stations'){
  const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',category+' near '+pin.lat+','+pin.lng);return u.toString();
}
export function osmPinUrl(pin:Pin){
  const u=new URL('https://www.openstreetmap.org/');u.searchParams.set('mlat',String(pin.lat));u.searchParams.set('mlon',String(pin.lng));u.hash='map=16/'+pin.lat+'/'+pin.lng;return u.toString();
}
export function osmEmbedUrl(pin:Pin){
  const u=new URL('https://www.openstreetmap.org/export/embed.html');
  u.searchParams.set('bbox',[Math.max(-180,pin.lng-.012),Math.max(-85,pin.lat-.008),Math.min(180,pin.lng+.012),Math.min(85,pin.lat+.008)].join(','));
  u.searchParams.set('layer','mapnik');u.searchParams.set('marker',pin.lat+','+pin.lng);return u.toString();
}
