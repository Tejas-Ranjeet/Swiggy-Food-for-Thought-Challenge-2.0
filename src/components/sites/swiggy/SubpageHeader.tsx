"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AuthUser, LoginDrawer } from "./LoginDrawer";
import { SwiggyMarkOrange, SearchIcon, OrangeChevronDownIcon } from "./SwiggyIcons";

interface SubpageHeaderProps {
  activeSection?: "restaurants" | "instamart" | "dineout" | "corporate" | "support" | "search" | "orders";
  locationLabel?: string;
}

export function SubpageHeader({
  activeSection,
  locationLabel = "Bangalore, Karnataka, India",
}: SubpageHeaderProps) {
  const [loginOpen, setLoginOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d: { user?: AuthUser | null }) => {
        if (d.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    setUser(null);
    setMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-20 bg-white shadow-[0_15px_40px_-20px_rgba(40,44,63,0.15)]">
        <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-5 sm:gap-8">
            <Link href="/" className="flex items-center gap-2 shrink-0 transition-transform hover:scale-105">
              <SwiggyMarkOrange className="h-10 w-10" />
            </Link>

            <div className="hidden sm:flex items-center gap-2 text-[14px]">
              <span className="font-bold text-[#02060c] border-b-2 border-[#02060c] pb-0.5">
                Other
              </span>
              <span className="max-w-[200px] truncate font-medium text-[#686b78]">
                {locationLabel}
              </span>
              <OrangeChevronDownIcon className="h-3.5 w-3.5" />
            </div>
          </div>

          <nav className="flex items-center gap-4 sm:gap-7 text-[15px] font-semibold text-[#3d4152]">
            <Link
              href="/search"
              className={`inline-flex items-center gap-1.5 hover:text-[#ff5200] ${
                activeSection === "search" ? "text-[#ff5200]" : ""
              }`}
            >
              <SearchIcon className="h-4 w-4" color="currentColor" />
              <span>Search</span>
            </Link>
            <Link
              href="/restaurants"
              className={`hidden sm:inline-flex items-center gap-1.5 hover:text-[#ff5200] ${
                activeSection === "restaurants" ? "text-[#ff5200]" : ""
              }`}
            >
              Restaurants
            </Link>
            <Link
              href="/instamart"
              className={`hidden sm:inline-flex items-center gap-1.5 hover:text-[#ff5200] ${
                activeSection === "instamart" ? "text-[#ff5200]" : ""
              }`}
            >
              Instamart
            </Link>
            <Link
              href="/campus"
              className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#fff5f0] px-3 py-1 text-[13px] font-extrabold text-[#ff5200] hover:bg-[#ffe8dc]"
            >
              Campus
            </Link>
            <Link
              href="/dineout"
              className={`hidden md:inline-flex items-center gap-1.5 hover:text-[#ff5200] ${
                activeSection === "dineout" ? "text-[#ff5200]" : ""
              }`}
            >
              Dineout
            </Link>
            <Link
              href="/orders"
              className={`hidden lg:inline-flex items-center gap-1.5 hover:text-[#ff5200] ${
                activeSection === "orders" ? "text-[#ff5200]" : ""
              }`}
            >
              Orders
            </Link>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[rgba(2,6,12,0.15)] px-3.5 py-2 text-[14px] font-bold text-[#02060c] hover:border-[#ff5200] cursor-pointer"
                >
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <OrangeChevronDownIcon className="h-3 w-3" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl border border-[rgba(2,6,12,0.1)] bg-white p-1.5 shadow-xl">
                    <Link
                      href="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-[14px] font-semibold text-[#02060c] hover:bg-[#f0f0f5]"
                    >
                      Orders &amp; Bookings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-[14px] font-semibold text-[#e43b4f] hover:bg-[#fff5f5] cursor-pointer"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="rounded-lg bg-[#02060c] px-4 py-2 text-[14px] font-bold text-white hover:bg-[#ff5200] transition-colors cursor-pointer"
              >
                Sign in
              </button>
            )}
          </nav>
        </div>
      </header>

      <LoginDrawer
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onAuthSuccess={(u) => setUser(u)}
      />
    </>
  );
}
