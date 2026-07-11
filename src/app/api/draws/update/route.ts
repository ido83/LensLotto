import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchPaisDraws } from "@/lib/pais";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/draws/update -> pull the latest results from the Pais website
export async function POST(request: Request) {
  try {
    const snapshotUrl = new URL("/pais-lotto.csv", request.url).toString();
    const parsed = await fetchPaisDraws(snapshotUrl);

    const existing = await prisma.draw.findMany({ select: { drawId: true } });
    const known = new Set(existing.map((d) => d.drawId));
    const fresh = parsed.filter((d) => !known.has(d.drawId));

    if (fresh.length > 0) {
      await prisma.draw.createMany({
        data: fresh.map((d) => ({
          drawId: d.drawId,
          date: d.date,
          numbers: d.numbers,
          strong: d.strong,
        })),
        skipDuplicates: true,
      });
    }

    const latest = await prisma.draw.findFirst({
      orderBy: [{ date: "desc" }, { drawId: "desc" }],
    });
    return NextResponse.json({
      added: fresh.length,
      totalInDb: known.size + fresh.length,
      latestDraw: latest,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Could not update from pais.co.il: ${message}` },
      { status: 502 }
    );
  }
}
