import {type Plan,type Candidate,orsBody,parseORS,rank,ORS_URL} from "./engine";
const describeFailure=(error:unknown)=>{
 if(error instanceof Error){
  if(error.name==="TimeoutError"||error.name==="AbortError")return "request timed out after 18 seconds.";
  if(error instanceof TypeError){
   const cause=error.cause;
   const code=cause&&typeof cause==="object"&&"code" in cause&&typeof cause.code==="string"?cause.code+": ":"";
   const detail=cause instanceof Error?`: ${code}${cause.message}`:"";
   return `network error (${error.message}${detail}).`;
  }
  return error.message;
 }
 return "unknown provider error.";
};
export async function fetchLiveRoutes(plan:Plan,key:string,fetcher:typeof fetch=fetch):Promise<{routes:Candidate[];warnings:string[];requests:number}>{
 const primary=plan.goal==="shortest"?"shortest":plan.goal==="fastest"?"fastest":"recommended";
 const preferences=plan.compare?Array.from(new Set([primary,"fastest","shortest","recommended"])):[primary];const routes:Candidate[]=[],warnings:string[]=[],seen=new Set<string>();let requests=0;
 for(const p of preferences){
  try {requests++;const res=await fetcher(ORS_URL,{method:"POST",headers:{"Content-Type":"application/json","Authorization":key},body:JSON.stringify(orsBody(plan,p as "fastest"|"shortest"|"recommended")),signal:AbortSignal.timeout(18000)});
   if(!res.ok){warnings.push(`${p}: provider returned HTTP ${res.status}.`);if([401,403,429].includes(res.status))break;continue;}
   const r=parseORS(await res.json(),plan,p[0].toUpperCase()+p.slice(1),"live-"+p);const signature=JSON.stringify(r.path);if(seen.has(signature))continue;seen.add(signature);routes.push(r);
  }catch(error){
   warnings.push(`${p}: ${describeFailure(error)}`);
   if(error instanceof TypeError||error instanceof Error&&(error.name==="TimeoutError"||error.name==="AbortError"))break;
  }
 }
 return {routes:rank(routes,plan.goal),warnings,requests};
}
