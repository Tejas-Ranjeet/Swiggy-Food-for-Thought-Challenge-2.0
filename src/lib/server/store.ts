import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export interface UserRecord {
  id: string;
  phone: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  source: "food" | "instamart" | "campus";
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export type OrderTrackingStage =
  | "Placed"
  | "Preparing"
  | "Dispatched"
  | "Arrived at gate"
  | "Collect now"
  | "Collected";

export interface OrderRecord {
  id: string;
  sessionId: string;
  userPhone?: string;
  source: "food" | "instamart" | "campus";
  items: CartItem[];
  totalAmount: number;
  status: "Confirmed" | "Preparing" | "On the way" | "Collected";
  trackingStage: OrderTrackingStage;
  pickupCode: string;
  etaMinutes: number;
  etaWindow: string;
  etaConfidence: "High" | "Medium";
  campusGate?: string;
  deliverySlot?: string;
  createdAt: string;
}

export interface CampusProfileRecord {
  collegeId: string;
  collegeName: string;
  hostel: string;
  gateId: string;
  gateLabel: string;
  monthlyBudget: number;
  monthlySpent: number;
  rewardPoints: number;
  rewardStreak: number;
  messScheduleNote?: string;
}

export interface MealWindowRecord {
  id: string;
  label: string;
  time: string;
  cutoff: string;
  cutoffMinutesLeft: number;
  maxWaitMins: number;
  dropPoint: string;
  participants: number;
  joinedVisitors: string[];
  baseDeliveryFee: number;
  pooledDeliveryFee: number;
  locked: boolean;
}

export interface VerifiedReviewRecord {
  id: string;
  orderId: string;
  mealName: string;
  author: string;
  hostel: string;
  rating: number;
  portionVerdict: "Too small" | "Just right" | "Very filling";
  comment: string;
  photoAttached: boolean;
  createdAt: string;
}

export interface GroupCartItem {
  id: string;
  memberName: string;
  restaurant: string;
  itemName: string;
  price: number;
  quantity: number;
}

export interface GroupCartRoom {
  code: string;
  title: string;
  collegeName: string;
  gateLabel: string;
  windowId: string;
  windowLabel: string;
  cutoffLabel: string;
  deliverySlot: string;
  items: GroupCartItem[];
  paidMembers: string[];
  status: "Open" | "Ordered";
  orderId?: string;
}

export interface SupportTicketRecord {
  id: string;
  orderId: string;
  issueType: "missing-item" | "damaged-food" | "cancellation-fee" | "late-eta";
  description: string;
  hasPhotoEvidence: boolean;
  aiDecision:
    | "Eligible for refund, pending verification"
    | "Eligible for fee waiver, pending verification"
    | "Escalated to human specialist";
  refundAmount: number;
  explanation: string;
  nextStep: string;
  escalated: boolean;
  timeline: string[];
  createdAt: string;
}

export interface DineoutBookingRecord {
  id: string;
  sessionId: string;
  restaurantId: string;
  restaurantName: string;
  guests: number;
  slot: string;
  date: string;
  status: "Confirmed";
  createdAt: string;
}

interface StoreData {
  users: Record<string, UserRecord>; // keyed by phone
  sessions: Record<string, { phone: string; createdAt: string }>;
  pendingOtps: Record<string, { otp: string; mode: "login" | "signup"; name?: string; email?: string; expiresAt: number }>;
  carts: Record<string, CartItem[]>; // keyed by sessionId
  orders: OrderRecord[];
  bookings: DineoutBookingRecord[];
  campusProfiles: Record<string, CampusProfileRecord>;
  groupCarts: Record<string, GroupCartRoom>;
  supportTickets: SupportTicketRecord[];
  mealWindows: MealWindowRecord[];
  verifiedReviews: VerifiedReviewRecord[];
}

const DATA_FILE = path.join(process.cwd(), ".swiggy-local-db.json");

function readStore(): StoreData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      return {
        users: parsed.users ?? {},
        sessions: parsed.sessions ?? {},
        pendingOtps: parsed.pendingOtps ?? {},
        carts: parsed.carts ?? {},
        orders: parsed.orders ?? [],
        bookings: parsed.bookings ?? [],
        campusProfiles: parsed.campusProfiles ?? {},
        groupCarts: parsed.groupCarts ?? {},
        supportTickets: parsed.supportTickets ?? [],
        mealWindows: parsed.mealWindows ?? getDefaultMealWindows(),
        verifiedReviews: parsed.verifiedReviews ?? [],
      };
    }
  } catch {
    // fallback to empty store
  }
  return {
    users: {},
    sessions: {},
    pendingOtps: {},
    carts: {},
    orders: [],
    bookings: [],
    campusProfiles: {},
    groupCarts: {},
    supportTickets: [],
    mealWindows: getDefaultMealWindows(),
    verifiedReviews: [],
  };
}

