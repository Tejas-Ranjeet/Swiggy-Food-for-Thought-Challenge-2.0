"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SubpageHeader } from "@/components/sites/swiggy/SubpageHeader";
import { SwiggyFooter } from "@/components/sites/swiggy/SwiggyFooter";

interface GroupCartItem {
  id: string;
  memberName: string;
  restaurant: string;
  itemName: string;
  price: number;
  quantity: number;
}

interface GroupCartRoom {
  code: string;
  title: string;
  collegeName: string;
  gateLabel: string;
  windowLabel?: string;
  cutoffLabel?: string;
  deliverySlot: string;
  items: GroupCartItem[];
  paidMembers: string[];
  status: "Open" | "Ordered";
  orderId?: string;
}

export default function CampusGroupCartPage() {
  const [roomCode, setRoomCode] = useState("HOSTEL4");
  const [room, setRoom] = useState<GroupCartRoom | null>(null);
  const [memberName, setMemberName] = useState("");
  const [restaurant, setRestaurant] = useState("Annapurna Mess & Kitchen");
  const [itemName, setItemName] = useState("");
  const [price, setPrice] = useState("129");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/campus/group-cart?code=${encodeURIComponent(roomCode)}`)
      .then((r) => r.json())
      .then((d: { room?: GroupCartRoom }) => {
        if (d.room) setRoom(d.room);
      })
      .catch(() => {});
  }, [roomCode]);

  const memberSplits = useMemo(() => {
    if (!room) return [];
    const byMember: Record<string, { items: GroupCartItem[]; subtotal: number }> = {};
    for (const item of room.items) {
      if (!byMember[item.memberName]) {
        byMember[item.memberName] = { items: [], subtotal: 0 };
      }
      byMember[item.memberName].items.push(item);
      byMember[item.memberName].subtotal += item.price * item.quantity;
    }
    return Object.entries(byMember).map(([name, info]) => {
      const gst = Math.round(info.subtotal * 0.05);
      const paid = room.paidMembers.includes(name);
      return {
        name,
        items: info.items,
        subtotal: info.subtotal,
        gst,
        total: info.subtotal + gst,
        paid,
        statusLabel: paid ? "Paid" : "Waiting",
      };
    });
  }, [room]);

  const waitingCount = memberSplits.filter((m) => !m.paid).length;
  const grandTotal = memberSplits.reduce((s, m) => s + m.total, 0);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !itemName.trim()) return;
    const res = await fetch("/api/campus/group-cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: roomCode,
        action: "add",
        memberName,
        restaurant,
        itemName,
        price: Number(price) || 120,
      }),
    });
    const data = (await res.json()) as { room?: GroupCartRoom };
    if (data.room) {
      setRoom(data.room);
      setItemName("");
    }
  };

  const togglePaid = async (name: string) => {
    const res = await fetch("/api/campus/group-cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: roomCode, action: "toggle-paid", memberName: name }),
    });
    const data = (await res.json()) as { room?: GroupCartRoom };
    if (data.room) setRoom(data.room);
  };

  const placeGroupOrder = async (action: "place-order" | "cutoff-lock") => {
    const res = await fetch("/api/campus/group-cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: roomCode, action }),
    });
    const data = (await res.json()) as { room?: GroupCartRoom };
    if (data.room) setRoom(data.room);
  };

  const copyShareLink = () => {
    const link = `${window.location.origin}/campus/group?code=${roomCode}`;
    navigator.clipboard?.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f4f5]">
      <SubpageHeader />

      <main className="mx-auto w-full max-w-[1080px] flex-1 px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#ff5200] p-7 text-white">
          <div>
            <Link href="/campus" className="text-[13px] font-bold text-white/85 hover:underline">
              ← Back to MealLoop Windows
            </Link>
            <h1 className="mt-2 text-[30px] font-extrabold">
              Window Group Cart &amp; Individual Cost Split
            </h1>
            <p className="mt-1 text-[14px] text-white/90">
              {room?.windowLabel ?? "8:00 PM Evening Window"} • {room?.cutoffLabel ?? "Order by 7:35 PM"} • Drop: {room?.gateLabel ?? "Hostel 4 Gate"}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-black/25 px-4 py-3">
            <div>
              <p className="text-[10px] font-bold uppercase text-white/80">Room Code</p>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="mt-0.5 w-24 rounded-lg bg-white px-2 py-1 text-center text-[14px] font-extrabold text-[#02060c] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={copyShareLink}
              className="rounded-xl bg-white px-3 py-2 text-[12px] font-extrabold text-[#ff5200] cursor-pointer"
            >
              {copied ? "Link Copied ✓" : "Share Link"}
            </button>
          </div>
        </div>

        {room?.status === "Ordered" && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1ba672] bg-[#eafde8] px-6 py-4 text-[#0f8a65]">
            <p className="font-extrabold">
              Window Locked &amp; Order #{room.orderId} Confirmed! Unpaid members were excluded at cutoff.
            </p>
            <Link href="/orders" className="rounded-xl bg-[#1ba672] px-4 py-2 text-[13px] font-extrabold text-white">
              Track &amp; Collect →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_1fr]">
          <section className="rounded-3xl bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[20px] font-extrabold text-[#02060c]">
                  {room?.title ?? "Group Cart"}
                </h2>
                <p className="text-[13px] font-semibold text-[#ff5200]">
                  {waitingCount > 0
                    ? `Waiting on ${waitingCount} member${waitingCount > 1 ? "s" : ""} before cutoff (unpaid members auto-removed at cutoff)`
                    : "All members paid! Ready for window lock."}
                </p>
              </div>
              <span className="rounded-full bg-[#eafde8] px-3 py-1 text-[12px] font-extrabold text-[#1ba672]">
                Pooled Window Delivery
              </span>
            </div>

            <div className="space-y-4">
              {memberSplits.map((m) => (
                <div
                  key={m.name}
                  className="rounded-2xl border border-[rgba(2,6,12,0.1)] p-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[16px] font-extrabold text-[#02060c]">{m.name}</h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            m.paid
                              ? "bg-[#eafde8] text-[#1ba672]"
                              : "bg-[#fff5f0] text-[#ff5200]"
                          }`}
                        >
                          {m.statusLabel}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#686b78]">
                        Added {m.items.length} item(s) • Incl. ₹{m.gst} proportional tax
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[18px] font-extrabold text-[#02060c]">₹{m.total}</span>
                      <button
                        type="button"
                        onClick={() => togglePaid(m.name)}
                        className={`rounded-full px-3 py-1 text-[12px] font-extrabold cursor-pointer ${
                          m.paid
                            ? "bg-[#1ba672] text-white"
                            : "border border-[#ff5200] text-[#ff5200]"
                        }`}
                      >
                        {m.paid ? "Paid ✓" : "Pay Share"}
                      </button>
                    </div>
                  </div>
                  <ul className="mt-2.5 space-y-1 border-t border-[#f0f0f5] pt-2 text-[13px] text-[#535665]">
                    {m.items.map((it) => (
                      <li key={it.id} className="flex justify-between">
                        <span>
                          {it.itemName} <span className="text-[#93959f]">({it.restaurant})</span>
                        </span>
                        <span className="font-semibold">₹{it.price}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9e9eb] pt-4">
              <div>
                <p className="text-[13px] font-semibold text-[#686b78]">Combined Group Total</p>
                <p className="text-[24px] font-extrabold text-[#02060c]">₹{grandTotal}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => placeGroupOrder("cutoff-lock")}
                  className="rounded-xl border border-[#02060c] px-4 py-3 text-[13px] font-extrabold text-[#02060c] hover:bg-[#f0f0f5] cursor-pointer"
                >
                  Lock at Cutoff (Drop Unpaid)
                </button>
                <button
                  type="button"
                  onClick={() => placeGroupOrder("place-order")}
                  className="rounded-xl bg-[#ff5200] px-5 py-3 text-[14px] font-extrabold text-white hover:bg-[#e64a00] cursor-pointer"
                >
                  Confirm Group Order →
                </button>
              </div>
            </div>
          </section>

          <aside className="h-fit rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-[18px] font-extrabold text-[#02060c]">
              Add Friend&apos;s Dish to Window
            </h2>
            <p className="mt-1 text-[13px] text-[#686b78]">
              Each member sees their own items and pays only their proportional share.
            </p>

            <form onSubmit={handleAddItem} className="mt-5 space-y-4">
              <div>
                <label className="text-[12px] font-bold text-[#02060c]">Friend&apos;s Name</label>
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="e.g. Sneha"
                  required
                  className="mt-1 h-11 w-full rounded-xl border border-[rgba(2,6,12,0.15)] px-3.5 text-[14px] font-medium focus:border-[#ff5200] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[12px] font-bold text-[#02060c]">Outlet</label>
                <input
                  type="text"
                  value={restaurant}
                  onChange={(e) => setRestaurant(e.target.value)}
                  required
                  className="mt-1 h-11 w-full rounded-xl border border-[rgba(2,6,12,0.15)] px-3.5 text-[14px] font-medium focus:border-[#ff5200] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[12px] font-bold text-[#02060c]">Dish / Combo</label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Masala Dosa + Filter Coffee"
                  required
                  className="mt-1 h-11 w-full rounded-xl border border-[rgba(2,6,12,0.15)] px-3.5 text-[14px] font-medium focus:border-[#ff5200] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[12px] font-bold text-[#02060c]">Price (₹)</label>
                <input
                  type="number"
                  min={20}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  className="mt-1 h-11 w-full rounded-xl border border-[rgba(2,6,12,0.15)] px-3.5 text-[14px] font-medium focus:border-[#ff5200] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-12 w-full rounded-xl bg-[#02060c] text-[14px] font-extrabold text-white hover:bg-[#ff5200] transition-colors cursor-pointer"
              >
                + Add to Window Cart
              </button>
            </form>
          </aside>
        </div>
      </main>

      <SwiggyFooter />
    </div>
  );
}
