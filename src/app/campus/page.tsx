"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CAMPUS_COLLEGES,
  CAMPUS_MEALS,
  computeAllInclusivePrice,
} from "@/data/campus";
import { SubpageHeader } from "@/components/sites/swiggy/SubpageHeader";
import { SwiggyFooter } from "@/components/sites/swiggy/SwiggyFooter";
import { LocationPinIcon, StarRatingIcon } from "@/components/sites/swiggy/SwiggyIcons";

type CampusMode = "all" | "budget-150" | "mess-off" | "breakfast" | "exam-night";
type DietFilter = "all" | "veg" | "jain";

interface CampusProfileDto {
  collegeId: string;
  collegeName: string;
  hostel: string;
  gateId: string;
  gateLabel: string;
  monthlyBudget: number;
  monthlySpent: number;
  rewardPoints: number;
  rewardStreak: number;
}

interface MealWindowDto {
  id: string;
  label: string;
  time: string;
  cutoff: string;
  cutoffMinutesLeft: number;
  dropPoint: string;
  participants: number;
  baseDeliveryFee: number;
  pooledDeliveryFee: number;
  locked: boolean;
  joined: boolean;
}

interface VerifiedReviewDto {
  id: string;
  mealName: string;
  rating: number;
  comment: string;
}

interface LiveRestaurantDto {
  id: string;
  name: string;
  areaName?: string;
  avgRating?: number | string;
  costForTwo?: string;
}

interface LiveDishDto {
  id: string;
  name: string;
  price: number;
  inStock?: number;
  isVeg?: boolean;
  description?: string;
  imageUrl?: string;
}

