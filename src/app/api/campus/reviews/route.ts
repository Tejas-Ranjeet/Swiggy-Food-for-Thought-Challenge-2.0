import { NextResponse } from "next/server";
import { addVerifiedReview, getVerifiedReviews } from "@/lib/server/store";

export async function GET() {
  return NextResponse.json({ reviews: getVerifiedReviews() });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    orderId?: string;
    mealName?: string;
    author?: string;
    hostel?: string;
    rating?: number;
    portionVerdict?: "Too small" | "Just right" | "Very filling";
    comment?: string;
    photoAttached?: boolean;
  };
  if (!body.orderId || !body.mealName || !body.comment) {
    return NextResponse.json(
      { error: "orderId, mealName, and comment are required." },
      { status: 400 }
    );
  }
  const review = addVerifiedReview({
    orderId: body.orderId,
    mealName: body.mealName,
    author: body.author?.trim() || "Verified Student",
    hostel: body.hostel?.trim() || "Hostel 4",
    rating: Number(body.rating) || 5,
    portionVerdict: body.portionVerdict ?? "Very filling",
    comment: body.comment.trim(),
    photoAttached: Boolean(body.photoAttached),
  });
  return NextResponse.json({ ok: true, review });
}
