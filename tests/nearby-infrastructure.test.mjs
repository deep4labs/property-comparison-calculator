import {build} from 'esbuild';import assert from 'node:assert/strict';import fs from 'node:fs';
const b=await build({entryPoints:['src/lib/nearbyInfrastructure.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {buildQuery,parseOverpass,distanceMetres,nearestPlaces}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const a={lat:28.5355,lng:77.391},bpin={lat:28.5525,lng:77.410},pins=[{index:0,pin:a},{index:1,pin:bpin}];
assert.match(buildQuery(pins),/around:1500,28.53550,77.39100/);
assert.match(buildQuery(pins),/around:1500,28.55250,77.41000/);
assert.throws(()=>buildQuery([pins[0]]));assert.throws(()=>buildQuery([pins[0],{index:1,pin:{lat:900,lng:77}}]));
assert.equal(distanceMetres(a,a),0);assert.ok(distanceMetres(a,bpin)>2000);
const fixtures={osm3s:{timestamp_osm_base:'2026-12-31T10:00:00Z'},elements:[
 {type:'node',id:1,lat:28.537,lng:77.392,tags:{amenity:'hospital',name:'Fictional hospital'}},
 {type:'way',id:2,center:{lat:28.5526,lon:77.4101},tags:{railway:'station',station:'subway',name:'Fictional metro'}},
 {type:'node',id:3,lat:28.537,lng:77.392,tags:{amenity:'school',name:'Fictional school'}},
 {type:'node',id:1,lat:28.537,lng:77.392,tags:{amenity:'hospital'}},
 {type:'node',id:4,lat:100,lon:77,tags:{amenity:'hospital'}},
 {type:'node',id:5,lat:28.537,lon:77.392,tags:{amenity:'hospital',name:'Fictional hospital',phone:'not retained'}},
 {type:'node',id:6,lat:28.537,lon:77.392,tags:{shop:'supermarket'}},
 {type:'node',id:7,lat:28.537,lon:77.392,tags:{railway:'station',name:'Not necessarily metro'}}
]};
const parsed=parseOverpass(fixtures);
assert.equal(parsed.places.length,3);assert.equal(parsed.places.some(p=>'phone' in p),false);
assert.equal(nearestPlaces(a,parsed.places,'Hospitals').length,1);assert.equal(nearestPlaces(a,parsed.places,'Metro stations').length,0);
assert.equal(nearestPlaces(bpin,parsed.places,'Metro stations').length,1);assert.equal(nearestPlaces(a,parsed.places,'Schools').length,0);
assert.throws(()=>parseOverpass({remark:'timeout',elements:[]}));assert.throws(()=>parseOverpass({}));
assert.equal(parseOverpass({elements:[]}).places.length,0);
console.log('15 nearby lookup logic checks passed (fictional fixtures)');
if(process.argv[2]){
 const actual=parseOverpass(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
 console.log('Actual source:',actual.sourceDate,'Mapped features:',actual.places.length);
 console.log(pins.map(p=>({property:p.index+1,hospitals:nearestPlaces(p.pin,actual.places,'Hospitals').length,metro:nearestPlaces(p.pin,actual.places,'Metro stations').length})));
}
