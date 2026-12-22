import type {Metadata} from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";
export const metadata:Metadata={title:"Tronton Route Lab | HGV routing",description:"Openroute-powered HGV route planning and logistics cost comparison."};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body>{children}</body></html>}
