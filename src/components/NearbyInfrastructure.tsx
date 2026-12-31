import snapshotData from '../data/noida-nearby-odbl-snapshot.json';
import {useRef,useState} from 'react';
import {buildQuery,parseOverpass,nearestPlaces,NEARBY_CATEGORIES,NEARBY_RADIUS_METRES,OVERPASS_ENDPOINT,type NearbyPin,type Place} from '@/lib/nearbyInfrastructure';
export default function NearbyInfrastructure({pins}:{pins:NearbyPin[]}){
 const [status,setStatus]=useState<'idle'|'loading'|'done'|'error'>('idle'),[data,setData]=useState<{places:Place[];sourceDate:string|null;retrieved:string;key:string}|null>(null);
 const inFlight=useRef(false),lastRequest=useRef(0);
 const key=pins.map(p=>p.index+':'+p.pin.lat+','+p.pin.lng).join('|');
 const [consent,setConsent]=useState(false),[cooldownNote,setCooldownNote]=useState(false);
 const permission=useRef(false);
 const eligible=pins.length>=2&&pins.length<=3;
 async function search(){
  if(!eligible||!consent||inFlight.current)return;
  if(Date.now()-lastRequest.current<60000){setCooldownNote(true);return;}
  setCooldownNote(false);
  let query:string;try{query=buildQuery(pins)}catch{setStatus('error');return;}
  inFlight.current=true;lastRequest.current=Date.now();setStatus('loading');setData(null);
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),23000);
  try{
   const response=await fetch(OVERPASS_ENDPOINT,{method:'POST',body:new URLSearchParams({data:query}),credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
   if(!response.ok)throw new Error('Provider unavailable');
   const parsed=parseOverpass(await response.json());
   if(permission.current){setData({...parsed,retrieved:new Date().toISOString(),key});setStatus('done');}else{setStatus('idle');}
  }catch{setStatus('error')}finally{inFlight.current=false;clearTimeout(timeout)}
 }
 const snapshotKey=snapshotData.pins.map(p=>p.index+':'+p.pin.lat+','+p.pin.lng).join('|');
 const snapshotAvailable=key===snapshotKey;
 const [showSnapshot,setShowSnapshot]=useState(false);
 const cached=showSnapshot&&snapshotAvailable&&!data?{...snapshotData,places:snapshotData.places as Place[],key}:null;
 const current=data&&data.key===key?data:cached;
 return <section className="mt-4 rounded-xl border bg-slate-50 p-4"><h3 className="text-lg font-bold text-navy-900">Nearby infrastructure comparison</h3>
 <p className="text-sm mt-1">Free OpenStreetMap community map data, within {(NEARBY_RADIUS_METRES/1000).toFixed(1)} km of each confirmed sample pin. Straight-line distances, not driving time, road access, facility quality or official approval.</p>
 {!eligible&&<p className="mt-3 text-sm font-medium">Confirm at least two sample entrance pins first.</p>}
 <label className="mt-3 flex gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e=>{permission.current=e.target.checked;setConsent(e.target.checked);if(!e.target.checked){setData(null);setStatus('idle')}}}/>I agree to send only these illustrative coordinates to the open-map provider. No real home address, name, client data or live GPS.</label>
 <button className="btn-primary mt-3" disabled={!eligible||!consent||status==='loading'} onClick={search}>{status==='loading'?'Fetching map features…':'Compare nearby mapped facilities'}</button>
 <p className="text-xs mt-1">One short query on demand; wait at least one minute between requests. No automatic background requests or paid API.</p>
 {cooldownNote&&<p role="status" className="text-sm mt-2">Please wait one minute before the next lookup.</p>}
 {status==='error'&&<p role="alert" className="mt-3 rounded bg-amber-50 p-3 text-sm">Live map provider unavailable or response incomplete. No distances inferred. Use the existing nearby-map links; retry later, not repeatedly.</p>}
 {data&&!current&&<p role="status" className="mt-2 text-sm">Pins changed. Previous results no longer apply; reconfirm and rerun lookup.</p>}
 {snapshotAvailable&&<div className="mt-3 rounded-lg border bg-white p-3 text-sm"><p className="font-medium">Verified dated Noida sample</p><p>Available without making another live request. Only applicable to the original two confirmed illustrative pins.</p><button className="btn-secondary mt-2" onClick={()=>{setShowSnapshot(v=>!v);setData(null)}}>{showSnapshot?'Hide dated sample':'Show dated sample'}</button></div>}
 {current&&(consent||cached)&&<div className="mt-3"><p className="text-sm font-semibold">{cached?'Dated OSM snapshot — not live':'Live provider response'}</p>{cached&&<p className="text-xs text-amber-800">{snapshotData.coverage}</p>}<p className="text-xs">Retrieved {current.retrieved.slice(0,16).replace('T',' ')} UTC · OSM data timestamp {current.sourceDate||'not supplied'}</p>
 <div className="grid gap-3 md:grid-cols-2 mt-3">{pins.map(({index,pin})=><article key={index} className="rounded-lg bg-white border p-3 min-w-0"><h4 className="font-bold text-navy-900">Property {index+1}</h4>{NEARBY_CATEGORIES.map(category=>{const places=nearestPlaces(pin,current.places,category);return <div key={category} className="mt-3"><h5 className="font-semibold text-sm">{category}</h5>{places.length?<ul className="text-sm space-y-2">{places.map(({place,distance})=><li key={place.key} className="flex justify-between gap-2"><a className="underline text-blue-800 break-words" href={'https://www.openstreetmap.org/'+place.key} target="_blank" rel="noreferrer">{place.name}</a><span className="shrink-0">{distance<1000?Math.round(distance/10)*10+' m':(distance/1000).toFixed(1)+' km'}</span></li>)}</ul>:<p className="text-sm text-slate-600">{cached&&category==='Markets & supermarkets'?'No marketplace match in cached query; supermarkets not queried.':'No mapped match in radius; existence not ruled out.'}</p>}</div>})}</article>)}</div>
 <p className="mt-3 text-xs">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors (ODbL)</a>. Information may be incomplete or outdated. Confirm independently.</p></div>}
 <p className="mt-3 text-xs">Provider: <a href="https://overpass.private.coffee/" target="_blank" rel="noreferrer" className="underline">Overpass by Private.coffee (terms and privacy)</a>. No RERA or municipal record is fetched by this feature.</p>
 </section>
}
