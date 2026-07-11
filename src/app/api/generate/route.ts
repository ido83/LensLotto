import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeStats, generateTicket, STRATEGIES, StrategyId } from "@/lib/strategies";

export const dynamic = "force-dynamic";

// POST /api/generate  { strategy, count, tags?, save? }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const strategy = (body.strategy ?? "random") as StrategyId;
  const count = Math.min(Math.max(Number(body.count) || 1, 1), 10);
  const tags: string[] = Array.isArray(body.tags)
    ? body.tags.map(String).map((t: string) => t.trim()).filter(Boolean).slice(0, 10)
    : [];

  if (!STRATEGIES.some((s) => s.id === strategy)) {
    return NextResponse.json({ error: "Unknown strategy" }, { status: 400 });
  }

  const info = STRATEGIES.find((s) => s.id === strategy)!;
  let stats = null;
  let usedHistory = false;
  if (info.needsHistory) {
    const draws = await prisma.draw.findMany({
      select: { drawId: true, numbers: true, strong: true },
    });
    if (draws.length > 0) {
      stats = computeStats(draws);
      usedHistory = true;
    }
  }

  const generated = Array.from({ length: count }, () => generateTicket(strategy, stats));

  const tickets = await prisma.$transaction(
    generated.map((g) =>
      prisma.ticket.create({
        data: { numbers: g.numbers, strong: g.strong, strategy, tags },
      })
    )
  );

  return NextResponse.json({ tickets, usedHistory });
}
