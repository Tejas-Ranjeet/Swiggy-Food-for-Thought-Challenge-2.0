![Swiggy Food for Thought Challenge 2.0 Banner](docs/assets/banner.jpg)

# Swiggy Campus: MealLoop

**Affordable meals. Smarter campus drops. Better food decisions.**

Built for the **Swiggy Food for Thought Challenge 2.0**, **Swiggy Campus: MealLoop** is a campus-specific food coordination and intelligence layer on top of Swiggy's ecosystem — connecting budget-aware meal discovery, scheduled hostel delivery windows, shared group ordering with item-wise bill splitting, and verified student dish feedback.

---

## Pitch Deck Slides

| Cover | 01 · Campus Insight |
| :---: | :---: |
| ![Cover Slide](docs/assets/slides/slide-1.png) | ![Slide 1 — Campus Insight](docs/assets/slides/slide-2.png) |

| 02 · Proposed Solution | 03 · User Journey & MCP |
| :---: | :---: |
| ![Slide 2 — Proposed Solution](docs/assets/slides/slide-3.png) | ![Slide 3 — User Journey & MCP](docs/assets/slides/slide-4.png) |

| 04 · Business Impact | 05 · Execution Plan |
| :---: | :---: |
| ![Slide 4 — Business Impact](docs/assets/slides/slide-5.png) | ![Slide 5 — Execution Plan](docs/assets/slides/slide-6.png) |

---

## The Problem

College students make disconnected decisions around affordability, hostel mess schedules, group coordination, and campus-gate delivery timing.

Key insights from our primary **57-student campus survey**:
- **75.4%** are hostel residents navigating mess schedules and gate restrictions
- **56.1%** spend up to **₹150** per meal and face sticker shock from fees on small orders (**17.5%**)
- **29.8%** breakfast & **28.1%** late-night demand when hostel mess is closed or skipped
- **24.6%** want shared group carts with transparent item-wise bill splitting
- **21.1%** specifically request verified dish-level student reviews & portion sufficiency
- **73.7%** expressed interest in a dedicated student-focused campus experience

---

## The Solution: MealLoop

MealLoop orchestrates campus demand, timing, hostel drop points, and cost sharing into one end-to-end journey:

**Discover → Join a Meal Window → Pay Your Share → Collect at Gate → Rate Dish**

### Four Core Pillars

1. **Affordable Meal Intelligence**
   - Upfront all-inclusive payable price (base menu price + taxes, fees, and coupons)
   - Natural-language AI Meal Finder (e.g., *"filling dinner under ₹150 before my study session"*)
   - Monthly campus food spend tracking and Swiggy Student Rewards integration
2. **Campus Demand Pooling**
   - Four daily **Campus Meal Windows** (*Breakfast*, *Lunch Break*, *Evening*, *Late Night*) with live cutoff countdowns
   - Tiered delivery fee drops (`₹30 → ₹15 → ₹0`) as more students join the window
   - Shared group rooms (`/campus/group`) tied to a window's cutoff and drop gate, with item-wise splitting and proportional GST
3. **Campus-Aware Fulfilment**
   - College, hostel block, and allowed drop-gate mapping (plus nearby landmark drops for PG/day scholars)
   - Mess-Off & Exam Night modes, Cold-Food Guard, late-night safety options, and realistic ETA windows
   - Live stage tracking (`Placed → Preparing → Dispatched → Arrived at Gate → Collect Now → Collected`) with pickup codes
4. **Campus Food Trust**
   - Dish-level student reviews, portion sufficiency verdicts, and packaging feedback
   - Post-delivery photo/portion rating loop that immediately updates discovery cards
   - Policy-verified AI Order Resolution (`/campus/resolve`) with human escalation

---

## Live Swiggy MCP Integration

MealLoop integrates directly with Swiggy's hosted **Food MCP** server (`https://mcp.swiggy.com/food`) using **OAuth 2.1 + PKCE** and Streamable HTTP (`Mcp-Session-Id`):
- Dynamic tool discovery via `tools/list` (`20` live Food tools)
- Live saved delivery addresses, nearby restaurant discovery, and real menu/price retrieval
- Clear separation between **Live Swiggy MCP** responses and **Illustrative data** (campus reviews, pooled window counts, pilot KPIs, and partner/rider dashboards)

---

## Key Application Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Swiggy storefront with Campus entry, All-Inclusive Price toggle, and main navigation |
| `/campus` | **MealLoop Command Centre** — Onboarding, Campus Meal Windows, AI Meal Finder, Tracking, Feedback, Rider & Pilot KPI views |
| `/campus/group` | Shared group cart tied to a Meal Window with room codes & item-wise bill splitting |
| `/campus/partner-dashboard` | Restaurant partner view — pre-cutoff committed orders, prep load, and demand forecaster |
| `/campus/resolve` | Policy-backed order issue resolution with evidence checks & human escalation |
| `/restaurants`, `/dineout`, `/instamart`, `/orders`, `/support` | Integrated Swiggy ecosystem pages |

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS v4, shadcn/ui, Lucide React
- **Protocol & Auth:** Model Context Protocol (MCP) Streamable HTTP, OAuth 2.1 + PKCE
- **Presentation:** [Swiggy_Campus_MealLoop_Pitch_Deck.pptx](docs/Swiggy_Campus_MealLoop_Pitch_Deck.pptx)

---

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables** (optional, for live Swiggy MCP OAuth; copy `.env.example` to `.env.local` if needed)
   ```bash
   cp .env.example .env.local
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000/campus](http://localhost:3000/campus) to explore the Swiggy Campus MealLoop experience.

4. **Verify lint, typecheck, and production build**
   ```bash
   npm run check
   ```
