import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCampusProfile, saveCampusProfile } from "@/lib/server/store";

export async function GET() {
  const cookieStore = await cookies();
  const visitorId = cookieStore.get("swiggy_visitor")?.value ?? "default";
  return NextResponse.json({ profile: getCampusProfile(visitorId) });
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const existing = cookieStore.get("swiggy_visitor")?.value;
  const visitorId = existing ?? `vis_${crypto.randomBytes(8).toString("hex")}`;

  const body = (await req.json()) as Record<string, unknown>;
  const profile = saveCampusProfile(visitorId, body);
  const res = NextResponse.json({ ok: true, profile });
  if (!existing) {
    res.cookies.set("swiggy_visitor", visitorId, { path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return res;
}
