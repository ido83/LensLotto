import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/tickets/export?ids=a,b,c  (no ids -> export everything)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const idsParam = searchParams.get("ids");
  const ids = idsParam ? idsParam.split(",").filter(Boolean) : null;

  const tickets = await prisma.ticket.findMany({
    where: ids ? { id: { in: ids } } : undefined,
    orderBy: { createdAt: "desc" },
  });

  const payload = {
    type: "israeli-lotto-tickets",
    version: 1,
    exportedAt: new Date().toISOString(),
    count: tickets.length,
    tickets: tickets.map((t) => ({
      numbers: t.numbers,
      strong: t.strong,
      strategy: t.strategy,
      tags: t.tags,
      createdAt: t.createdAt.toISOString(),
    })),
  };

  const filename = ids ? `lotto-tickets-${tickets.length}.json` : "lotto-tickets-all.json";
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
