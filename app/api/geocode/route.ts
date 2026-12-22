import {NextResponse} from "next/server";
export async function POST(req:Request){
 const key=process.env.ORS_API_KEY;if(!key)return NextResponse.json({error:"Set ORS_API_KEY on the server first."},{status:503});
 try{const body=await req.json();const text=typeof body.text==="string"?body.text.trim():"";if(text.length<3||text.length>120)return NextResponse.json({error:"Search text must contain 3–120 characters."},{status:400});
 const url=new URL("https://api.heigit.org/pelias/v1/search");url.searchParams.set("text",text);url.searchParams.set("size","5");
 const res=await fetch(url,{headers:{Authorization:key},signal:AbortSignal.timeout(12000)});
 if(!res.ok)return NextResponse.json({error:"Geocoding provider returned HTTP "+res.status},{status:502});
 const data=await res.json();const results=(Array.isArray(data.features)?data.features:[]).slice(0,5).flatMap((f:{geometry?:{coordinates?:number[]};properties?:{label?:string}})=>{const c=f.geometry?.coordinates;if(!c||!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||Math.abs(c[1])>90)return [];return [{name:String(f.properties?.label||"Search result").slice(0,100),point:[c[1],c[0]]}]});
 return NextResponse.json({results});
 }catch{return NextResponse.json({error:"Address lookup unavailable."},{status:502})}
}
