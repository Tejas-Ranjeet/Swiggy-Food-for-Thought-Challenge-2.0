import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearCart, getCart, updateCartItem } from "@/lib/server/store";

async function getOrCreateVisitorId(): Promise<{ id: string; isNew: boolean }> {
  const cookieStore = await cookies();
  const existing = cookieStore.get("swiggy_visitor")?.value;
  if (existing) return { id: existing, isNew: false };
  return { id: `vis_${crypto.randomBytes(8).toString("hex")}`, isNew: true };
}

export async function GET() {
  const { id, isNew } = await getOrCreateVisitorId();
  const items = getCart(id);
  const res = NextResponse.json({ items });
  if (isNew) {
    res.cookies.set("swiggy_visitor", id, { path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return res;
}

export async function POST(req: Request) {
  const { id, isNew } = await getOrCreateVisitorId();
  const body = (await req.json()) as {
    item?: { id: string; source: "food" | "instamart" | "campus"; name: string; price: number; image?: string };
    delta?: number;
  };
  if (!body.item || typeof body.delta !== "number") {
    return NextResponse.json({ error: "Invalid cart update." }, { status: 400 });
  }
  const items = updateCartItem(id, body.item, body.delta);
  const res = NextResponse.json({ items });
  if (isNew) {
    res.cookies.set("swiggy_visitor", id, { path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return res;
}

export async function DELETE(req: Request) {
  const { id } = await getOrCreateVisitorId();
  const url = new URL(req.url);
  const source = url.searchParams.get("source") as "food" | "instamart" | "campus" | null;
  const items = clearCart(id, source ?? undefined);
  return NextResponse.json({ items });
}
