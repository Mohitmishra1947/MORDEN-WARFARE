"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, Lock, Radar, ShieldCheck } from "lucide-react";
import type { ProjectSession } from "@/lib/types";

interface WebGLHeroProps {
  scrollProgress: number;
  scrollY: number;
  activeSession: ProjectSession | null;
  totalAnalyzed: number;
  onFocusEditor: () => void;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Subtle tactical topographic grid & contour field in charcoal + single electric blue accent (#3B82F6)
const FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_scroll;
  uniform vec2 u_mouse;

  float waveField(vec2 p, float t) {
    float w1 = sin(p.x * 2.4 + t * 0.35) * cos(p.y * 2.1 - t * 0.25);
    float w2 = sin((p.x + p.y) * 3.1 - t * 0.2) * 0.5;
    return (w1 + w2) * 0.5;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 p = (uv - 0.5) * aspect * 2.2;

    // Scroll-linked horizon drift + gentle mouse parallax
    p.y += u_scroll * 0.85;
    p += (u_mouse - 0.5) * 0.18;

    // Architectural 12-column-inspired subtle grid lines
    vec2 gridUv = uv * vec2(12.0, 6.0);
    vec2 gridDist = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);
    float gridLine = 1.0 - min(min(gridDist.x, gridDist.y), 1.0);

    // Topographic contour lines
    float field = waveField(p, u_time);
    float contour = abs(fract(field * 4.0) - 0.5) / fwidth(field * 4.0);
    float contourLine = 1.0 - min(contour, 1.0);

    // Radial falloff centered toward the right side of the hero
    float focusMask = smoothstep(1.35, 0.15, length((uv - vec2(0.72, 0.48)) * aspect));

    vec3 bg = vec3(0.043, 0.051, 0.063);       // #0B0D10 charcoal
    vec3 accent = vec3(0.231, 0.510, 0.965);   // #3B82F6 single electric blue accent

    vec3 color = bg;
    color += accent * gridLine * 0.045;
    color += accent * contourLine * 0.16 * focusMask;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function WebGLHero({
  scrollProgress,
  scrollY,
  activeSession,
  totalAnalyzed,
  onFocusEditor,
}: WebGLHeroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const scrollRef = useRef<number>(scrollProgress);
  const [webglActive, setWebglActive] = useState(false);

  scrollRef.current = scrollProgress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: false,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      gl = null;
    }

    if (!gl) {
      setWebglActive(false);
      return;
    }

    // Standard WebGL1 requires OES_standard_derivatives for fwidth()
    const ext = gl.getExtension("OES_standard_derivatives");
    const fragSource = ext
      ? `#extension GL_OES_standard_derivatives : enable\n${FRAGMENT_SHADER}`
      : `
        precision mediump float;
        uniform vec2 u_resolution;
        uniform float u_time;
        uniform float u_scroll;
        uniform vec2 u_mouse;
        void main() {
          vec2 uv = gl_FragCoord.xy / u_resolution.xy;
          float wave = sin(uv.x * 10.0 + u_time * 0.4) * cos(uv.y * 8.0 + u_scroll * 2.0);
          float band = smoothstep(0.92, 0.99, abs(wave));
          vec3 bg = vec3(0.043, 0.051, 0.063);
          vec3 accent = vec3(0.231, 0.510, 0.965);
          gl_FragColor = vec4(bg + accent * band * 0.14, 1.0);
        }
      `;

    const compileShader = (type: number, source: string): WebGLShader | null => {
      if (!gl) return null;
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vert = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compileShader(gl.FRAGMENT_SHADER, fragSource);
    if (!vert || !frag) {
      setWebglActive(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglActive(false);
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglActive(false);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    const resLoc = gl.getUniformLocation(program, "u_resolution");
    const timeLoc = gl.getUniformLocation(program, "u_time");
    const scrollLoc = gl.getUniformLocation(program, "u_scroll");
    const mouseLoc = gl.getUniformLocation(program, "u_mouse");

    gl.useProgram(program);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    setWebglActive(true);

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      if (!canvas || !gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const start = performance.now();

    const renderFrame = (now: number) => {
      if (!gl || !canvas) return;
      const elapsed = prefersReducedMotion ? 0 : (now - start) * 0.001;
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform1f(scrollLoc, scrollRef.current);
      gl.uniform2f(mouseLoc, mouseRef.current.x, mouseRef.current.y);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      gl?.deleteBuffer(buffer);
      gl?.deleteProgram(program);
      gl?.deleteShader(vert);
      gl?.deleteShader(frag);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      mouseRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: 1 - (e.clientY - rect.top) / rect.height,
      };
    }
  };

  // Subtle scroll-linked parallax shift for hero foreground
  const parallaxOffset = Math.min(18, scrollY * 0.06);

  return (
    <section
      aria-label="MORDEN WARFARE Hero"
      onPointerMove={handlePointerMove}
      className="relative overflow-hidden rounded-2xl border border-charcoal-700 bg-charcoal-950 p-6 sm:p-8"
    >
      {/* WebGL Shader Backdrop (with CSS architectural grid fallback) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
          webglActive ? "opacity-100" : "opacity-0"
        }`}
      />
      {!webglActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(59,130,246,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(59,130,246,0.08) 1px, transparent 1px)",
            backgroundSize: "calc(100% / 12) 44px",
          }}
        />
      )}

      {/* 12-Column Hero Grid */}
      <div
        className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12"
        style={{ transform: `translateY(${parallaxOffset * -0.25}px)` }}
      >
        <div className="space-y-4 lg:col-span-7">
          <div className="mw-reveal mw-stagger-1 inline-flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Zero-Assumption Contract</span>
          </div>

          <h1 className="mw-reveal mw-stagger-2 text-3xl font-semibold leading-[1.06] tracking-tight text-slate-50 sm:text-4xl lg:text-[42px]">
            Client Request Intelligence
          </h1>

          <p className="mw-reveal mw-stagger-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Convert raw WhatsApp, email, or chat messages into evidence-backed
            project briefs. Every confirmed requirement stays bound to an exact
            verbatim quote — unconfirmed details remain{" "}
            <span className="font-mono text-slate-100">&quot;To be confirmed&quot;</span>.
          </p>

          <div className="mw-reveal mw-stagger-4 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onFocusEditor}
              className="mw-interactive inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <span>Paste Client Message</span>
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Local-only storage • No account required</span>
            </span>
          </div>
        </div>

        {/* Right 5 Columns: Contract Telemetry Card */}
        <div className="mw-reveal mw-stagger-5 rounded-xl border border-charcoal-700/90 bg-charcoal-900/90 p-5 backdrop-blur-sm lg:col-span-5">
          <div className="flex items-center justify-between border-b border-charcoal-700 pb-3">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              Verification Telemetry
            </span>
            <Radar className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>

          <div className="mt-4 grid grid-cols-12 gap-3">
            <div className="col-span-6 rounded-lg border border-charcoal-700 bg-charcoal-950/80 p-3">
              <div className="text-[11px] text-slate-400">Active Readiness</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-50">
                {activeSession ? `${activeSession.radar.overallScore}` : "—"}
                <span className="text-xs font-normal text-slate-400"> / 100</span>
              </div>
            </div>
            <div className="col-span-6 rounded-lg border border-charcoal-700 bg-charcoal-950/80 p-3">
              <div className="text-[11px] text-slate-400">Session Briefs</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-50">
                {totalAnalyzed}
              </div>
            </div>
          </div>

          <ul className="mt-4 space-y-2 text-xs text-slate-300">
            <li className="flex items-center justify-between border-b border-charcoal-700/60 pb-1.5">
              <span className="text-slate-400">Quote Match Policy</span>
              <span className="font-mono text-slate-100">Exact [start..end]</span>
            </li>
            <li className="flex items-center justify-between border-b border-charcoal-700/60 pb-1.5">
              <span className="text-slate-400">Accent System</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-slate-100">
                <span className="h-2 w-2 rounded-full bg-accent" />
                Single Electric Blue
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-slate-400">Untrusted Data Guard</span>
              <span className="font-mono text-slate-100">Strict Active</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
