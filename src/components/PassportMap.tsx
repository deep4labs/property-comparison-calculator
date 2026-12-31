import {useEffect,useRef,useState} from 'react';
import {Map, Marker, NavigationControl, LngLatBounds, setWorkerUrl} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {MAP_STYLE,type Pin} from '@/lib/propertyPassport';
setWorkerUrl(workerUrl);
type Item={index:number,pin:Pin};
export default function PassportMap({pins,onChoose}:{pins:Item[];onChoose:(p:Pin)=>void}){
 const container=useRef<HTMLDivElement>(null), map=useRef<Map|null>(null), markers=useRef<Marker[]>([]),cb=useRef(onChoose);
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{cb.current=onChoose},[onChoose]);
 useEffect(()=>{
   if(!container.current)return;
   let m:Map;let hadError=false;
   try{
     m=new Map({container:container.current,style:MAP_STYLE,center:[77.391,28.5355],zoom:11,attributionControl:{compact:false},transformRequest:(url)=>{const u=new URL(url,location.href);if(u.origin!==location.origin&&u.hostname!=='tiles.openfreemap.org')throw new Error('Unexpected map provider');return {url:u.href,credentials:'same-origin'};}});
   }catch{setState('error');return;}
   map.current=m;m.addControl(new NavigationControl(),'top-right');
   m.on('load',()=>{if(!hadError)setState('ready')});
   m.on('error',()=>{hadError=true;setState('error')});
   m.on('click',e=>cb.current({lat:Number(e.lngLat.lat.toFixed(6)),lng:Number(e.lngLat.lng.toFixed(6))}));
   return()=>{markers.current.forEach(x=>x.remove());markers.current=[];m.remove();map.current=null};
 },[]);
 useEffect(()=>{
   const m=map.current;if(!m||state!=='ready')return;markers.current.forEach(x=>x.remove());markers.current=[];
   const bounds=new LngLatBounds();
   for(const {index,pin} of pins){const e=document.createElement('div');e.className='flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-navy-800 text-white font-bold shadow-lg';e.textContent=String(index+1);e.setAttribute('aria-label','Property PIN '+(index+1));markers.current.push(new Marker({element:e}).setLngLat([pin.lng,pin.lat]).addTo(m));bounds.extend([pin.lng,pin.lat]);}
   if(pins.length>0&&!bounds.isEmpty())m.fitBounds(bounds,{padding:60,maxZoom:14,duration:0});
 },[pins,state]);
 return <><div ref={container} className="h-[340px] w-full rounded-xl border bg-slate-100" aria-label="Interactive property map"/>
 <p role="status" className="mt-2 text-xs text-slate-600">{state==='loading'?'Loading map…':state==='error'?'Map tiles or style could not load fully; use the OpenStreetMap fallback or external links.':'Map viewer loaded. Check visible streets and labels before placing a pin.'}</p><p className="mt-1 text-xs"><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Data from OpenStreetMap</a></p></>;
}