function tieredFeeForCount(count: number): number {
  if (count >= 15) return 0;
  if (count >= 10) return 15;
  return 30;
}

function getDefaultMealWindows(): MealWindowRecord[] {
  return [
    {
      id: "mw-breakfast",
      label: "Breakfast Window",
      time: "8:00 AM",
      cutoff: "Order by 7:35 AM",
      cutoffMinutesLeft: 18,
      maxWaitMins: 25,
      dropPoint: "Hostel 4 & 5 Gate, Security Desk",
      participants: 11,
      joinedVisitors: [],
      baseDeliveryFee: 30,
      pooledDeliveryFee: 15,
      locked: false,
    },
    {
      id: "mw-lunch",
      label: "Lunch Break Window",
      time: "1:00 PM",
      cutoff: "Order by 12:35 PM",
      cutoffMinutesLeft: 22,
      maxWaitMins: 25,
      dropPoint: "SAC / Academic Block Gate",
      participants: 17,
      joinedVisitors: [],
      baseDeliveryFee: 30,
      pooledDeliveryFee: 0,
      locked: false,
    },
    {
      id: "mw-evening",
      label: "Evening Window",
      time: "8:00 PM",
      cutoff: "Order by 7:35 PM",
      cutoffMinutesLeft: 14,
      maxWaitMins: 25,
      dropPoint: "Hostel 4 & 5 Gate, Security Desk",
      participants: 12,
      joinedVisitors: [],
      baseDeliveryFee: 30,
      pooledDeliveryFee: 15,
      locked: false,
    },
    {
      id: "mw-latenight",
      label: "Late Night Window",
      time: "11:00 PM",
      cutoff: "Order by 10:35 PM",
      cutoffMinutesLeft: 32,
      maxWaitMins: 30,
      dropPoint: "Staffed Main Gate / Hostel Handoff",
      participants: 8,
      joinedVisitors: [],
      baseDeliveryFee: 30,
      pooledDeliveryFee: 30,
      locked: false,
    },
  ];
}

function writeStore(data: StoreData): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // ignore write errors in read-only environments
  }
}

export function createOtp(
  phone: string,
  mode: "login" | "signup",
  name?: string,
  email?: string
): { otp: string; existingUser: boolean } {
  const db = readStore();
  const existingUser = Boolean(db.users[phone]);
  const otp = "123456";
  db.pendingOtps[phone] = {
    otp,
    mode,
    name: name?.trim() || undefined,
    email: email?.trim() || undefined,
    expiresAt: Date.now() + 10 * 60 * 1000,
  };
  writeStore(db);
  return { otp, existingUser };
}

export function verifyOtpAndCreateSession(
  phone: string,
  otp: string
): { ok: true; sessionId: string; user: UserRecord } | { ok: false; error: string } {
  const db = readStore();
  const pending = db.pendingOtps[phone];
  if (!pending) {
    return { ok: false, error: "Please request an OTP first." };
  }
  if (Date.now() > pending.expiresAt) {
    return { ok: false, error: "OTP expired. Please request a new one." };
  }
  if (pending.otp !== otp.trim()) {
    return { ok: false, error: "Invalid OTP. Use 123456 for demo verification." };
  }

  let user = db.users[phone];
  if (!user) {
    user = {
      id: `usr_${crypto.randomBytes(4).toString("hex")}`,
      phone,
      name: pending.name || `Swiggy User (${phone.slice(-4)})`,
      email: pending.email || "",
      createdAt: new Date().toISOString(),
    };
    db.users[phone] = user;
  } else if (pending.mode === "signup" && (pending.name || pending.email)) {
    user = {
      ...user,
      name: pending.name || user.name,
      email: pending.email || user.email,
    };
    db.users[phone] = user;
  }

  delete db.pendingOtps[phone];
  const sessionId = `sess_${crypto.randomBytes(12).toString("hex")}`;
  db.sessions[sessionId] = { phone, createdAt: new Date().toISOString() };
  writeStore(db);
  return { ok: true, sessionId, user };
}

