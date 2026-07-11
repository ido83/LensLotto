import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// GET /api/draws?q=...&from=...&to=...&page=0
// q: numbers ("7 23" -> draws containing all) or a draw id ("#3720" / "3720")
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const page = Math.max(0, Number(searchParams.get("page")) || 0);
  const PAGE_SIZE = 50;

  const where: Prisma.DrawWhereInput = {};

  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from + "T00:00:00Z");
    if (to) where.date.lte = new Date(to + "T23:59:59Z");
  }

  if (q) {
    if (q.startsWith("#")) {
      const id = Number(q.slice(1));
      if (Number.isInteger(id)) where.drawId = id;
    } else {
      const tokens = q.split(/[\s,]+/).filter(Boolean).map(Number);
      if (tokens.length === 1 && tokens[0] > 37 && Number.isInteger(tokens[0])) {
        where.drawId = tokens[0]; // looks like a draw id
      } else if (tokens.every((n) => Number.isInteger(n) && n >= 1 && n <= 37)) {
        where.numbers = { hasEvery: tokens };
      }
    }
  }

  const [draws, total] = await Promise.all([
    prisma.draw.findMany({
      where,
      orderBy: [{ date: "desc" }, { drawId: "desc" }],
      skip: page * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.draw.count({ where }),
  ]);

  return NextResponse.json({ draws, total, page, pageSize: PAGE_SIZE });
}
