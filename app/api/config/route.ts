import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({live:Boolean(process.env.ORS_API_KEY),ai:Boolean(process.env.OPENAI_API_KEY)},{headers:{"Cache-Control":"no-store"}})}