export function getUserBySession(sessionId: string | undefined): UserRecord | null {
  if (!sessionId) return null;
  const db = readStore();
  const sess = db.sessions[sessionId];
  if (!sess) return null;
  return db.users[sess.phone] ?? null;
}

export function deleteSession(sessionId: string | undefined): void {
  if (!sessionId) return;
  const db = readStore();
  delete db.sessions[sessionId];
  writeStore(db);
}

export function getCart(sessionId: string): CartItem[] {
  const db = readStore();
  return db.carts[sessionId] ?? [];
}

export function updateCartItem(
  sessionId: string,
  item: Omit<CartItem, "quantity">,
  delta: number
): CartItem[] {
  const db = readStore();
  const current = db.carts[sessionId] ?? [];
  const idx = current.findIndex((i) => i.id === item.id && i.source === item.source);
  if (idx === -1 && delta > 0) {
    current.push({ ...item, quantity: delta });
  } else if (idx !== -1) {
    const nextQty = current[idx].quantity + delta;
    if (nextQty <= 0) {
      current.splice(idx, 1);
    } else {
      current[idx].quantity = nextQty;
    }
  }
  db.carts[sessionId] = current;
  writeStore(db);
  return current;
}

export function clearCart(sessionId: string, source?: "food" | "instamart" | "campus"): CartItem[] {
  const db = readStore();
  if (!source) {
    db.carts[sessionId] = [];
  } else {
    db.carts[sessionId] = (db.carts[sessionId] ?? []).filter((i) => i.source !== source);
  }
  writeStore(db);
  return db.carts[sessionId];
}

export function createOrder(
  sessionId: string,
  source: "food" | "instamart" | "campus",
  userPhone?: string,
  options?: { campusGate?: string; deliverySlot?: string }
): OrderRecord | null {
  const db = readStore();
  const allItems = db.carts[sessionId] ?? [];
  const items = allItems.filter((i) => i.source === source);
  if (items.length === 0) return null;

  const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const etaMinutes = source === "instamart" ? 10 : source === "campus" ? 24 : 28;
  const order: OrderRecord = {
    id: `SWG${Math.floor(100000 + Math.random() * 900000)}`,
    sessionId,
    userPhone,
    source,
    items,
    totalAmount,
    status: "Confirmed",
    trackingStage: "Placed",
    pickupCode: `SWG-${Math.floor(1000 + Math.random() * 9000)}`,
    etaMinutes,
    etaWindow: `${etaMinutes - 4}–${etaMinutes + 6} mins`,
    etaConfidence: source === "campus" ? "High" : "Medium",
    campusGate: options?.campusGate,
    deliverySlot: options?.deliverySlot,
    createdAt: new Date().toISOString(),
  };

  db.orders.unshift(order);
  db.carts[sessionId] = allItems.filter((i) => i.source !== source);
  if (source === "campus") {
    const profile = db.campusProfiles[sessionId] ?? getDefaultCampusProfile();
    profile.monthlySpent += totalAmount;
    profile.rewardPoints += 15;
    db.campusProfiles[sessionId] = profile;
  }
  writeStore(db);
  return order;
}

const STAGE_SEQUENCE: OrderTrackingStage[] = [
  "Placed",
  "Preparing",
  "Dispatched",
  "Arrived at gate",
  "Collect now",
  "Collected",
];

export function advanceOrderTracking(
  orderId: string,
  sessionId: string,
  action: "advance" | "collect"
): OrderRecord | null {
  const db = readStore();
  const idx = db.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;
  const order = db.orders[idx];
  const currentStage = order.trackingStage ?? "Placed";
  const currentPos = STAGE_SEQUENCE.indexOf(currentStage);
  const nextStage: OrderTrackingStage =
    action === "collect"
      ? "Collected"
      : STAGE_SEQUENCE[Math.min(STAGE_SEQUENCE.length - 1, currentPos + 1)];

  order.trackingStage = nextStage;
  order.status = nextStage === "Collected" ? "Collected" : nextStage === "Dispatched" ? "On the way" : "Preparing";
  db.orders[idx] = order;

  if (nextStage === "Collected") {
    const profile = db.campusProfiles[sessionId] ?? getDefaultCampusProfile();
    profile.rewardPoints += 25;
    profile.rewardStreak += 1;
    db.campusProfiles[sessionId] = profile;
  }

  writeStore(db);
  return order;
}

