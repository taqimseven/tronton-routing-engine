import {ImageResponse} from "next/og";
export const size={width:64,height:64};export const contentType="image/png";
export default function Icon(){return new ImageResponse(<div style={{display:"flex",alignItems:"center",justifyContent:"center",width:"100%",height:"100%",background:"#087e78",color:"white",borderRadius:14,fontWeight:800,fontSize:32}}>TR</div>,size)}
