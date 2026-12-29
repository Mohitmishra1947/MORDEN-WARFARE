"use client";

import { AlertTriangle, CheckCircle2, HelpCircle, ShieldCheck } from "lucide-react";
import type { ClassificationStatus, DimensionStatus } from "@/lib/types";

export function ClassificationBadge({ status }: { status: ClassificationStatus }) {
  if (status === "CONFIRMED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/40 bg-accent/15 px-2 py-0.5 text-xs font-medium text-blue-200">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span>CONFIRMED</span>
      </span>
    );
  }

  if (status === "UNCLEAR") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-500/40 bg-charcoal-800 px-2 py-0.5 text-xs font-medium text-slate-200">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
        <span>UNCLEAR</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-500/50 bg-charcoal-950 px-2 py-0.5 text-xs font-medium text-slate-300">
      <HelpCircle className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
      <span>MISSING</span>
    </span>
  );
}

export function DimensionStatusBadge({ status }: { status: DimensionStatus }) {
  if (status === "STRONG") {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-accent/40 bg-accent/15 px-1.5 py-0.5 text-[11px] font-medium text-blue-200">
        <CheckCircle2 className="h-3 w-3 text-accent" aria-hidden="true" />
        STRONG
      </span>
    );
  }

  if (status === "PARTIAL") {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-slate-500/40 bg-charcoal-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-200">
        <AlertTriangle className="h-3 w-3 text-slate-300" aria-hidden="true" />
        PARTIAL
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded border border-dashed border-slate-500/50 bg-charcoal-950 px-1.5 py-0.5 text-[11px] font-medium text-slate-300">
      <HelpCircle className="h-3 w-3 text-slate-400" aria-hidden="true" />
      AT RISK
    </span>
  );
}

export function VerifiedQuoteTag({
  startIndex,
  endIndex,
}: {
  startIndex: number;
  endIndex: number;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[11px] text-blue-300">
      <ShieldCheck className="h-3 w-3 text-accent" aria-hidden="true" />
      Verified [{startIndex}–{endIndex}]
    </span>
  );
}
