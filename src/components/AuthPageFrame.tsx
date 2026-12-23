"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Subtle drifting microalgae particle layer matching `#technology`'s `#fx` canvas,
 * automatically suppressed when reduced motion is preferred.
 */
export function AlgaeBackdropCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dots = Array.from({ length: 34 }, (_, idx) => [
      ((idx * 53) % 100) / 100,
      ((idx * 29) % 100) / 100,
      1 + (idx % 3) * 0.85,
    ]);

    let rafId = 0;

    const render = (t: number) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width > 0 && height > 0) {
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = "#a7d94b40";
        for (const d of dots) {
          ctx.beginPath();
          ctx.arc(
            d[0] * width + Math.sin(t / 2600 + d[1] * 9) * 16,
            (((d[1] - (t * d[2]) / 440000) % 1) + 1) % 1 * height,
            d[2],
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} className="auth-algae-canvas" aria-hidden="true" />;
}

/**
 * Provides the website's signature magnetic pointer-follow hover transform
 * to every `.btn` element inside the auth and account experience.
 */
export function AuthPageFrame({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reducedMotion || !finePointer) return;

    let activeBtn: HTMLElement | null = null;

    const resetButton = (btn: HTMLElement | null) => {
      if (btn) {
        btn.style.transform = "";
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>(".btn") ?? null;

      if (activeBtn && activeBtn !== btn) {
        resetButton(activeBtn);
        activeBtn = null;
      }

      if (!btn) return;
      if ((btn as HTMLButtonElement).disabled || btn.getAttribute("aria-disabled") === "true") {
        resetButton(btn);
        return;
      }

      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) * 0.2;
      const dy = (e.clientY - r.top - r.height / 2) * 0.3;
      const tx = Math.max(-18, Math.min(18, dx));
      const ty = Math.max(-10, Math.min(10, dy));

      btn.style.transform = `translate(${tx}px, ${ty}px)`;
      activeBtn = btn;
    };

    const handlePointerLeave = () => {
      resetButton(activeBtn);
      activeBtn = null;
    };

    root.addEventListener("pointermove", handlePointerMove);
    root.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      resetButton(activeBtn);
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <div ref={rootRef} className="aer-root auth-page">
      {children}
    </div>
  );
}
