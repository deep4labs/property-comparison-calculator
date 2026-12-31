import {useEffect,useRef,useState} from 'react';
import {map as leafletMap,tileLayer,marker,divIcon,latLngBounds,type Map as LeafletMap,type Marker,type TileLayer} from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {Pin} from '@/lib/propertyPassport';
type Item={index:number,pin:Pin};
export default function PassportMap({pins,onChoose}:{pins:Item[];onChoose:(p:Pin)=>void}){
 const container=useRef<HTMLDivElement>(null), map=useRef<LeafletMap|null>(null), markers=useRef<Marker[]>([]),cb=useRef(onChoose);
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{cb.current=onChoose},[onChoose]);
 useEffect(()=>{
   if(!container.current)return;
   let m:LeafletMap|null=null,layer:TileLayer|null=null;
   let loaded=0,failed=0;
   try{
     m=leafletMap(container.current,{scrollWheelZoom:false,worldCopyJump:true}).setView([28.5355,77.391],11);
     map.current=m;
     // Standard OSM raster tiles are used only on explicit request in this
     // low-volume private QA preview; no prefetch, offline downloads or proxy.
     layer=tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:1,updateWhenIdle:true,updateWhenZooming:false,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
     layer.on('loading',()=>{loaded=0;failed=0;setState('loading')});
     layer.on('tileload',()=>{loaded++});
     layer.on('tileerror',()=>{failed++;setState('error')});
     layer.on('load',()=>setState(failed===0&&loaded>0?'ready':'error'));
     layer.addTo(m);
     m.on('click',e=>cb.current({lat:Number(e.latlng.lat.toFixed(6)),lng:Number(e.latlng.lng.toFixed(6))}));
   }catch{setState('error')}
   return()=>{markers.current.forEach(x=>x.remove());markers.current=[];layer?.off();m?.remove();map.current=null};
 },[]);
 useEffect(()=>{
   const m=map.current;if(!m)return;markers.current.forEach(x=>x.remove());markers.current=[];
   if(!pins.length)return;
   const bounds=latLngBounds([]);
   for(const {index,pin} of pins){
     const el=document.createElement('span');el.className='flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-navy-800 text-white font-bold shadow-lg';el.textContent=String(index+1);el.setAttribute('aria-label','Property PIN '+(index+1));const icon=divIcon({html:el,className:'property-marker',iconSize:[36,36],iconAnchor:[18,18]});markers.current.push(marker([pin.lat,pin.lng],{icon,keyboard:true,title:'Property '+(index+1)}).addTo(m));bounds.extend([pin.lat,pin.lng]);
   }
   if(bounds.isValid())m.fitBounds(bounds,{padding:[55,55],maxZoom:14,animate:false});
 },[pins]);
 return <><div ref={container} className="relative z-0 h-[340px] w-full rounded-xl border bg-slate-100" aria-label="Interactive property map"/>
 <p role="status" className="mt-2 text-xs text-slate-600">{state==='loading'?'Loading raster map…':state==='error'?'Map tiles could not load fully; use the external map links.':'Map tiles loaded. Check streets and labels before confirming the pin.'}</p><p className="mt-1 text-xs"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · <a href="https://leafletjs.com/" target="_blank" rel="noreferrer">Leaflet</a> · On-demand raster map for private sample review; no WebGL needed.</p></>;
}
