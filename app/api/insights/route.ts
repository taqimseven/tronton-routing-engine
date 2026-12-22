import {NextResponse} from "next/server";
export async function POST(req:Request){
 const key=process.env.OPENAI_API_KEY;if(!key)return NextResponse.json({error:"Optional AI is not configured."},{status:503});
 try{const data=await req.json();if(!Array.isArray(data.routes)||data.routes.length<1||data.routes.length>4)throw Error("Invalid candidate list");
 const routes=data.routes.map((r:Record<string,unknown>,i:number)=>{const vals=[r.km,r.minutes,r.total,r.perTon];if(vals.some(v=>typeof v!=="number"||!Number.isFinite(v)||Number(v)<0||Number(v)>1e12))throw Error("Invalid metrics");return {candidate:i+1,km:r.km,minutes:r.minutes,totalIDR:r.total,costPerTon:r.perTon}});
 const goal=["fastest","shortest","lowest-cost","balanced"].includes(data.goal)?data.goal:"balanced";
 const res=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",store:false,max_output_tokens:350,instructions:"Explain the supplied route metrics briefly. Candidate 1 is the deterministic recommendation. Do not invent restrictions, road conditions, safety, legality, locations, traffic, or guarantees. Do not change ordering. State costs are estimates and dispatcher verification is necessary.",input:JSON.stringify({goal,routes})}),signal:AbortSignal.timeout(20000)});
 if(!res.ok)return NextResponse.json({error:"AI request failed (HTTP "+res.status+"). Rule-based explanation remains available."},{status:502});
 const result=await res.json();const text=(result.output||[]).flatMap((x:{content?:{type:string;text?:string}[]})=>x.content||[]).filter((x:{type:string})=>x.type==="output_text").map((x:{text?:string})=>x.text||"").join("\n").trim();
 if(!text)throw Error("No AI explanation returned");return NextResponse.json({text:text.slice(0,2500)});
 }catch{return NextResponse.json({error:"Unable to generate AI explanation. Rule-based explanation remains available."},{status:400})}
}
