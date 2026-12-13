"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SURPLUS_MEALS } from "@/data/campus";
import { SubpageHeader } from "@/components/sites/swiggy/SubpageHeader";
import { SwiggyFooter } from "@/components/sites/swiggy/SwiggyFooter";

type CalendarPhase = "normal" | "mess-off" | "exam-week";
type OpsView = "restaurant" | "rider" | "pilot-kpi";

const DEMAND_BY_PHASE: Record<
  CalendarPhase,
  { label: string; ordersPerDay: number; peakWindow: string; topItems: string; prepAdvice: string }
> = {
  normal: {
    label: "Regular Academic Week",
    ordersPerDay: 420,
    peakWindow: "1:00 PM Lunch & 8:00 PM Evening",
    topItems: "Student Thali, Aloo Paratha, Masala Dosa",
    prepAdvice: "Standard batch prep; start cooking at window cutoff.",
  },
  "mess-off": {
    label: "Hostel Mess-Off Day (Sunday / Holiday)",
    ordersPerDay: 790,
    peakWindow: "12:30 PM – 2:30 PM & 8:00 PM – 10:30 PM",
    topItems: "Deluxe Thali (+88%), Chicken Dum Biryani (+74%), Chole Bhature",
    prepAdvice: "Increase thali & biryani prep by +80% before 12:35 PM & 7:35 PM cutoffs.",
  },
  "exam-week": {
    label: "Mid-Sem / End-Sem Exam Week",
    ordersPerDay: 940,
    peakWindow: "11:00 PM – 2:00 AM (Late-Night Window)",
    topItems: "Paneer Roll + Cold Coffee (+140%), Steamed Momos",
    prepAdvice: "Keep kitchen active for 11:00 PM Late-Night Window cutoff.",
  },
};

const COMMITTED_WINDOWS = [
  {
    window: "8:00 AM Breakfast Window",
    cutoff: "7:35 AM (18m left)",
    committedOrders: 11,
    prepLoad: "7 Aloo Paratha, 4 Masala Dosa",
    status: "Accepting until cutoff",
  },
  {
    window: "1:00 PM Lunch Break Window",
    cutoff: "12:35 PM (Locked)",
    committedOrders: 17,
    prepLoad: "10 Deluxe Thali, 7 Chole Bhature",
    status: "Confirmed — Cooking started",
  },
  {
    window: "8:00 PM Evening Window",
    cutoff: "7:35 PM (14m left)",
    committedOrders: 12,
    prepLoad: "6 Chicken Biryani, 4 Veg Momos, 2 Thali",
    status: "Accepting until cutoff",
  },
  {
    window: "11:00 PM Late-Night Window",
    cutoff: "10:35 PM (32m left)",
    committedOrders: 8,
    prepLoad: "5 Paneer Roll + Coffee, 3 Momos",
    status: "Accepting until cutoff",
  },
];

const RIDER_GATE_BATCHES = [
  {
    gate: "Hostel 4 & 5 Gate (Security Desk)",
    ordersInTrip: 8,
    waitSaved: "14 mins saved vs solo drops",
    instruction: "Park by security cabin; call students via pickup code board.",
  },
  {
    gate: "SAC / Academic Block Gate",
    ordersInTrip: 6,
    waitSaved: "11 mins saved vs solo drops",
    instruction: "Class-break drop at 1:00 PM; 15-min hold window at desk.",
  },
  {
    gate: "MANIT Main Gate (Staffed)",
    ordersInTrip: 4,
    waitSaved: "7 mins saved",
    instruction: "Late-night safe handoff zone; verify 4-digit pickup code.",
  },
];

