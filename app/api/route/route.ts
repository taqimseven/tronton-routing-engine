import {NextResponse} from "next/server";
import {validatePlan} from "@/lib/engine";
import {fetchLiveRoutes} from "@/lib/ors";
export const runtime="nodejs";
export async function POST(req:Request){
 const key=process.env.ORS_API_KEY;if(!key)return NextResponse.json({error:"Live routing is not configured. Set ORS_API_KEY on the server."},{status:503});
 try{const p:unknown=await req.json();validatePlan(p,"live");const result=await fetchLiveRoutes(p,key);if(!result.routes.length)return NextResponse.json({error:"No live route returned. No demo route was substituted.",warnings:result.warnings,requests:result.requests},{status:502});return NextResponse.json(result)}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Invalid request"},{status:400})}
}
