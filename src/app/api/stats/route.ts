import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeStats } from "@/lib/strategies";

export const dynamic = "force-dynamic";

// GET /api/stats -> number frequencies for the stats strip
export async function GET() {
  const draws = await prisma.draw.findMany({
    select: { drawId: true, numbers: true, strong: true },
  });
  if (draws.length === 0) {
    return NextResponse.json({ totalDraws: 0, hot: [], cold: [], strongHot: [] });
  }
  const stats = computeStats(draws);
  const ranked = Array.from({ length: 37 }, (_, i) => ({ n: i + 1, count: stats.freq[i + 1] }));
  const byCount = [...ranked].sort((a, b) => b.count - a.count);
  const strongRanked = Array.from({ length: 7 }, (_, i) => ({
    n: i + 1,
    count: stats.strongFreq[i + 1],
  })).sort((a, b) => b.count - a.count);

  return NextResponse.json({
    totalDraws: stats.totalDraws,
    hot: byCount.slice(0, 7),
    cold: byCount.slice(-7).reverse(),
    strongHot: strongRanked.slice(0, 3),
  });
}
