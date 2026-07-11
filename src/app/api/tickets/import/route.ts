import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface IncomingTicket {
  numbers?: unknown;
  strong?: unknown;
  strategy?: unknown;
  tags?: unknown;
  createdAt?: unknown;
}

// POST /api/tickets/import - accepts the export format or a raw array of tickets
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const list: IncomingTicket[] = Array.isArray(body)
    ? body
    : Array.isArray(body?.tickets)
      ? body.tickets
      : [];

  if (list.length === 0) {
    return NextResponse.json(
      { error: "No tickets found. Expected an array or { tickets: [...] }" },
      { status: 400 }
    );
  }

  let imported = 0;
  let skipped = 0;
  const rows = [];

  for (const t of list.slice(0, 2000)) {
    const numbers = Array.isArray(t.numbers) ? t.numbers.map(Number) : [];
    const strong = Number(t.strong);
    const valid =
      numbers.length === 6 &&
      new Set(numbers).size === 6 &&
      numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 37) &&
      Number.isInteger(strong) &&
      strong >= 1 &&
      strong <= 7;

    if (!valid) {
      skipped++;
      continue;
    }
    const createdAt =
      typeof t.createdAt === "string" && !isNaN(Date.parse(t.createdAt))
        ? new Date(t.createdAt)
        : new Date();
    rows.push({
      numbers: [...numbers].sort((a, b) => a - b),
      strong,
      strategy: typeof t.strategy === "string" ? t.strategy : "imported",
      tags: Array.isArray(t.tags)
        ? t.tags.map(String).map((s: string) => s.trim()).filter(Boolean).slice(0, 10)
        : [],
      createdAt,
    });
    imported++;
  }

  if (rows.length > 0) await prisma.ticket.createMany({ data: rows });
  return NextResponse.json({ imported, skipped });
}