export function getOrders(sessionId: string): OrderRecord[] {
  const db = readStore();
  return db.orders.filter((o) => o.sessionId === sessionId);
}

export function createDineoutBooking(
  sessionId: string,
  input: {
    restaurantId: string;
    restaurantName: string;
    guests: number;
    slot: string;
    date?: string;
  }
): DineoutBookingRecord {
  const db = readStore();
  const booking: DineoutBookingRecord = {
    id: `DINE${Math.floor(100000 + Math.random() * 900000)}`,
    sessionId,
    restaurantId: input.restaurantId,
    restaurantName: input.restaurantName,
    guests: input.guests,
    slot: input.slot,
    date: input.date || new Date().toISOString().slice(0, 10),
    status: "Confirmed",
    createdAt: new Date().toISOString(),
  };
  db.bookings.unshift(booking);
  writeStore(db);
  return booking;
}

export function getDineoutBookings(sessionId: string): DineoutBookingRecord[] {
  const db = readStore();
  return db.bookings.filter((b) => b.sessionId === sessionId);
}

function getDefaultCampusProfile(): CampusProfileRecord {
  return {
    collegeId: "manit-bhopal",
    collegeName: "MANIT Bhopal",
    hostel: "Hostel 4",
    gateId: "hostel-4-gate",
    gateLabel: "Hostel 4 & 5 Drop Point",
    monthlyBudget: 3000,
    monthlySpent: 1840,
    rewardPoints: 140,
    rewardStreak: 3,
  };
}

export function getCampusProfile(sessionId: string): CampusProfileRecord {
  const db = readStore();
  return db.campusProfiles[sessionId] ?? getDefaultCampusProfile();
}

export function saveCampusProfile(
  sessionId: string,
  patch: Partial<CampusProfileRecord>
): CampusProfileRecord {
  const db = readStore();
  const current = db.campusProfiles[sessionId] ?? getDefaultCampusProfile();
  const next = { ...current, ...patch };
  db.campusProfiles[sessionId] = next;
  writeStore(db);
  return next;
}

export function getOrCreateGroupCart(code: string): GroupCartRoom {
  const db = readStore();
  const cleanCode = code.toUpperCase();
  if (!db.groupCarts[cleanCode]) {
    db.groupCarts[cleanCode] = {
      code: cleanCode,
      title: "Hostel 4 Evening Window Pool",
      collegeName: "MANIT Bhopal",
      gateLabel: "Hostel 4 & 5 Gate, Security Desk",
      windowId: "mw-evening",
      windowLabel: "8:00 PM Evening Window",
      cutoffLabel: "Order by 7:35 PM",
      deliverySlot: "8:00 PM Evening Window",
      items: [
        {
          id: "gc-1",
          memberName: "Aarav",
          restaurant: "Biryani By Campus",
          itemName: "Hyderabadi Chicken Dum Biryani (Half)",
          price: 139,
          quantity: 1,
        },
        {
          id: "gc-2",
          memberName: "Riya",
          restaurant: "Night Owl Rolls & Brews",
          itemName: "Double Paneer Roll + Cold Coffee",
          price: 137,
          quantity: 1,
        },
        {
          id: "gc-3",
          memberName: "Kabir",
          restaurant: "Wok & Steam Campus",
          itemName: "8 Steamed Veg Momos",
          price: 95,
          quantity: 1,
        },
      ],
      paidMembers: ["Aarav"],
      status: "Open",
    };
    writeStore(db);
  }
  return db.groupCarts[cleanCode];
}

export function addGroupCartItem(
  code: string,
  item: Omit<GroupCartItem, "id">
): GroupCartRoom {
  const db = readStore();
  const room = getOrCreateGroupCart(code);
  room.items.push({ ...item, id: `gc_${crypto.randomBytes(3).toString("hex")}` });
  room.status = "Open";
  db.groupCarts[room.code] = room;
  writeStore(db);
  return room;
}

