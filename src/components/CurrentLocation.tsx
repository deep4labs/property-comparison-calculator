import {useEffect,useRef,useState} from 'react';
import {parsePin,type Pin} from '@/lib/propertyPassport';
type Reading={pin:Pin;accuracy:number};
export default function CurrentLocation({selected,onChoose}:{selected:number;onChoose:(pin:Pin)=>void}){
 const [reading,setReading]=useState<Reading|null>(null),[pending,setPending]=useState(false),[message,setMessage]=useState('');
 const generation=useRef(0);
 useEffect(()=>()=>{generation.current++},[]);
 const clear=()=>{generation.current++;setReading(null);setPending(false);setMessage('Location cleared.')};
 const get=()=>{if(!navigator.geolocation){setMessage('Location unavailable in this browser. Enter the entrance pin manually.');return;}
  const turn=++generation.current;setReading(null);setPending(true);setMessage('Requesting one-time location permission…');
  navigator.geolocation.getCurrentPosition(result=>{if(turn!==generation.current)return;setPending(false);const pin=parsePin(String(result.coords.latitude),String(result.coords.longitude));if(!pin||!Number.isFinite(result.coords.accuracy)){setMessage('Location reading invalid. Enter an entrance pin manually.');return;}setReading({pin,accuracy:result.coords.accuracy});setMessage('Current device location only — not confirmed property identity.');},()=>{if(turn!==generation.current)return;setPending(false);setMessage('Location denied or unavailable. Enter an entrance pin manually.');},{enableHighAccuracy:false,timeout:10000,maximumAge:0});
 };
 return <div className="mt-3 border rounded-lg bg-white p-3"><h4 className="text-sm font-bold">Current device location (optional)</h4><p className="text-xs mt-1 text-slate-600">One-time browser permission only. Not saved, tracked, uploaded or applied to a property automatically. Use only while you are at its entrance. Copying to an open map may request map tiles; the entrance still needs confirmation. Clearing this reading does not clear a copied pin.</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" className="btn-secondary" disabled={pending} onClick={get}>Get my current location</button>{(reading||pending)&&<button type="button" className="btn-secondary" onClick={clear}>Clear current location</button>}</div>{message&&<p className="text-sm mt-2" role="status">{message}</p>}{reading&&<><p className="text-sm mt-2">Latitude {reading.pin.lat.toFixed(5)} · Longitude {reading.pin.lng.toFixed(5)} · approximate accuracy {Math.round(reading.accuracy)} m</p><button type="button" className="btn-secondary mt-2" onClick={()=>onChoose(reading.pin)}>Copy to Property {selected+1} as unconfirmed pin</button></>}</div>
}
