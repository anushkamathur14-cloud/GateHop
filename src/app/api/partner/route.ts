import { NextResponse } from "next/server";
import { demoRepo } from "@/data/repo";
import { z } from "zod";
import { CampaignSchema, MerchantLocationSchema } from "@/domain/schemas";

export async function GET() {
  return NextResponse.json({
    campaigns: demoRepo.getCampaigns(),
    locations: demoRepo.getMerchantLocations(),
    analytics: demoRepo.getAnalytics(),
    isDemo: true,
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  if (body.type === "campaign") {
    const parsed = CampaignSchema.safeParse(body.campaign);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    return NextResponse.json({ campaign: demoRepo.upsertCampaign(parsed.data) });
  }
  if (body.type === "location") {
    const parsed = MerchantLocationSchema.safeParse(body.location);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    return NextResponse.json({ location: demoRepo.upsertMerchantLocation(parsed.data) });
  }
  return NextResponse.json({ error: "Unknown type" }, { status: 400 });
}