export function toggleGroupMemberPaid(code: string, memberName: string): GroupCartRoom {
  const db = readStore();
  const room = getOrCreateGroupCart(code);
  if (room.paidMembers.includes(memberName)) {
    room.paidMembers = room.paidMembers.filter((m) => m !== memberName);
  } else {
    room.paidMembers.push(memberName);
  }
  db.groupCarts[room.code] = room;
  writeStore(db);
  return room;
}

export function placeGroupCartOrder(code: string, sessionId: string, dropUnpaid = false): GroupCartRoom {
  const db = readStore();
  const room = getOrCreateGroupCart(code);
  if (dropUnpaid) {
    room.items = room.items.filter((i) => room.paidMembers.includes(i.memberName));
  }
  const totalAmount = room.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const orderId = `SWGGRP${Math.floor(1000 + Math.random() * 9000)}`;
  db.orders.unshift({
    id: orderId,
    sessionId,
    source: "campus",
    items: room.items.map((i) => ({
      id: i.id,
      source: "campus",
      name: `${i.itemName} (${i.memberName})`,
      price: i.price,
      quantity: i.quantity,
    })),
    totalAmount,
    status: "Confirmed",
    trackingStage: "Placed",
    pickupCode: `SWG-${Math.floor(1000 + Math.random() * 9000)}`,
    etaMinutes: 24,
    etaWindow: "20–30 mins",
    etaConfidence: "High",
    campusGate: room.gateLabel,
    deliverySlot: room.deliverySlot,
    createdAt: new Date().toISOString(),
  });
  room.status = "Ordered";
  room.orderId = orderId;
  db.groupCarts[room.code] = room;
  writeStore(db);
  return room;
}

export function createSupportTicket(input: {
  orderId: string;
  issueType: SupportTicketRecord["issueType"];
  description: string;
  hasPhotoEvidence: boolean;
}): SupportTicketRecord {
  const db = readStore();
  let aiDecision: SupportTicketRecord["aiDecision"] = "Escalated to human specialist";
  let refundAmount = 0;
  let explanation = "";
  let nextStep = "A support specialist will review your evidence within 10 minutes.";

  if (input.issueType === "missing-item") {
    if (input.hasPhotoEvidence) {
      aiDecision = "Eligible for refund, pending verification";
      refundAmount = 129;
      explanation =
        "Policy Check: Photo of sealed packaging & missing item logged against restaurant dispatch weight. Marked eligible for ₹129 refund.";
      nextStep = "Pending automated/specialist verification (typically 5–15 mins) before payout.";
    } else {
      aiDecision = "Escalated to human specialist";
      refundAmount = 75;
      explanation =
        "Missing item logged without photo evidence. Routed to specialist review for up to ₹75–₹129 adjustment.";
      nextStep = "Attach a bag photo or wait for specialist callback.";
    }
  } else if (input.issueType === "damaged-food") {
    aiDecision = input.hasPhotoEvidence
      ? "Eligible for refund, pending verification"
      : "Escalated to human specialist";
    refundAmount = input.hasPhotoEvidence ? 149 : 0;
    explanation = input.hasPhotoEvidence
      ? "Spill/tamper evidence attached. Policy indicates full ₹149 refund eligibility pending verification."
      : "Damaged food claim queued for specialist review. Adding photo evidence speeds up verification.";
    nextStep = input.hasPhotoEvidence
      ? "Verification queued; credit settles to source upon confirmation."
      : "Upload photo evidence or chat with a human specialist.";
  } else if (input.issueType === "cancellation-fee") {
    aiDecision = "Eligible for fee waiver, pending verification";
    refundAmount = 65;
    explanation =
      "Policy Check: Cancellation occurred before kitchen preparation started. Marked eligible for ₹65 cancellation fee waiver.";
    nextStep = "Fee waiver verification pending final kitchen timestamp check.";
  } else {
    aiDecision = "Eligible for refund, pending verification";
    refundAmount = 50;
    explanation =
      "Gate ETA exceeded promised window by >12 mins. Marked eligible for ₹50 delay credit pending GPS timestamp check.";
    nextStep = "GPS gate-arrival log under verification.";
  }

  const ticket: SupportTicketRecord = {
    id: `TKT${Math.floor(100000 + Math.random() * 900000)}`,
    orderId: input.orderId,
    issueType: input.issueType,
    description: input.description,
    hasPhotoEvidence: input.hasPhotoEvidence,
    aiDecision,
    refundAmount,
    explanation,
    nextStep,
    escalated: aiDecision === "Escalated to human specialist",
    timeline: [
      "Issue logged & order record fetched",
      input.hasPhotoEvidence ? "Photo evidence attached & checked" : "No photo attached",
      `Policy assessment: ${aiDecision}`,
    ],
    createdAt: new Date().toISOString(),
  };
  db.supportTickets.unshift(ticket);
  writeStore(db);
  return ticket;
}

