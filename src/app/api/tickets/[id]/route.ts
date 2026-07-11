import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// PATCH /api/tickets/:id  { tags } -> update tags
type TicketRouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: TicketRouteContext) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.tags)) {
    return NextResponse.json({ error: "Expected { tags: string[] }" }, { status: 400 });
  }
  const tags = body.tags.map(String).map((t: string) => t.trim()).filter(Boolean).slice(0, 10);
  try {
    const ticket = await prisma.ticket.update({ where: { id }, data: { tags } });
    return NextResponse.json({ ticket });
  } catch {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
}

// DELETE /api/tickets/:id
export async function DELETE(_req: NextRequest, { params }: TicketRouteContext) {
  const { id } = await params;
  try {
    await prisma.ticket.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
}
