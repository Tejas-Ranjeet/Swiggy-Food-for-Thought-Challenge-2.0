import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { advanceOrderTracking } from "@/lib/server/store";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const visitorId =
    cookieStore.get("swiggy_visitor")?.value ?? `vis_${crypto.randomBytes(8).toString("hex")}`;

  const body = (await req.json()) as { orderId?: string; action?: "advance" | "collect" };
  if (!body.orderId) {
    return NextResponse.json({ error: "orderId is required." }, { status: 400 });
  }

  const order = advanceOrderTracking(body.orderId, visitorId, body.action ?? "advance");
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, order });
}
