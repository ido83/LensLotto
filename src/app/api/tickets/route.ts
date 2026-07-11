import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// GET /api/tickets?q=...&from=YYYY-MM-DD&to=YYYY-MM-DD
// q: either numbers ("7 23 31" -> tickets containing all of them)
//    or free text matched against tags and strategy
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Prisma.TicketWhereInput = {};

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from + "T00:00:00Z");
    if (to) where.createdAt.lte = new Date(to + "T23:59:59Z");
  }

  if (q) {
    const tokens = q.split(/[\s,]+/).filter(Boolean);
    const asNumbers = tokens.map(Number);
    if (tokens.length > 0 && asNumbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 37)) {
      where.numbers = { hasEvery: asNumbers };
    } else {
      where.OR = [
        { tags: { has: q } },
        { tags: { hasSome: tokens } },
        { strategy: { contains: q, mode: "insensitive" } },
      ];
    }
  }

  const tickets = await prisma.ticket.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return NextResponse.json({ tickets });
}

// POST /api/tickets  { numbers, strong, strategy?, tags? } -> save a manual ticket
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const numbers: number[] = Array.isArray(body.numbers) ? body.numbers.map(Number) : [];
  const strong = Number(body.strong);
  const unique = new Set(numbers);

  if (
    numbers.length !== 6 ||
    unique.size !== 6 ||
    numbers.some((n) => !Number.isInteger(n) || n < 1 || n > 37) ||
    !Number.isInteger(strong) ||
    strong < 1 ||
    strong > 7
  ) {
    return NextResponse.json(
      { error: "A ticket needs 6 unique numbers (1-37) and a strong number (1-7)" },
      { status: 400 }
    );
  }

  const ticket = await prisma.ticket.create({
    data: {
      numbers: [...numbers].sort((a, b) => a - b),
      strong,
      strategy: typeof body.strategy === "string" ? body.strategy : "manual",
      tags: Array.isArray(body.tags)
        ? body.tags.map(String).map((t: string) => t.trim()).filter(Boolean).slice(0, 10)
        : [],
    },
  });
  return NextResponse.json({ ticket }, { status: 201 });
}
