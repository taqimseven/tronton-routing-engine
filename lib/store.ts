import {create} from "zustand";
import {persist,createJSONStorage} from "zustand/middleware";
import {type Plan,type Candidate} from "./engine";
export type Saved={id:string;at:string;plan:Plan;routes:Candidate[]};
type State={history:Saved[];save:(plan:Plan,routes:Candidate[])=>void;remove:(id:string)=>void;clear:()=>void};
export const useTripStore=create<State>()(persist(set=>({history:[],save:(plan,routes)=>set(s=>({history:[{id:crypto.randomUUID(),at:new Date().toISOString(),plan,routes},...s.history].slice(0,30)})),remove:id=>set(s=>({history:s.history.filter(x=>x.id!==id)})),clear:()=>set({history:[]})}),{name:"tronton-route-lab-history",storage:createJSONStorage(()=>localStorage),skipHydration:true}));
