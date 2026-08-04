import { NextResponse } from "next/server";
import { demoRepo } from "@/data/repo";
import { z } from "zod";
import { ReportStatusSchema } from "@/domain/schemas";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const airport = searchParams.get("airport") as "SEA" | "ORD" | "ATL" | null;
  const status = searchParams.get("status");
  return NextResponse.json({
    reports: demoRepo.getReports({
      airport: airport ?? undefined,
      status: status as never,
    }),
  });
}

const Patch = z.object({
  id: z.string(),
  action: z.enum(["still", "resolved", "incorrect", "verify", "reject", "resolve"]),
});

export async function PATCH(req: Request) {
  const body = await req.json();
  const parsed = Patch.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { id, action } = parsed.data;
  if (action === "still" || action === "resolved" || action === "incorrect") {
    return NextResponse.json({ report: demoRepo.confirmReport(id, action === "still" ? "still" : action === "resolved" ? "resolved" : "incorrect") });
  }
  const statusMap = {
    verify: "verified",
    reject: "rejected",
    resolve: "resolved",
  } as const;
  return NextResponse.json({
    report: demoRepo.moderateReport(id, statusMap[action] as never),
  });
}

export async function POST(req: Request) {
  // reuse airport POST via redirect pattern — accept report create here too
  const body = await req.json();
  const result = demoRepo.addReport(body);
  return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
}
