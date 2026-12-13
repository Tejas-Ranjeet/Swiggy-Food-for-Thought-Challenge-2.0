import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  addGroupCartItem,
  getOrCreateGroupCart,
  placeGroupCartOrder,
  toggleGroupMemberPaid,
} from "@/lib/server/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code") || "HOSTEL4";
  return NextResponse.json({ room: getOrCreateGroupCart(code) });
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const visitorId =
    cookieStore.get("swiggy_visitor")?.value ?? `vis_${crypto.randomBytes(8).toString("hex")}`;

  const body = (await req.json()) as {
    code?: string;
    action?: "add" | "toggle-paid" | "place-order" | "cutoff-lock";
    memberName?: string;
    restaurant?: string;
    itemName?: string;
    price?: number;
  };

  const code = body.code || "HOSTEL4";

  if (body.action === "toggle-paid" && body.memberName) {
    return NextResponse.json({ room: toggleGroupMemberPaid(code, body.memberName) });
  }
  if (body.action === "place-order") {
    return NextResponse.json({ room: placeGroupCartOrder(code, visitorId, false) });
  }
  if (body.action === "cutoff-lock") {
    return NextResponse.json({ room: placeGroupCartOrder(code, visitorId, true) });
  }
  if (body.action === "add" && body.memberName && body.itemName && typeof body.price === "number") {
    return NextResponse.json({
      room: addGroupCartItem(code, {
        memberName: body.memberName.trim(),
        restaurant: body.restaurant?.trim() || "Campus Kitchen",
        itemName: body.itemName.trim(),
        price: body.price,
        quantity: 1,
      }),
    });
  }

  return NextResponse.json({ error: "Invalid group cart action." }, { status: 400 });
}
