import { NextResponse } from "next/server";
import { getVidyaLumaGrowthOverview, OfficeGrowthError } from "@/lib/office/vidyaluma-growth-server";

export async function GET(){
  const headers={"Cache-Control":"private, no-store"};
  try{return NextResponse.json({aggregate:await getVidyaLumaGrowthOverview()},{headers});}
  catch(error){return NextResponse.json({detail:error instanceof OfficeGrowthError?error.message:"Growth evidence is unavailable"},{status:error instanceof OfficeGrowthError?error.status:503,headers});}
}
