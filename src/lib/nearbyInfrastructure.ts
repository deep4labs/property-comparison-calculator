import type {Pin} from './propertyPassport';
export const OVERPASS_ENDPOINT='https://overpass.private.coffee/api/interpreter';
export const NEARBY_RADIUS_METRES=1500;
export const NEARBY_CATEGORIES=['Schools','Hospitals','Markets & supermarkets','Metro stations'] as const;
export type Category=typeof NEARBY_CATEGORIES[number];
export type NearbyPin={index:number;pin:Pin};
export type Place={key:string;name:string;category:Category;pin:Pin;type:'node'|'way'|'relation';id:number};
export function distanceMetres(a:Pin,b:Pin){
 const rad=Math.PI/180, lat=(b.lat-a.lat)*rad,lng=(b.lng-a.lng)*rad;
 const v=Math.sin(lat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(lng/2)**2;
 return 2*6371000*Math.asin(Math.sqrt(Math.max(0,Math.min(1,v))));
}
function valid(p:Pin){return Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&p.lat>=6&&p.lat<=38&&p.lng>=68&&p.lng<=98}
export function buildQuery(pins:NearbyPin[]){
 if(pins.length<2||pins.length>3||pins.some(p=>!valid(p.pin)))throw new Error('Confirm two or three Indian sample pins.');
 const selectors=pins.map(({pin:p})=>{
 const around='(around:'+NEARBY_RADIUS_METRES+','+p.lat.toFixed(5)+','+p.lng.toFixed(5)+')';
 return ['["amenity"~"^(school|hospital|marketplace)$"]','["shop"="supermarket"]','["railway"="station"]["station"="subway"]','["public_transport"="station"]["subway"="yes"]'].map(s=>'nwr'+around+s+';').join('');
 }).join('');
 return '[out:json][timeout:15][maxsize:8388608];('+selectors+');out center;';
}
function category(tags:Record<string,unknown>):Category|null{
 if(tags.amenity==='school')return 'Schools';
 if(tags.amenity==='hospital')return 'Hospitals';
 if(tags.amenity==='marketplace'||tags.shop==='supermarket')return 'Markets & supermarkets';
 if((tags.railway==='station'&&tags.station==='subway')||(tags.public_transport==='station'&&tags.subway==='yes'))return 'Metro stations';
 return null;
}
export function parseOverpass(input:unknown):{places:Place[];sourceDate:string|null}{
 if(!input||typeof input!=='object')throw new Error('Provider response invalid');
 const raw=input as {remark?:unknown;elements?:unknown[];osm3s?:{timestamp_osm_base?:unknown}};
 if(raw.remark||!Array.isArray(raw.elements)||raw.elements.length>5000)throw new Error('Provider response incomplete or too large');
 const seen=new Set<string>(),places:Place[]=[];
 for(const item of raw.elements){
 if(!item||typeof item!=='object')continue;
 const el=item as {id?:unknown;type?:unknown;lat?:unknown;lon?:unknown;center?:{lat?:unknown;lon?:unknown};tags?:Record<string,unknown>};
 if(typeof el.id!=='number'||!Number.isSafeInteger(el.id)||el.id<1||(el.type!=='node'&&el.type!=='way'&&el.type!=='relation')||!el.tags||typeof el.tags!=='object')continue;
 const lat=el.type==='node'?el.lat:el.center?.lat,lng=el.type==='node'?el.lon:el.center?.lon,c=category(el.tags);
 if(typeof lat!=='number'||typeof lng!=='number'||!valid({lat,lng})||!c)continue;
 const key=el.type+'/'+el.id;if(seen.has(key))continue;seen.add(key);
 const name=typeof el.tags.name==='string'?el.tags.name.trim().slice(0,120):'';
 places.push({key,name:name||'Unnamed mapped feature',category:c,pin:{lat,lng},type:el.type,id:el.id});
 }
 const t=raw.osm3s?.timestamp_osm_base;
 return {places,sourceDate:typeof t==='string'&&Number.isFinite(Date.parse(t))?new Date(t).toISOString():null};
}
export function nearestPlaces(origin:Pin,places:Place[],category:Category){
 const ranked=places.filter(p=>p.category===category).map(place=>({place,distance:distanceMetres(origin,place.pin)})).filter(p=>p.distance<=NEARBY_RADIUS_METRES).sort((a,b)=>a.distance-b.distance);
 const result:typeof ranked=[];
 for(const candidate of ranked){
 if(candidate.place.name!=='Unnamed mapped feature'&&result.some(r=>r.place.name.toLowerCase()===candidate.place.name.toLowerCase()&&distanceMetres(r.place.pin,candidate.place.pin)<80))continue;
 result.push(candidate);if(result.length===3)break;
 }
 return result;
}
