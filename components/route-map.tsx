"use client";
import {useEffect,useRef,useState} from "react";
import L from "leaflet";
import {type Mode,type Candidate,type Stop,type Point,DEMO_NODES,DEMO_EDGES,eligible,type Truck} from "@/lib/engine";
const routeColors=["#087f79","#6476d4","#d58b38","#9b66c8"];
const coords=(p:Point)=>L.latLng(p[0],p[1]);
const icon=(text:string,color:string)=>L.divIcon({className:"custom-pin",html:'<span style="background:'+color+'">'+text+'</span>',iconSize:[32,32],iconAnchor:[16,16]});
const labelIcon=(name:string)=>L.divIcon({className:"map-text-label",html:name,iconSize:[120,22],iconAnchor:[60,-8]});
export function RouteMap({mode,stops,routes,selected,truck,avoidTolls,onPick,pickIndex}:{mode:Mode;stops:Stop[];routes:Candidate[];selected:string;truck:Truck;avoidTolls:boolean;onPick:(p:Point)=>void;pickIndex:number|null}){
 const host=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null),base=useRef<L.LayerGroup|null>(null),overlay=useRef<L.LayerGroup|null>(null),pickRef=useRef(onPick),pickIndexRef=useRef(pickIndex);const [tileError,setTileError]=useState(false);
 pickRef.current=onPick;pickIndexRef.current=pickIndex;
 useEffect(()=>{if(!host.current)return;const m=L.map(host.current,{crs:mode==="demo"?L.CRS.Simple:L.CRS.EPSG3857,zoomControl:true,zoomSnap:mode==="demo"?.25:1,zoomDelta:mode==="demo"?.5:1,minZoom:mode==="demo"?-1:3,maxZoom:mode==="demo"?5:19,attributionControl:true,scrollWheelZoom:true});map.current=m;base.current=L.layerGroup().addTo(m);overlay.current=L.layerGroup().addTo(m);setTileError(false);
 if(mode==="demo"){
  m.setView([40,62],2);m.attributionControl.setPrefix("Leaflet · Fictional demo network");
  const g=base.current;
  const poly=(p:Point[],fill:string,stroke=fill)=>L.polygon(p,{color:stroke,weight:1,fillColor:fill,fillOpacity:1,interactive:false}).addTo(g);
  poly([[-15,-20],[-15,145],[95,145],[95,-20]],"#e8efec");
  poly([[-15,100],[-15,145],[95,145],[95,132],[73,127],[54,126],[35,131],[21,122],[8,121]],"#cbe4e7");
  poly([[78,-2],[89,4],[90,33],[81,49],[74,30],[72,12]],"#d4e4d2");
  poly([[2,11],[8,24],[1,43],[-12,48],[-14,13]],"#d5e5d2");
  poly([[45,70],[53,78],[56,91],[49,104],[44,96]],"#d7e7d5");
  poly([[23,44],[31,48],[32,56],[20,62],[15,50]],"#d6e6d3");
  L.polyline([[97,47],[75,49],[62,53],[53,55],[39,51],[25,53],[6,48],[-16,50]],{color:"#b7dae1",weight:16,interactive:false}).addTo(g);
  // Visual blocks are fictional land-use areas, not extra routable streets.
  for(let y=5;y<83;y+=11)for(let x=5;x<122;x+=13){if((x+y)%4===0)continue;L.rectangle([[y,x],[y+2.6,x+5.3]],{color:"#d1dcd8",weight:.5,fillColor:"#dce5e1",fillOpacity:.8,interactive:false}).addTo(g)}
  for(const n of Object.values(DEMO_NODES).filter(n=>["plant","depot","north1","north2","mid2","south1","south2","south3","yard","market","quarry","port"].includes(n.id!)))L.marker(coords(n.point),{icon:labelIcon(n.name),interactive:false,zIndexOffset:-100}).addTo(g);
  for(const [p,name] of [[[86,70],"NORTH INDUSTRIAL ZONE"],[[3,65],"COASTAL DISTRICT"],[[72,119],"LOGISTICS BAY"]] as [Point,string][])L.marker(coords(p),{icon:L.divIcon({className:"district-label",html:name,iconSize:[180,20],iconAnchor:[90,10]}),interactive:false}).addTo(g);
  m.fitBounds([[3,5],[80,120]],{padding:[16,18]});
 }else{m.setView([-5.4,105.25],10);const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(m);tiles.on("tileerror",()=>setTileError(true));}
 m.on("click",(e:L.LeafletMouseEvent)=>{if(pickIndexRef.current!==null&&mode==="live")pickRef.current([Number(e.latlng.lat.toFixed(6)),Number(e.latlng.lng.toFixed(6))])});
 const resize=new ResizeObserver(()=>m.invalidateSize());resize.observe(host.current);return()=>{resize.disconnect();m.remove();map.current=null;base.current=null;overlay.current=null};
 },[mode]);
 useEffect(()=>{if(!map.current||!overlay.current)return;const m=map.current,g=overlay.current;g.clearLayers();
 if(mode==="demo")for(const e of DEMO_EDGES){const path=[coords(DEMO_NODES[e.a].point),coords(DEMO_NODES[e.b].point)];const ok=eligible(e,truck,avoidTolls);L.polyline(path,{color:"#fff",weight:9,opacity:1,interactive:false}).addTo(g);L.polyline(path,{color:ok?"#9faeaa":"#d36c63",weight:ok?3:3,opacity:.9,dashArray:ok?undefined:"6 6"}).bindTooltip(e.label+(ok?"":" · restricted (demo)")).addTo(g)}
 const sorted=[...routes].sort((a,b)=>Number(a.id===selected)-Number(b.id===selected));
 sorted.forEach(r=>{const color=routeColors[routes.indexOf(r)%routeColors.length],active=r.id===selected;L.polyline(r.path.map(coords),{color:"#fff",weight:active?12:8,opacity:.9,interactive:false}).addTo(g);L.polyline(r.path.map(coords),{color,weight:active?7:4,opacity:active?1:.7,dashArray:active?undefined:"8 6"}).bindTooltip(r.name+" · "+r.km.toFixed(1)+" km").addTo(g)});
 stops.forEach((s,i)=>{const tip=document.createElement("span");tip.textContent=s.name;L.marker(coords(s.point),{icon:icon(i===0?"A":i===stops.length-1?"B":String(i),i===0?"#087f79":i===stops.length-1?"#172f39":"#6476d4")}).bindTooltip(tip,{direction:"top"}).addTo(g)});
 const points=(routes.length?routes.flatMap(r=>r.path):stops.map(s=>s.point)).map(coords);if(points.length&&mode==="live")m.fitBounds(L.latLngBounds(points),{padding:[35,35],maxZoom:13});
 },[mode,stops,routes,selected,truck,avoidTolls]);
 return <div className="map-wrap"><div className="leaflet-host" ref={host} aria-label={mode==="demo"?"Interactive fictional demonstration map":"Interactive live OpenStreetMap"}/><div className="map-badge"><span className="tiny-dot"/>{mode==="demo"?"SIMULATED NETWORK · NOT GEOGRAPHIC":"OPENSTREETMAP · LIVE GEOMETRY"}</div>{pickIndex!==null&&mode==="live"&&<div className="map-hint">Click map to set stop {pickIndex+1}</div>}{tileError&&<div className="map-hint tile-error">Base tiles unavailable; route geometry may still render.</div>}<div className="map-legend"><span><i style={{background:"#087f79"}}/> Route 1</span><span><i style={{background:"#6476d4"}}/> Alternative</span>{mode==="demo"&&<span><i className="restricted-line"/> Blocked edge</span>}</div></div>
}
