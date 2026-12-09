import "server-only";
import { createHmac } from "node:crypto";
import { OfficePermissionError, requireOfficeActor, resolveOfficePermission } from "@/lib/office/permission-engine";
import { vidyaLumaGrowthAggregate } from "@/lib/office/vidyaluma-growth-contract";

const PATH = "/internal-integrations/kravia-office/growth/v1";
const URL = "https://apis.vidyaluma.in" + PATH;
export class OfficeGrowthError extends Error {
  constructor(public readonly status:number,message:string){super(message);this.name="OfficeGrowthError";}
}
export function makeGrowthReadHeaders(key:string,timestamp:string){
  if(!/^[a-fA-F0-9]{64}$/.test(key)||!/^\d{13}$/.test(timestamp))throw new OfficeGrowthError(503,"VidyaLuma growth bridge is not configured");
  return {"x-kravia-growth-timestamp":timestamp,"x-kravia-growth-signature":createHmac("sha256",Buffer.from(key,"hex")).update("kravia-office-growth-v1\nGET\n"+PATH+"\n"+timestamp).digest("hex"),accept:"application/json"};
}
export function parseGrowthResponse(payload:unknown,now=Date.now()){
  if(!payload||typeof payload!=="object"||!("ok" in payload)||payload.ok!==true||!("aggregate" in payload))throw new OfficeGrowthError(502,"VidyaLuma did not return confirmed growth evidence");
  const result=vidyaLumaGrowthAggregate.safeParse(payload.aggregate);
  if(!result.success||Math.abs(now-Date.parse(result.data.observedAt))>120000)throw new OfficeGrowthError(502,"VidyaLuma growth evidence is invalid or stale");
  return result.data;
}
export async function getVidyaLumaGrowthOverview(){
  let actor:Awaited<ReturnType<typeof requireOfficeActor>>;
  try{actor=await requireOfficeActor();}catch(error){if(error instanceof OfficePermissionError)throw new OfficeGrowthError(error.status,error.message);throw error;}
  if(!actor.identity.roles.some(role=>role==="OWNER"||role==="DIRECTOR"))throw new OfficeGrowthError(403,"Company executive CRM access is required");
  const decision=await resolveOfficePermission(actor.admin,actor.identity,"sales.crm.read",{type:"COMPANY"});
  if(!decision.allowed||decision.scopeType!=="COMPANY")throw new OfficeGrowthError(403,"Company-wide CRM read authority is required");
  if(process.env.CRM_OFFICE_BRIDGE_ENABLED!=="true")throw new OfficeGrowthError(503,"VidyaLuma growth bridge is disabled");
  const headers=makeGrowthReadHeaders(process.env.CRM_OFFICE_BRIDGE_SECRET||"",String(Date.now()));
  let response:Response;
  try{response=await fetch(URL,{method:"GET",headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});}catch{throw new OfficeGrowthError(503,"VidyaLuma growth data could not be retrieved");}
  if(!response.ok)throw new OfficeGrowthError(503,"VidyaLuma growth evidence is unavailable; review integration readiness");
  const payload:unknown=await response.json().catch(()=>null);
  return parseGrowthResponse(payload);
}