export default function SwiggyCampusPage() {
  const [collegeId, setCollegeId] = useState("manit-bhopal");
  const [hostel, setHostel] = useState("Hostel 4");
  const [gateId, setGateId] = useState("hostel-4-gate");
  const [useBatchDrop, setUseBatchDrop] = useState(true);
  const [mode, setMode] = useState<CampusMode>("all");
  const [diet, setDiet] = useState<DietFilter>("all");
  const [budgetTarget, setBudgetTarget] = useState(150);
  const [searchQuery, setSearchQuery] = useState("");
  const [monthlyBudget, setMonthlyBudget] = useState(3000);
  const [monthlySpent, setMonthlySpent] = useState(1840);
  const [rewardPoints, setRewardPoints] = useState(140);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [windows, setWindows] = useState<MealWindowDto[]>([]);
  const [selectedWindowId, setSelectedWindowId] = useState("mw-evening");
  const [reviews, setReviews] = useState<VerifiedReviewDto[]>([]);

  const [swiggyLinked, setSwiggyLinked] = useState(false);
  const [liveAddresses, setLiveAddresses] = useState<
    { id: string; addressCategory?: string; addressLine?: string }[]
  >([]);
  const [selectedLiveAddressId, setSelectedLiveAddressId] = useState("");
  const [liveRestaurants, setLiveRestaurants] = useState<LiveRestaurantDto[]>([]);
  const [liveMenuRestaurant, setLiveMenuRestaurant] = useState<{ id: string; name: string } | null>(null);
  const [liveMenuDishes, setLiveMenuDishes] = useState<LiveDishDto[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);

  const [orderConfirmedId, setOrderConfirmedId] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  const college = useMemo(
    () => CAMPUS_COLLEGES.find((c) => c.id === collegeId) ?? CAMPUS_COLLEGES[0],
    [collegeId]
  );

  const gateOptions = useMemo(
    () => [
      ...college.gates,
      {
        id: "nearby-landmark",
        label: "Nearby Landmark (PG / Day Scholar)",
        etaOffsetMins: 5,
        note: "Landmark handoff",
      },
    ],
    [college]
  );

  const gate = useMemo(
    () => gateOptions.find((g) => g.id === gateId) ?? gateOptions[0],
    [gateOptions, gateId]
  );

  const activeWindow = useMemo(
    () => windows.find((w) => w.id === selectedWindowId) ?? windows[0],
    [windows, selectedWindowId]
  );

  const searchLiveRestaurants = useCallback(async (addressId: string, query: string) => {
    if (!addressId) return;
    setLiveLoading(true);
    setLiveMenuRestaurant(null);
    setLiveMenuDishes([]);
    try {
      const restRes = (await fetch("/api/campus/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          server: "food",
          tool: "search_restaurants",
          arguments: { addressId, query: query.trim() || "thali" },
        }),
      }).then((r) => r.json())) as {
        live?: boolean;
        data?: { restaurants?: LiveRestaurantDto[] };
      };
      if (restRes.live) {
        setLiveRestaurants((restRes.data?.restaurants ?? []).slice(0, 8));
      }
    } finally {
      setLiveLoading(false);
    }
  }, []);

  const fetchLiveMenu = async (rest: { id: string; name: string }) => {
    if (!selectedLiveAddressId) return;
    setLiveLoading(true);
    try {
      const menuRes = (await fetch("/api/campus/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          server: "food",
          tool: "get_restaurant_menu",
          arguments: { addressId: selectedLiveAddressId, restaurantId: rest.id },
        }),
      }).then((r) => r.json())) as {
        live?: boolean;
        data?: {
          categories?: {
            items?: LiveDishDto[];
            subcategories?: { items?: LiveDishDto[] }[];
          }[];
        };
      };
      if (menuRes.live) {
        const items = (menuRes.data?.categories ?? []).flatMap((c) => [
          ...(c.items ?? []),
          ...(c.subcategories ?? []).flatMap((s) => s.items ?? []),
        ]);
        setLiveMenuRestaurant(rest);
        setLiveMenuDishes(items.slice(0, 10));
      }
    } finally {
      setLiveLoading(false);
    }
  };

  useEffect(() => {
    fetch("/api/campus/profile")
      .then((r) => r.json())
      .then((d: { profile?: CampusProfileDto }) => {
        if (!d.profile) return;
        setCollegeId(d.profile.collegeId);
        setHostel(d.profile.hostel);
        setGateId(d.profile.gateId);
        setMonthlyBudget(d.profile.monthlyBudget);
        setMonthlySpent(d.profile.monthlySpent);
        setRewardPoints(d.profile.rewardPoints ?? 140);
      })
      .catch(() => {});

    fetch("/api/campus/windows")
      .then((r) => r.json())
      .then((d: { windows?: MealWindowDto[] }) => {
        if (d.windows) setWindows(d.windows);
      })
      .catch(() => {});

    fetch("/api/campus/reviews")
      .then((r) => r.json())
      .then((d: { reviews?: VerifiedReviewDto[] }) => {
        if (d.reviews) setReviews(d.reviews);
      })
      .catch(() => {});

    fetch("/api/cart")
      .then((r) => r.json())
      .then((d: { items?: { id: string; source: string; quantity: number }[] }) => {
        const map: Record<string, number> = {};
        for (const item of d.items ?? []) {
          if (item.source === "campus") map[item.id] = item.quantity;
        }
        setCart(map);
      })
      .catch(() => {});

    fetch("/api/campus/mcp")
      .then((r) => r.json())
      .then((d: { connected?: boolean; state?: string }) => {
        if (d.connected && d.state === "live") {
          setSwiggyLinked(true);
          fetch("/api/campus/mcp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ server: "food", tool: "get_addresses", arguments: {} }),
          })
            .then((r) => r.json())
            .then(
              (addrRes: {
                live?: boolean;
                data?: {
                  addresses?: { id: string; addressCategory?: string; addressLine?: string }[];
                  resolution?: { defaultAddressId?: string };
                };
              }) => {
                if (!addrRes.live) return;
                const list = addrRes.data?.addresses ?? [];
                setLiveAddresses(list);
                const defId = addrRes.data?.resolution?.defaultAddressId ?? list[0]?.id ?? "";
                setSelectedLiveAddressId(defId);
                if (defId) searchLiveRestaurants(defId, "thali");
              }
            )
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [searchLiveRestaurants]);

  const saveProfile = async (patch: Partial<CampusProfileDto>) => {
    const res = await fetch("/api/campus/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { profile?: CampusProfileDto };
    if (data.profile) setMonthlySpent(data.profile.monthlySpent);
  };

  const handleCollegeChange = (nextId: string) => {
    const nextCol = CAMPUS_COLLEGES.find((c) => c.id === nextId) ?? CAMPUS_COLLEGES[0];
    setCollegeId(nextId);
    setHostel(nextCol.hostels[0]);
    setGateId(nextCol.gates[0].id);
    saveProfile({
      collegeId: nextCol.id,
      collegeName: nextCol.name,
      hostel: nextCol.hostels[0],
      gateId: nextCol.gates[0].id,
      gateLabel: nextCol.gates[0].label,
    });
  };

  const handleJoinWindow = async (windowId: string) => {
    setSelectedWindowId(windowId);
    setUseBatchDrop(true);
    const res = await fetch("/api/campus/windows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ windowId }),
    });
    const data = (await res.json()) as { windows?: MealWindowDto[] };
    if (data.windows) setWindows(data.windows);
  };

  const handleDisconnectSwiggy = async () => {
    await fetch("/api/campus/mcp/oauth/logout", { method: "POST" });
    setSwiggyLinked(false);
    setLiveAddresses([]);
    setLiveRestaurants([]);
    setLiveMenuRestaurant(null);
    setLiveMenuDishes([]);
  };

  const activeDeliveryFee = useBatchDrop && activeWindow ? activeWindow.pooledDeliveryFee : 30;

  const allInForMeal = useCallback(
    (meal: (typeof CAMPUS_MEALS)[number]) => {
      const base = computeAllInclusivePrice(meal, useBatchDrop);
      if (!useBatchDrop) return base;
      return Math.max(0, meal.basePrice + meal.taxesAndFees + activeDeliveryFee - meal.couponSavings);
    },
    [useBatchDrop, activeDeliveryFee]
  );

  const visibleMeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAMPUS_MEALS.filter((m) => {
      if (diet === "veg" && !m.veg) return false;
      if (diet === "jain" && !m.jainFriendly) return false;
      if (allInForMeal(m) > budgetTarget && budgetTarget !== 150) return false;
      if (mode === "budget-150" && allInForMeal(m) > 150) return false;
      if (mode !== "all" && mode !== "budget-150" && !m.modes.includes(mode)) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.restaurant.toLowerCase().includes(q) &&
        !m.cuisine.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [mode, diet, budgetTarget, searchQuery, allInForMeal]);

  const updateCart = async (
    id: string,
    name: string,
    price: number,
    image: string,
    delta: number
  ) => {
    setOrderConfirmedId(null);
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + delta) }));
    await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        item: { id, source: "campus", name, price, image },
        delta,
      }),
    });
  };

  const handleCheckout = async () => {
    setPlacing(true);
    try {
      const slotLabel =
        useBatchDrop && activeWindow
          ? `${activeWindow.time} ${activeWindow.label}`
          : "Instant Gate Delivery";
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "campus",
          campusGate: `${college.name} • ${gate.label}`,
          deliverySlot: slotLabel,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        order?: { id: string; totalAmount: number };
      };
      if (res.ok && data.order) {
        setCart({});
        setOrderConfirmedId(data.order.id);
        setMonthlySpent((s) => s + data.order!.totalAmount);
        setRewardPoints((p) => p + 15);
      }
    } finally {
      setPlacing(false);
    }
  };

  const totalItems = Object.values(cart).reduce((a, b) => a + b, 0);
  const spendPct = Math.min(100, Math.round((monthlySpent / monthlyBudget) * 100));

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SubpageHeader locationLabel={`${college.name} · ${gate.label}`} />

      {/* HERO */}
      <section className="bg-[#ff5200] text-white">
        <div className="mx-auto max-w-[1120px] px-6 py-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-[32px] sm:text-[42px] font-extrabold leading-tight tracking-[-0.5px]">
                Eat smarter on campus.
              </h1>
              <p className="mt-1.5 text-[15px] text-white/90">
                Pool hostel deliveries, see upfront all-in prices, and split group orders cleanly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/campus/group?window=${selectedWindowId}`}
                className="rounded-xl bg-black px-5 py-2.5 text-[14px] font-bold text-white hover:bg-[#1a1a1a] transition-colors"
              >
                Group Order &amp; Split
              </Link>
              {swiggyLinked ? (
                <button
                  type="button"
                  onClick={handleDisconnectSwiggy}
                  className="rounded-xl bg-white/15 px-4 py-2.5 text-[13px] font-bold text-white hover:bg-white/25 cursor-pointer"
                >
                  Swiggy Linked ✓
                </button>
              ) : (
                <a
                  href="/api/campus/mcp/oauth/start"
                  className="rounded-xl border border-white/80 px-4 py-2.5 text-[13px] font-bold text-white hover:bg-white/10"
                >
                  Link Swiggy Account
                </a>
              )}
            </div>
          </div>

          {/* Location Selector */}
          <div className="mt-7 grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 text-[#02060c] shadow-lg md:grid-cols-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#686b78]">
                College
              </label>
              <select
                value={collegeId}
                onChange={(e) => handleCollegeChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[rgba(2,6,12,0.12)] bg-white px-3 py-2 text-[14px] font-bold focus:outline-none"
              >
                {CAMPUS_COLLEGES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#686b78]">
                Hostel / PG
              </label>
              <select
                value={hostel}
                onChange={(e) => {
                  setHostel(e.target.value);
                  saveProfile({ hostel: e.target.value });
                }}
                className="mt-1 w-full rounded-lg border border-[rgba(2,6,12,0.12)] bg-white px-3 py-2 text-[14px] font-bold focus:outline-none"
              >
                {college.hostels.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
                <option value="Off-Campus PG / Day Scholar">Off-Campus PG / Day Scholar</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#686b78]">
                Drop Gate
              </label>
              <select
                value={gateId}
                onChange={(e) => {
                  const g = gateOptions.find((x) => x.id === e.target.value) ?? gateOptions[0];
                  setGateId(g.id);
                  saveProfile({ gateId: g.id, gateLabel: g.label });
                }}
                className="mt-1 w-full rounded-lg border border-[rgba(2,6,12,0.12)] bg-white px-3 py-2 text-[14px] font-bold focus:outline-none"
              >
                {gateOptions.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#1ba672]">
                <LocationPinIcon className="h-3 w-3" />
                <span>Est. arrival {18 + gate.etaOffsetMins}–{25 + gate.etaOffsetMins} mins</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 py-10 space-y-12">
        {orderConfirmedId && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1ba672] bg-[#eafde8] px-6 py-4 text-[#0f8a65]">
            <p className="text-[15px] font-bold">
              Order #{orderConfirmedId} confirmed for {gate.label}
            </p>
            <Link
              href="/orders"
              className="rounded-xl bg-[#1ba672] px-4 py-2 text-[13px] font-bold text-white"
            >
              Track Order →
            </Link>
          </div>
        )}

        {/* MEAL WINDOWS */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[22px] font-extrabold tracking-[-0.4px] text-[#02060c]">
              Scheduled Meal Windows
            </h2>
            <p className="text-[13px] text-[#686b78]">
              More students joining lowers the delivery fee for everyone
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {windows.map((w) => {
              const isSelected = selectedWindowId === w.id && useBatchDrop;
              return (
                <div
                  key={w.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition-all ${
                    isSelected
                      ? "border-[#ff5200] ring-2 ring-[#ff5200]/15"
                      : "border-[rgba(2,6,12,0.1)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[20px] font-extrabold text-[#02060c]">{w.time}</span>
                      <span className="text-[12px] font-bold text-[#ff5200]">
                        {w.participants} joined
                      </span>
                    </div>
                    <p className="mt-1.5 text-[15px] font-bold text-[#02060c]">{w.label}</p>
                    <p className="mt-1 text-[13px] text-[#686b78]">
                      {w.locked ? "Preparing now" : w.cutoff}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#f0f0f5] pt-3.5">
                    <div>
                      <span className="text-[15px] font-extrabold text-[#1ba672]">
                        {w.pooledDeliveryFee === 0 ? "Free delivery" : `₹${w.pooledDeliveryFee} delivery`}
                      </span>
                    </div>
                    {!w.locked && (
                      <button
                        type="button"
                        onClick={() => handleJoinWindow(w.id)}
                        className={`rounded-xl px-3.5 py-1.5 text-[12px] font-bold cursor-pointer transition-colors ${
                          w.joined
                            ? "bg-[#1ba672] text-white"
                            : "bg-[#02060c] text-white hover:bg-[#ff5200]"
                        }`}
                      >
                        {w.joined ? "Joined ✓" : "Join"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* LIVE SWIGGY RESTAURANTS (only when user linked their Swiggy account) */}
        {swiggyLinked && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[22px] font-extrabold tracking-[-0.4px] text-[#02060c]">
                Restaurants Near Your Saved Address
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedLiveAddressId}
                  onChange={(e) => {
                    setSelectedLiveAddressId(e.target.value);
                    searchLiveRestaurants(e.target.value, searchQuery || "thali");
                  }}
                  className="h-10 max-w-[300px] rounded-xl border border-[rgba(2,6,12,0.15)] bg-white px-3 text-[13px] font-semibold"
                >
                  {liveAddresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.addressCategory ?? "Saved"} — {a.addressLine?.slice(0, 48)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={liveLoading}
                  onClick={() => searchLiveRestaurants(selectedLiveAddressId, searchQuery || "thali")}
                  className="h-10 rounded-xl bg-[#ff5200] px-4 text-[13px] font-bold text-white cursor-pointer disabled:opacity-60"
                >
                  {liveLoading ? "Loading..." : "Refresh"}
                </button>
              </div>
            </div>

            {liveRestaurants.length > 0 && (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {liveRestaurants.map((lr) => (
                  <div
                    key={lr.id}
                    className="flex flex-col justify-between rounded-2xl border border-[rgba(2,6,12,0.1)] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[12px] font-bold text-[#1ba672]">
                        <span>★ {lr.avgRating ?? "—"}</span>
                        <span>{lr.costForTwo}</span>
                      </div>
                      <p className="mt-2 text-[16px] font-extrabold text-[#02060c]">{lr.name}</p>
                      <p className="mt-0.5 text-[13px] text-[#686b78]">{lr.areaName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fetchLiveMenu({ id: lr.id, name: lr.name })}
                      className="mt-4 w-full rounded-xl border border-[#1ba672] py-2 text-[12px] font-bold text-[#1ba672] hover:bg-[#1ba672] hover:text-white transition-colors cursor-pointer"
                    >
                      View Menu
                    </button>
                  </div>
                ))}
              </div>
            )}

            {liveMenuRestaurant && liveMenuDishes.length > 0 && (
              <div className="rounded-2xl border border-[rgba(2,6,12,0.1)] bg-[#f8f8fa] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[18px] font-extrabold text-[#02060c]">
                    {liveMenuRestaurant.name} — Menu
                  </h3>
                  <button
                    type="button"
                    onClick={() => setLiveMenuRestaurant(null)}
                    className="text-[13px] font-bold text-[#686b78] hover:text-[#02060c] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {liveMenuDishes.map((dish) => (
                    <div
                      key={dish.id}
                      className="flex items-start justify-between gap-4 rounded-xl bg-white p-4 border border-[rgba(2,6,12,0.06)]"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-bold text-[#1ba672]">
                          {dish.isVeg ? "VEG" : "NON-VEG"}
                        </span>
                        <p className="mt-0.5 font-bold text-[15px] text-[#02060c]">{dish.name}</p>
                        {dish.description && (
                          <p className="mt-1 line-clamp-2 text-[12px] text-[#686b78]">{dish.description}</p>
                        )}
                        <p className="mt-1.5 text-[15px] font-extrabold text-[#02060c]">₹{dish.price}</p>
                      </div>
                      {dish.imageUrl && (
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* MEAL DISCOVERY & BUDGET FILTERS */}
        <section className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[22px] font-extrabold tracking-[-0.4px] text-[#02060c]">
              Campus Meal Picks
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {[120, 150, 180].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setBudgetTarget(amt)}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-bold cursor-pointer ${
                    budgetTarget === amt
                      ? "bg-[#02060c] text-white"
                      : "border border-[rgba(2,6,12,0.15)] bg-white text-[#02060c]"
                  }`}
                >
                  Under ₹{amt}
                </button>
              ))}
              {(["all", "veg", "jain"] as DietFilter[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiet(d)}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-bold capitalize cursor-pointer ${
                    diet === d
                      ? "bg-[#1ba672] text-white"
                      : "border border-[rgba(2,6,12,0.15)] bg-white text-[#02060c]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, restaurants, or cuisines..."
              className="h-12 flex-1 rounded-xl border border-[rgba(2,6,12,0.15)] bg-white px-4 text-[14px] font-medium focus:border-[#ff5200] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "All"],
                  ["budget-150", "Under ₹150"],
                  ["mess-off", "Mess-Off"],
                  ["breakfast", "Breakfast"],
                  ["exam-night", "Late Night"],
                ] as [CampusMode, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMode(key)}
                  className={`rounded-full px-4 py-2 text-[13px] font-bold cursor-pointer ${
                    mode === key
                      ? "bg-[#ff5200] text-white"
                      : "border border-[rgba(2,6,12,0.12)] bg-white text-[#535665]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {visibleMeals.map((meal) => {
              const allInPrice = allInForMeal(meal);
              const qty = cart[meal.id] ?? 0;
              const liveRev = reviews.find((r) =>
                r.mealName.toLowerCase().includes(meal.name.split(" ")[0].toLowerCase())
              );

              return (
                <div
                  key={meal.id}
                  className="flex flex-col justify-between rounded-2xl border border-[rgba(2,6,12,0.1)] bg-white p-6"
                >
                  <div className="flex gap-5">
                    <img
                      src={meal.image}
                      alt={meal.name}
                      className="h-24 w-24 shrink-0 rounded-2xl bg-[#f4f4f5] object-contain p-2"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[17px] font-extrabold text-[#02060c] leading-snug">
                        {meal.name}
                      </h3>
                      <p className="mt-1 text-[13px] font-medium text-[#686b78]">
                        {meal.restaurant} • {meal.portionSize}
                      </p>
                      <p className="mt-2.5 text-[13px] text-[#535665] line-clamp-2">
                        <span className="inline-flex items-center gap-1 font-bold text-[#02060c] mr-1.5">
                          <StarRatingIcon className="h-3.5 w-3.5" />
                          {liveRev ? liveRev.rating : meal.studentReview.rating}
                        </span>
                        &ldquo;{liveRev ? liveRev.comment : meal.studentReview.comment}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#f0f0f5] pt-4">
                    <div>
                      <span className="text-[20px] font-extrabold text-[#02060c]">
                        ₹{allInPrice}
                      </span>
                      <span className="ml-2 text-[12px] font-medium text-[#686b78]">
                        incl. all taxes &amp; fees
                      </span>
                    </div>

                    {qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateCart(meal.id, meal.name, allInPrice, meal.image, 1)}
                        className="rounded-xl border border-[#1ba672] px-5 py-2 text-[13px] font-extrabold text-[#1ba672] hover:bg-[#1ba672] hover:text-white transition-colors cursor-pointer"
                      >
                        ADD
                      </button>
                    ) : (
                      <div className="flex items-center gap-4 rounded-xl bg-[#1ba672] px-4 py-2 text-white font-extrabold">
                        <button
                          type="button"
                          onClick={() => updateCart(meal.id, meal.name, allInPrice, meal.image, -1)}
                          className="cursor-pointer"
                        >
                          −
                        </button>
                        <span>{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCart(meal.id, meal.name, allInPrice, meal.image, 1)}
                          className="cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* CLEAN SUMMARY FOOTER STRIP */}
        <section className="grid grid-cols-1 gap-6 rounded-2xl bg-[#f8f8fa] p-6 md:grid-cols-3">
          <div>
            <p className="text-[12px] font-bold uppercase text-[#686b78]">Monthly Food Spend</p>
            <p className="mt-1 text-[17px] font-extrabold text-[#02060c]">
              ₹{monthlySpent} / ₹{monthlyBudget} ({spendPct}%)
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#e2e2e7]">
              <div className="h-full rounded-full bg-[#1ba672]" style={{ width: `${spendPct}%` }} />
            </div>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <p className="text-[12px] font-bold uppercase text-[#ff5200]">Student Rewards</p>
              <p className="mt-1 text-[16px] font-extrabold text-[#02060c]">
                {rewardPoints} points earned
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateCart(
                  CAMPUS_MEALS[0].id,
                  CAMPUS_MEALS[0].name,
                  allInForMeal(CAMPUS_MEALS[0]),
                  CAMPUS_MEALS[0].image,
                  1
                )
              }
              className="mt-2 w-fit text-[13px] font-bold text-[#ff5200] hover:underline cursor-pointer"
            >
              Order my usual (₹{allInForMeal(CAMPUS_MEALS[0])}) →
            </button>
          </div>

          <div className="flex flex-col justify-between md:items-end">
            <div className="md:text-right">
              <p className="text-[12px] font-bold uppercase text-[#1ba672]">More on Campus</p>
              <p className="mt-1 text-[14px] font-semibold text-[#535665]">
                Dine out with friends or track orders
              </p>
            </div>
            <div className="mt-2 flex gap-4 text-[13px] font-bold">
              <Link href="/dineout?budget=600" className="text-[#1ba672] hover:underline">
                Group Dining ≤₹600
              </Link>
              <Link href="/orders" className="text-[#02060c] hover:text-[#ff5200]">
                My Orders
              </Link>
            </div>
          </div>
        </section>

        {totalItems > 0 && (
          <div className="sticky bottom-6 mx-auto flex max-w-[580px] flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#1ba672] px-6 py-4 text-white shadow-xl">
            <div>
              <p className="text-[16px] font-extrabold">
                {totalItems} {totalItems === 1 ? "item" : "items"} in cart
              </p>
              <p className="text-[12px] text-white/90">
                {gate.label} • {useBatchDrop && activeWindow ? `${activeWindow.time} ${activeWindow.label}` : "Instant"}
              </p>
            </div>
            <button
              type="button"
              disabled={placing}
              onClick={handleCheckout}
              className="rounded-xl bg-white px-5 py-2.5 text-[14px] font-extrabold text-[#1ba672] cursor-pointer disabled:opacity-70"
            >
              {placing ? "Placing..." : "Place Order →"}
            </button>
          </div>
        )}
      </main>

      <SwiggyFooter />
    </div>
  );
}
