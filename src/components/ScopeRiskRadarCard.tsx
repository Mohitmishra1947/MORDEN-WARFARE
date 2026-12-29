"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Info, Radar } from "lucide-react";
import type { ScopeRiskRadar } from "@/lib/types";
import { DimensionStatusBadge } from "./StatusBadge";

interface ScopeRiskRadarCardProps {
  radar: ScopeRiskRadar;
}

export function ScopeRiskRadarCard({ radar }: ScopeRiskRadarCardProps) {
  const [showFormula, setShowFormula] = useState(false);

  const riskBadgeStyle =
    radar.riskLevel === "LOW"
      ? "border-accent/40 bg-accent/15 text-blue-200"
      : radar.riskLevel === "MODERATE"
        ? "border-slate-500/40 bg-charcoal-800 text-slate-200"
        : "border-dashed border-slate-500/60 bg-charcoal-950 text-slate-300";

  const cx = 110;
  const cy = 110;
  const radius = 78;
  const count = radar.dimensions.length;

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const dataPolygonPoints = radar.dimensions
    .map((dim, idx) => {
      const ratio = dim.maxScore > 0 ? dim.score / dim.maxScore : 0;
      const pt = getPoint(idx, Math.max(0.06, ratio));
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <section
      aria-label="Scope Risk Radar"
      className="mw-reveal mw-stagger-1 rounded-2xl border border-charcoal-700 bg-charcoal-900 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-charcoal-700 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-accent" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              Readiness Telemetry
            </span>
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-50">
            Scope Risk Radar
          </h2>
          <p className="text-xs text-slate-400">
            Deterministic readiness evaluation across 6 scoping dimensions
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-mono text-3xl font-bold tabular-nums text-slate-50">
              {radar.overallScore}
              <span className="text-sm font-normal text-slate-400"> / 100</span>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              Readiness Score
            </div>
          </div>
          <span
            className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${riskBadgeStyle}`}
          >
            {radar.riskLevel} RISK
          </span>
        </div>
      </div>

      {/* 12-Column Inner Grid */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-xl border border-charcoal-700/80 bg-charcoal-950/60 p-4 lg:col-span-4">
          <svg
            viewBox="0 0 220 220"
            className="h-52 w-52"
            role="img"
            aria-label={`Scope Risk Radar chart showing overall score ${radar.overallScore} out of 100`}
          >
            {[0.25, 0.5, 0.75, 1].map((ring) => {
              const pts = radar.dimensions
                .map((_, idx) => {
                  const pt = getPoint(idx, ring);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={ring}
                  points={pts}
                  fill="none"
                  stroke="#262D3A"
                  strokeWidth="1"
                />
              );
            })}

            {radar.dimensions.map((_, idx) => {
              const outer = getPoint(idx, 1);
              return (
                <line
                  key={idx}
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="#262D3A"
                  strokeWidth="1"
                />
              );
            })}

            <polygon
              points={dataPolygonPoints}
              fill="rgba(59, 130, 246, 0.2)"
              stroke="#3B82F6"
              strokeWidth="2"
            />

            {radar.dimensions.map((dim, idx) => {
              const labelPt = getPoint(idx, 1.22);
              const shortLabel =
                dim.label === "Content & Assets"
                  ? "Assets"
                  : dim.label === "Definition of Done"
                    ? "DoD"
                    : dim.label;
              return (
                <text
                  key={dim.key}
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#94A3B8"
                  fontSize="9"
                  fontWeight="500"
                >
                  {shortLabel}
                </text>
              );
            })}
          </svg>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Zero-assumption scoring: unverified assumptions score 0.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
          {radar.dimensions.map((dim, idx) => {
            const pct = dim.maxScore > 0 ? Math.round((dim.score / dim.maxScore) * 100) : 0;
            const staggerClass = `mw-stagger-${Math.min(6, idx + 1)}`;
            const barClass =
              dim.status === "STRONG"
                ? "bg-accent"
                : dim.status === "PARTIAL"
                  ? "bg-accent/65"
                  : "bg-slate-600";

            return (
              <div
                key={dim.key}
                className={`mw-reveal ${staggerClass} flex flex-col justify-between rounded-xl border border-charcoal-700 bg-charcoal-850 p-3.5 transition-colors hover:border-charcoal-600`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-100">
                      {dim.label}
                    </span>
                    <DimensionStatusBadge status={dim.status} />
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-charcoal-700">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-300">
                      {dim.score}/{dim.maxScore}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-300">{dim.missingSummary}</p>
                </div>

                <p className="mt-2 border-t border-charcoal-700/70 pt-2 text-[11px] leading-relaxed text-slate-400">
                  <span className="font-medium text-slate-300">Why it matters: </span>
                  {dim.whyItMatters}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 border-t border-charcoal-700 pt-3">
        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="mw-interactive inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
        >
          <Info className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>How this score is calculated</span>
          {showFormula ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showFormula && (
          <p className="mw-reveal mt-2 rounded-lg border border-charcoal-700 bg-charcoal-950/70 p-3 text-xs leading-relaxed text-slate-300">
            {radar.formulaExplanation}
          </p>
        )}
      </div>
    </section>
  );
}
