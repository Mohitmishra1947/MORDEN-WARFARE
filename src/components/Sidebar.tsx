"use client";

import { useState } from "react";
import {
  BookmarkCheck,
  FilePlus2,
  LayoutDashboard,
  Menu,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import type { NavSection } from "@/lib/types";

interface SidebarProps {
  activeNav: NavSection;
  onNavigate: (nav: NavSection) => void;
  savedCount: number;
  onClearSession: () => void;
}

export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/40 bg-accent/10 text-accent">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="stroke-current"
        >
          <path
            d="M12 2L4 5.5V11.5C4 16.7 7.4 21.4 12 22.8C16.6 21.4 20 16.7 20 11.5V5.5L12 2Z"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 12L11 14.5L15.8 9.5"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold tracking-wider text-slate-100">
          MORDEN WARFARE
        </div>
        <div className="text-[11px] text-slate-400">Zero-Assumption Contract</div>
      </div>
    </div>
  );
}

export function Sidebar({
  activeNav,
  onNavigate,
  savedCount,
  onClearSession,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "analyze", label: "New Analysis", icon: FilePlus2 },
    {
      id: "saved",
      label: "Saved Briefs",
      icon: BookmarkCheck,
      badge: savedCount > 0 ? savedCount : undefined,
    },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <BrandLogo />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-charcoal-800 hover:text-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "border border-accent/30 bg-accent/15 text-slate-50"
                    : "border border-transparent text-slate-400 hover:bg-charcoal-800/80 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${active ? "text-accent" : "text-slate-400"}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-charcoal-700 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-charcoal-700 pt-4">
        <div className="rounded-lg border border-charcoal-700 bg-charcoal-900/70 p-3 text-xs text-slate-400">
          <p className="font-medium text-slate-300">Local-Only Storage</p>
          <p className="mt-1 leading-relaxed">
            No account needed. Drafts remain in your browser&apos;s localStorage.
          </p>
        </div>

        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="mw-interactive flex w-full items-center gap-2 rounded-lg border border-charcoal-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-accent/50 hover:bg-charcoal-800 hover:text-slate-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Session</span>
          </button>
        ) : (
          <div className="rounded-lg border border-accent/40 bg-accent/10 p-2.5 text-xs">
            <p className="text-slate-100">Delete all drafts &amp; saved briefs?</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearSession();
                  setConfirmClear(false);
                  setMobileOpen(false);
                }}
                className="mw-interactive flex-1 rounded bg-accent px-2 py-1 font-medium text-white hover:bg-accent-hover"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="mw-interactive flex-1 rounded border border-charcoal-600 bg-charcoal-800 px-2 py-1 text-slate-300 hover:bg-charcoal-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-charcoal-700 bg-charcoal-900/95 px-4 py-3 backdrop-blur lg:hidden">
        <BrandLogo />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg border border-charcoal-700 bg-charcoal-800 p-2 text-slate-200 hover:bg-charcoal-700"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 border-r border-charcoal-700 bg-charcoal-900">
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-charcoal-700 bg-charcoal-900 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>
    </>
  );
}