export default function CampusPartnerDashboardPage() {
  const [view, setView] = useState<OpsView>("restaurant");
  const [phase, setPhase] = useState<CalendarPhase>("exam-week");
  const [surplusList, setSurplusList] = useState(SURPLUS_MEALS);
  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("129");

  const forecast = DEMAND_BY_PHASE[phase];

  const publishSurplus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSurplusList((prev) => [
      {
        id: `sur-${Date.now()}`,
        name: newTitle.trim(),
        restaurant: "Annapurna Mess & Kitchen",
        originalPrice: 260,
        surplusPrice: Number(newPrice) || 129,
        discountPct: 50,
        portionsLeft: 6,
        pickupWindow: "9:30 PM – 10:30 PM",
        image: "/sites/swiggy/food/north-indian.webp",
      },
      ...prev,
    ]);
    setNewTitle("");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f4f5]">
      <SubpageHeader />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#02060c] p-8 text-white">
          <div>
            <Link href="/campus" className="text-[13px] font-bold text-[#ff5200] hover:underline">
              ← Back to MealLoop Student View
            </Link>
            <h1 className="mt-2 text-[30px] sm:text-[36px] font-extrabold">
              Campus Operations, Rider Assistance &amp; Pilot KPIs
            </h1>
            <p className="mt-1 text-[14px] text-white/80">
              Restaurant committed-order prep before cutoff, rider gate-batching assistance, and pilot metrics.
            </p>
          </div>
          <span className="rounded-xl bg-[#ff5200] px-4 py-2 text-[13px] font-extrabold">
            Illustrative Pilot Data · MANIT Bhopal
          </span>
        </div>

        {/* View Switcher */}
        <div className="flex flex-wrap gap-3">
          {(
            [
              ["restaurant", "1. Restaurant Ops (Committed Windows)"],
              ["rider", "2. Delivery Partner View (Rider Assistance)"],
              ["pilot-kpi", "3. Pilot KPI Measurement Panel"],
            ] as [OpsView, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setView(k)}
              className={`rounded-full px-5 py-2.5 text-[14px] font-extrabold cursor-pointer ${
                view === k
                  ? "bg-[#ff5200] text-white"
                  : "border border-[rgba(2,6,12,0.15)] bg-white text-[#02060c]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {view === "restaurant" && (
          <>
            {/* B7: Committed Orders per Meal Window BEFORE Cooking */}
            <section className="rounded-3xl bg-white p-7 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[20px] font-extrabold text-[#02060c]">
                    Committed Orders per Meal Window (Before Cooking Starts)
                  </h2>
                  <p className="text-[13px] text-[#686b78]">
                    Restaurants receive consolidated prep loads at cutoff — predictable demand and less kitchen waste.
                  </p>
                </div>
                <span className="rounded-md bg-[#f0f0f5] px-2.5 py-1 text-[11px] font-bold text-[#535665]">
                  Illustrative data
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {COMMITTED_WINDOWS.map((w) => (
                  <div
                    key={w.window}
                    className="rounded-2xl border border-[rgba(2,6,12,0.1)] p-4 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-[16px] font-extrabold text-[#02060c]">{w.window}</h3>
                      <span className="rounded-full bg-[#fff5f0] px-2.5 py-0.5 text-[12px] font-extrabold text-[#ff5200]">
                        {w.committedOrders} committed
                      </span>
                    </div>
                    <p className="text-[13px] font-semibold text-[#3d4152]">
                      Prep Load: {w.prepLoad}
                    </p>
                    <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[#f0f0f5]">
                      <span className="text-[#686b78]">Cutoff: {w.cutoff}</span>
                      <span className="font-bold text-[#1ba672]">{w.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Secondary: Demand Forecaster & Surplus */}
            <section className="rounded-3xl bg-white p-7 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-[18px] font-extrabold text-[#02060c]">
                    College Calendar Demand Forecaster (Illustrative)
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["normal", "Regular Week"],
                      ["mess-off", "Mess-Off Day"],
                      ["exam-week", "Exam Week"],
                    ] as [CalendarPhase, string][]
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setPhase(k)}
                      className={`rounded-full px-4 py-1.5 text-[13px] font-extrabold cursor-pointer ${
                        phase === k
                          ? "bg-[#ff5200] text-white"
                          : "border border-[rgba(2,6,12,0.15)] text-[#02060c]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 rounded-2xl bg-[#f8f8fa] p-5 md:grid-cols-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase text-[#686b78]">Expected Volume</p>
                  <p className="mt-1 text-[24px] font-extrabold text-[#ff5200]">
                    {forecast.ordersPerDay} orders/day
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase text-[#686b78]">Peak Window</p>
                  <p className="mt-1 text-[14px] font-bold text-[#02060c]">{forecast.peakWindow}</p>
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase text-[#686b78]">High-Demand Items</p>
                  <p className="mt-1 text-[14px] font-bold text-[#02060c]">{forecast.topItems}</p>
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase text-[#686b78]">Prep Guidance</p>
                  <p className="mt-1 text-[13px] font-semibold text-[#1ba672]">{forecast.prepAdvice}</p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-[18px] font-extrabold text-[#02060c]">
                Surplus Meal Publisher (Secondary Pilot Tool)
              </h2>
              <form onSubmit={publishSurplus} className="flex flex-wrap gap-3">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. 2x Dal Makhani + 4 Roti Box"
                  className="h-11 flex-1 rounded-xl border border-[rgba(2,6,12,0.15)] px-3.5 text-[14px]"
                />
                <input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="h-11 w-24 rounded-xl border border-[rgba(2,6,12,0.15)] px-3 text-[14px] font-bold"
                />
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-[#1ba672] px-5 text-[14px] font-extrabold text-white cursor-pointer"
                >
                  + Publish
                </button>
              </form>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {surplusList.slice(0, 4).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-[rgba(2,6,12,0.08)] px-4 py-2.5 text-[13px]"
                  >
                    <span className="font-bold text-[#02060c]">{s.name}</span>
                    <span className="font-extrabold text-[#1ba672]">₹{s.surplusPrice}</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {view === "rider" && (
          /* C7: Delivery Partner Assistance View */
          <section className="rounded-3xl bg-white p-7 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[22px] font-extrabold text-[#02060c]">
                  Delivery Partner View — Gate Batching Assistance
                </h2>
                <p className="text-[13px] text-[#686b78]">
                  Designed as a rider-assistance tool: single drop-point batches reduce gate waiting time and eliminate hostel-block confusion.
                </p>
              </div>
              <span className="rounded-md bg-[#f0f0f5] px-2.5 py-1 text-[11px] font-bold text-[#535665]">
                Illustrative rider trip
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {RIDER_GATE_BATCHES.map((b) => (
                <div key={b.gate} className="rounded-2xl border border-[rgba(2,6,12,0.1)] p-5 space-y-2">
                  <span className="rounded-full bg-[#eafde8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1ba672]">
                    {b.ordersInTrip} orders in 1 trip
                  </span>
                  <h3 className="text-[16px] font-extrabold text-[#02060c]">{b.gate}</h3>
                  <p className="text-[13px] font-bold text-[#ff5200]">{b.waitSaved}</p>
                  <p className="text-[13px] text-[#535665]">{b.instruction}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {view === "pilot-kpi" && (
          /* C8: Pilot KPI Panel */
          <section className="rounded-3xl bg-white p-7 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[22px] font-extrabold text-[#02060c]">
                  Pilot Measurement View
                </h2>
                <p className="text-[13px] font-semibold text-[#ff5200]">
                  Pilot measurement view, demo values are illustrative (not live production metrics).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: "Window Fill Rate", value: "78%", note: "Target ≥10 students/window (Illustrative)" },
                { label: "Cost per Delivered Order", value: "₹18", note: "Down from ₹34 solo trip (Illustrative)" },
                { label: "Orders per Rider Trip", value: "3.2", note: "Via gate-batched drops (Illustrative)" },
                { label: "Repeat Window-Join Rate", value: "64%", note: "Weekly student retention (Illustrative)" },
                { label: "Avg Delivery Fee / Window", value: "₹9.50", note: "Tiered ₹30 → ₹15 → ₹0 (Illustrative)" },
                { label: "Collection On-Time Rate", value: "94.5%", note: "Within 15m gate hold (Illustrative)" },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-2xl border border-[rgba(2,6,12,0.1)] p-5">
                  <p className="text-[12px] font-bold uppercase tracking-wider text-[#686b78]">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-[30px] font-extrabold text-[#02060c]">{kpi.value}</p>
                  <p className="mt-1 text-[12px] font-semibold text-[#1ba672]">{kpi.note}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <SwiggyFooter />
    </div>
  );
}
