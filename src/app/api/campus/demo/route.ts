import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { lockMealWindow, resetCampusDemoData, simulateFillMealWindow } from "@/lib/server/store";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const visitorId =
    cookieStore.get("swiggy_visitor")?.value ?? `vis_${crypto.randomBytes(8).toString("hex")}`;

  const body = (await req.json()) as {
    action?: "simulate-fill" | "lock-window" | "reset-demo";
    windowId?: string;
  };

  if (body.action === "simulate-fill") {
    const windows = simulateFillMealWindow(body.windowId || "mw-evening", visitorId);
    return NextResponse.json({ ok: true, windows });
  }

  if (body.action === "lock-window") {
    const windows = lockMealWindow(body.windowId || "mw-evening", visitorId);
    return NextResponse.json({ ok: true, windows });
  }

  if (body.action === "reset-demo") {
    const windows = resetCampusDemoData(visitorId);
    return NextResponse.json({ ok: true, windows });
  }

  return NextResponse.json({ error: "Unknown demo action." }, { status: 400 });
}
