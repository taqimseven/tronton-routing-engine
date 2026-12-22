export type Point=[number,number]; // [latitude, longitude] for live, [y,x] in demo.
export type Mode="demo"|"live";
export type Goal="fastest"|"shortest"|"lowest-cost"|"balanced";
export type Truck={weight:number;payload:number;length:number;width:number;height:number;axleload:number};
export type Costs={efficiency:number;fuelPrice:number;tollEstimate:number;other:number};
export type Stop={name:string;point:Point;id?:string};
export type Candidate={id:string;name:string;source:Mode;path:Point[];km:number;minutes:number;toll:number;fuel:number;total:number;perTon:number;score:number;note:string;checks:string[];steps:string[]};
export type Plan={mode:Mode;stops:Stop[];truck:Truck;costs:Costs;goal:Goal;avoidTolls:boolean;compare:boolean};
export const DEFAULT_TRUCK:Truck={weight:26,payload:15,length:9.5,width:2.5,height:3.5,axleload:9};
export const DEFAULT_COSTS:Costs={efficiency:3,fuelPrice:10000,tollEstimate:125000,other:180000};
export const goals:Record<Goal,string>={fastest:"Fastest",shortest:"Shortest distance","lowest-cost":"Lowest estimated cost",balanced:"Balanced"};
export const rupiah=(x:number)=>"Rp "+Math.round(x).toLocaleString("id-ID");
export const formatTime=(x:number)=>Math.floor(Math.round(x)/60)+"h "+Math.round(x)%60+"m";
export const DEMO_NODES:Record<string,Stop>=Object.fromEntries([
 ["plant","Cement plant", [36,12]],["north1","Northern junction",[65,31]],["north2","Expressway interchange",[69,64]],["north3","East interchange",[60,90]],
 ["mid1","West junction",[40,34]],["mid2","Central junction",[41,63]],["mid3","Industrial junction",[38,91]],
 ["south1","River crossing west",[13,32]],["south2","Coastal junction",[12,65]],["south3","South junction",[20,92]],
 ["depot","Distribution depot",[45,113]],["yard","Consolidation yard",[29,62]],["market","Retail hub",[15,113]],
 ["quarry","Quarry",[76,14]],["port","Port terminal",[4,91]],["bridge","Low clearance bridge",[50,50]]
].map(([id,name,point])=>[id,{id,name,point}])) as Record<string,Stop>;
type Edge={a:string;b:string;km:number;speed:number;toll:number;maxWeight:number;maxHeight:number;maxWidth:number;maxLength:number;maxAxle:number;label:string};
const edge=(a:string,b:string,km:number,speed:number,toll=0,overrides:Partial<Edge>={}):Edge=>({a,b,km,speed,toll,maxWeight:38,maxHeight:4.5,maxWidth:3.2,maxLength:13,maxAxle:12,label:"Industrial connector",...overrides});
export const DEMO_EDGES=[
 edge("plant","north1",24,55,45000,{label:"North access"}),edge("north1","north2",31,70,55000,{label:"Expressway west"}),edge("north2","north3",25,70,45000,{label:"Expressway east"}),edge("north3","depot",25,55,25000,{label:"Depot access"}),
 edge("plant","mid1",18,35,0,{label:"West arterial"}),edge("mid1","mid2",29,42,0,{label:"Central arterial"}),edge("mid2","mid3",28,40,0,{label:"Industrial bypass"}),edge("mid3","depot",22,33,0,{label:"Depot arterial"}),
 edge("plant","south1",23,42,0,{label:"South bypass"}),edge("south1","south2",30,52,0,{label:"River crossing"}),edge("south2","south3",27,50,0,{label:"Coastal road"}),edge("south3","depot",28,47,0,{label:"Eastern bypass"}),
 edge("mid1","bridge",13,45,0,{maxHeight:3.0,maxWeight:18,label:"Restricted bridge approach"}),edge("bridge","mid2",13,45,0,{maxHeight:3,maxWeight:18,label:"Restricted bridge exit"}),
 edge("north1","quarry",17,35),edge("south2","port",24,35),edge("mid2","yard",10,25),edge("yard","south2",18,35),edge("south3","market",20,32),edge("market","depot",23,32),edge("north2","mid2",27,40),edge("mid3","south3",22,35)
];
export const defaultPlan:Plan={mode:"demo",stops:[DEMO_NODES.plant,DEMO_NODES.depot],truck:DEFAULT_TRUCK,costs:DEFAULT_COSTS,goal:"balanced",avoidTolls:false,compare:true};
export const eligible=(e:Edge,t:Truck,avoid:boolean)=>t.weight<=e.maxWeight&&t.height<=e.maxHeight&&t.width<=e.maxWidth&&t.length<=e.maxLength&&t.axleload<=e.maxAxle&&(!avoid||e.toll===0);
export function validatePlan(value:unknown,mode?:Mode):asserts value is Plan {
 if(!value||typeof value!=="object")throw Error("Invalid plan");
 const p=value as Plan;
 if(!["demo","live"].includes(p.mode)||mode&&p.mode!==mode||!Object.keys(goals).includes(p.goal)||typeof p.compare!=="boolean"||typeof p.avoidTolls!=="boolean")throw Error("Invalid routing options");
 if(!Array.isArray(p.stops)||p.stops.length<2||p.stops.length>6)throw Error("Provide 2 to 6 ordered stops.");
 if(!p.truck||!p.costs)throw Error("Truck and cost inputs are required.");
 for(const k of ["weight","payload","length","width","height","axleload"] as const){const v=p.truck[k];if(typeof v!=="number"||!Number.isFinite(v)||v<=0||v>100)throw Error("Truck dimensions and weights must be positive and within input bounds.");}
 if(p.truck.payload>=p.truck.weight||p.truck.axleload>p.truck.weight)throw Error("Payload must be less than gross weight; axle load cannot exceed gross weight.");
 for(const k of ["efficiency","fuelPrice","tollEstimate","other"] as const){const v=p.costs[k];if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>1e9||(k==="efficiency"&&v<=0))throw Error("Invalid cost inputs.");}
 if(p.costs.efficiency>20)throw Error("Fuel efficiency must be between 0 and 20 km/L.");
 for(const s of p.stops){if(!s||typeof s.name!=="string"||s.name.length>100||!Array.isArray(s.point)||s.point.length!==2||s.point.some(v=>!Number.isFinite(v)))throw Error("Invalid stop.");if(p.mode==="live"&&(Math.abs(s.point[0])>90||Math.abs(s.point[1])>180))throw Error("Latitude/longitude out of range.");if(p.mode==="demo"&&(!s.id||!DEMO_NODES[s.id]))throw Error("Unknown demo stop.");}
 for(let i=1;i<p.stops.length;i++)if(p.mode==="demo"?p.stops[i].id===p.stops[i-1].id:p.stops[i].point.every((v,j)=>v===p.stops[i-1].point[j]))throw Error("Adjacent stops must differ.");
}
export function calcCost(km:number,toll:number,c:Costs,payload:number){const fuel=km/c.efficiency*c.fuelPrice,total=fuel+toll+c.other;return {fuel,total,perTon:total/payload}}
function solve(a:string,b:string,plan:Plan,goal:Goal){
 const dist=new Map<string,number>([[a,0]]),prev=new Map<string,{from:string;e:Edge}>(),todo=new Set(Object.keys(DEMO_NODES));
 const weight=(e:Edge)=>goal==="fastest"?e.km/e.speed:goal==="shortest"?e.km:goal==="lowest-cost"?e.km/plan.costs.efficiency*plan.costs.fuelPrice+e.toll:e.km/e.speed*140000+e.km/plan.costs.efficiency*plan.costs.fuelPrice+e.toll;
 while(todo.size){const u=[...todo].sort((x,y)=>(dist.get(x)??Infinity)-(dist.get(y)??Infinity))[0];if(!Number.isFinite(dist.get(u)??Infinity))break;todo.delete(u);if(u===b)break;
 for(const e of DEMO_EDGES){if(!eligible(e,plan.truck,plan.avoidTolls))continue;const v=e.a===u?e.b:e.b===u?e.a:null;if(!v||!todo.has(v))continue;const d=dist.get(u)!+weight(e);if(d<(dist.get(v)??Infinity)){dist.set(v,d);prev.set(v,{from:u,e})}}}
 if(!prev.has(b))throw Error("No eligible fictional route. Check truck configuration and selected stops.");
 const nodes=[b],edges:Edge[]=[];let cur=b;while(cur!==a){const p=prev.get(cur)!;nodes.unshift(p.from);edges.unshift(p.e);cur=p.from}return {nodes,edges};
}
export function rank(routes:Candidate[],goal:Goal){const min=(f:(r:Candidate)=>number)=>Math.min(...routes.map(f));const d=min(r=>r.km),t=min(r=>r.minutes),c=min(r=>r.total);return routes.map(r=>({...r,score:goal==="fastest"?r.minutes:goal==="shortest"?r.km:goal==="lowest-cost"?r.total:.35*r.minutes/Math.max(t,.001)+.15*r.km/Math.max(d,.001)+.5*r.total/Math.max(c,.001)})).sort((a,b)=>a.score-b.score)}
export function demoRoutes(p:Plan):Candidate[]{
 validatePlan(p,"demo");const variants:Goal[]=p.compare?[p.goal,"fastest","shortest","lowest-cost","balanced"]:[p.goal];const seen=new Set<string>(),routes:Candidate[]=[];
 for(const goal of variants){let nodes:string[]=[],edges:Edge[]=[];for(let i=1;i<p.stops.length;i++){const r=solve(p.stops[i-1].id!,p.stops[i].id!,p,goal);nodes.push(...(i===1?r.nodes:r.nodes.slice(1)));edges.push(...r.edges)}
 const signature=nodes.join("|");if(seen.has(signature))continue;seen.add(signature);const km=edges.reduce((s,e)=>s+e.km,0),minutes=edges.reduce((s,e)=>s+e.km/e.speed*60,0),toll=edges.reduce((s,e)=>s+e.toll,0);
 routes.push({id:"demo-"+routes.length,name:goals[goal],source:"demo",path:nodes.map(id=>DEMO_NODES[id].point),km,minutes,toll,...calcCost(km,toll,p.costs,p.truck.payload),score:0,note:"Synthetic network only. Not a road or navigation instruction.",checks:["Passed all fictional edge constraints", "No real-world road or legal validation"],steps:edges.map(e=>e.label+" · "+e.km+" km")});}
 return rank(routes,p.goal);
}
export const ORS_URL="https://api.heigit.org/openrouteservice/v2/directions/driving-hgv/geojson";
export function orsBody(p:Plan,preference:"fastest"|"shortest"|"recommended"){validatePlan(p,"live");return {coordinates:p.stops.map(s=>[s.point[1],s.point[0]]),preference,instructions:false,options:{vehicle_type:"hgv",profile_params:{restrictions:{weight:p.truck.weight,length:p.truck.length,width:p.truck.width,height:p.truck.height,axleload:p.truck.axleload}},...(p.avoidTolls?{avoid_features:["tollways"]}:{})}}}
export function parseORS(data:unknown,p:Plan,name:string,id:string):Candidate {
 const raw=data as {features?:{geometry?:{type:string;coordinates:number[][]};properties?:{summary?:{distance:number;duration:number};warnings?:{message?:string}[]}}[]};
 const f=raw?.features?.[0],summary=f?.properties?.summary,coords=f?.geometry?.coordinates;
 if(f?.geometry?.type!=="LineString"||!summary||!Number.isFinite(summary.distance)||summary.distance<=0||!Number.isFinite(summary.duration)||summary.duration<=0||!Array.isArray(coords)||coords.length<2||coords.some(c=>!Array.isArray(c)||!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||Math.abs(c[1])>90))throw Error("Invalid or empty routing response.");
 const km=summary.distance/1000,minutes=summary.duration/60,toll=p.avoidTolls?0:p.costs.tollEstimate;
 const warnings=Array.isArray(f.properties?.warnings)?f.properties.warnings.map(w=>String(w.message||"Routing provider warning").slice(0,180)):[];
 return {id,name,source:"live",path:coords.map(c=>[c[1],c[0]]),km,minutes,toll,...calcCost(km,toll,p.costs,p.truck.payload),score:0,note:"Provider estimate; restrictions and local access remain unverified.",checks:["HGV profile and truck restrictions requested","Road data completeness unknown",...warnings],steps:[]};
}
export function localInsight(routes:Candidate[],goal:Goal){if(!routes.length)return "No route candidates to compare.";const r=routes[0],other=routes.at(-1)!;return routes.length===1?`${r.name} is the only returned candidate. Estimated ${r.km.toFixed(1)} km, ${formatTime(r.minutes)} and ${rupiah(r.total)}. Review road restrictions and estimated costs before dispatch.`:`${r.name} ranks first for ${goals[goal].toLowerCase()}. Estimated ${r.km.toFixed(1)} km and ${rupiah(r.total)}. Compared with ${other.name}, cost difference is ${rupiah(r.total-other.total)} and time difference is ${Math.round(r.minutes-other.minutes)} min. This ranking does not establish road safety or legal access.`;}
