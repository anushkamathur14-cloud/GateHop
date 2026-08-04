import { NextResponse } from "next/server";
import { demoRepo } from "@/data/repo";
import { z } from "zod";

export async function GET() {
  return NextResponse.json({
    privacyBlurb:
      "GateHop can use your airport zone to recommend routes and nearby places. Your precise location is not shared with retailers.",
    collected: [
      "Airport / terminal / zone (not precise GPS trails)",
      "Flight and gate you enter",
      "Optional preferences (dietary, accessibility)",
      "Community reports you submit",
      "Aggregated sponsored interaction events",
    ],
    retailersSee: [
      "Aggregated zone-level campaign metrics only",
      "Never exact coordinates",
      "Never your name or email from traveler sessions",
      "Never movement trails",
    ],
    retention: "Session identifiers are temporary. Precise browser coordinates are not retained.",
  });
}

const Body = z.object({
  action: z.enum(["opt_out_personalized", "delete_my_data", "set_preferences"]),
  userId: z.string().default("guest"),
  preferences: z
    .object({
      dietary: z.array(z.string()).optional(),
      accessibilityNeeds: z.boolean().optional(),
      personalizedSponsoredDisabled: z.boolean().optional(),
    })
    .optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  if (parsed.data.action === "delete_my_data") {
    demoRepo.requestDataDeletion(parsed.data.userId);
    return NextResponse.json({ ok: true, message: "Deletion requested. Demo mode clears local preferences." });
  }
  if (parsed.data.action === "opt_out_personalized") {
    demoRepo.setPreferences(parsed.data.userId, { personalizedSponsoredDisabled: true });
    return NextResponse.json({ ok: true });
  }
  demoRepo.setPreferences(parsed.data.userId, parsed.data.preferences ?? {});
  return NextResponse.json({ ok: true, preferences: demoRepo.getPreferences(parsed.data.userId) });
}