export function escalateSupportTicket(ticketId: string): SupportTicketRecord | null {
  const db = readStore();
  const idx = db.supportTickets.findIndex((t) => t.id === ticketId);
  if (idx === -1) return null;
  const t = db.supportTickets[idx];
  t.escalated = true;
  t.aiDecision = "Escalated to human specialist";
  t.nextStep = "Assigned to human support queue with full order & photo evidence summary.";
  if (!t.timeline.includes("Escalated to human specialist")) {
    t.timeline.push("Escalated to human specialist");
  }
  db.supportTickets[idx] = t;
  writeStore(db);
  return t;
}

export function getSupportTickets(): SupportTicketRecord[] {
  const db = readStore();
  return db.supportTickets;
}

export function getMealWindows(visitorId: string) {
  const db = readStore();
  const list = db.mealWindows.length > 0 ? db.mealWindows : getDefaultMealWindows();
  return list.map((w) => ({
    ...w,
    joined: w.joinedVisitors.includes(visitorId),
  }));
}

export function toggleMealWindowJoin(windowId: string, visitorId: string) {
  const db = readStore();
  if (db.mealWindows.length === 0) {
    db.mealWindows = getDefaultMealWindows();
  }
  db.mealWindows = db.mealWindows.map((w) => {
    if (w.id !== windowId || w.locked) return w;
    const isJoined = w.joinedVisitors.includes(visitorId);
    const nextJoined = isJoined
      ? w.joinedVisitors.filter((v) => v !== visitorId)
      : [...w.joinedVisitors, visitorId];
    const nextCount = isJoined ? Math.max(0, w.participants - 1) : w.participants + 1;
    return {
      ...w,
      participants: nextCount,
      joinedVisitors: nextJoined,
      pooledDeliveryFee: tieredFeeForCount(nextCount),
    };
  });
  writeStore(db);
  return getMealWindows(visitorId);
}

export function simulateFillMealWindow(windowId: string, visitorId: string) {
  const db = readStore();
  if (db.mealWindows.length === 0) {
    db.mealWindows = getDefaultMealWindows();
  }
  db.mealWindows = db.mealWindows.map((w) => {
    if (w.id !== windowId) return w;
    const nextCount = w.participants < 15 ? 16 : w.participants + 2;
    return {
      ...w,
      participants: nextCount,
      pooledDeliveryFee: tieredFeeForCount(nextCount),
    };
  });
  writeStore(db);
  return getMealWindows(visitorId);
}

export function lockMealWindow(windowId: string, visitorId: string) {
  const db = readStore();
  if (db.mealWindows.length === 0) {
    db.mealWindows = getDefaultMealWindows();
  }
  db.mealWindows = db.mealWindows.map((w) =>
    w.id === windowId ? { ...w, locked: !w.locked, cutoffMinutesLeft: w.locked ? 14 : 0 } : w
  );
  writeStore(db);
  return getMealWindows(visitorId);
}

export function resetCampusDemoData(visitorId: string) {
  const db = readStore();
  db.mealWindows = getDefaultMealWindows();
  db.campusProfiles[visitorId] = getDefaultCampusProfile();
  db.carts[visitorId] = (db.carts[visitorId] ?? []).filter((i) => i.source !== "campus");
  delete db.groupCarts["HOSTEL4"];
  writeStore(db);
  return getMealWindows(visitorId);
}

export function getVerifiedReviews(): VerifiedReviewRecord[] {
  const db = readStore();
  return db.verifiedReviews;
}

export function addVerifiedReview(
  input: Omit<VerifiedReviewRecord, "id" | "createdAt">
): VerifiedReviewRecord {
  const db = readStore();
  const review: VerifiedReviewRecord = {
    ...input,
    id: `REV${Math.floor(10000 + Math.random() * 90000)}`,
    createdAt: new Date().toISOString(),
  };
  db.verifiedReviews.unshift(review);
  writeStore(db);
  return review;
}
