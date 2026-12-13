import { NextResponse } from "next/server";
import { createSupportTicket, escalateSupportTicket, getSupportTickets } from "@/lib/server/store";

export async function GET() {
  return NextResponse.json({ tickets: getSupportTickets() });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action?: "create" | "escalate";
    ticketId?: string;
    orderId?: string;
    issueType?: "missing-item" | "damaged-food" | "cancellation-fee" | "late-eta";
    description?: string;
    hasPhotoEvidence?: boolean;
  };

  if (body.action === "escalate" && body.ticketId) {
    const ticket = escalateSupportTicket(body.ticketId);
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ticket });
  }

  if (!body.orderId || !body.issueType) {
    return NextResponse.json({ error: "Order ID and issue type are required." }, { status: 400 });
  }

  const ticket = createSupportTicket({
    orderId: body.orderId.trim(),
    issueType: body.issueType,
    description: body.description?.trim() || "Reported via Swiggy AI Order Resolution",
    hasPhotoEvidence: Boolean(body.hasPhotoEvidence),
  });

  return NextResponse.json({ ok: true, ticket });
}
