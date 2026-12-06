// Proof Lines canvas: the seeded generative hero background.
// Draws the sheet from src/lib/generative/proof-lines.ts behind the
// hero, keeps the headline readable, and rests when it should:
// fewer lines on small screens, paused off-screen, still under
// reduced motion, and still when the tab is hidden.
"use client";

import { useEffect, useRef } from "react";
import {
  THREAD_COLORS,
  breathe,
  generateProofSheet,
  type ProofSheet,
  type ThreadColor,
} from "@/lib/generative/proof-lines";

interface ProofLinesCanvasProps {
  seed: number;
  speed?: number;
  lineCount?: number;
  threadColor?: ThreadColor;
  className?: string;
  interactive?: boolean;
}

export default function ProofLinesCanvas({
  seed,
  speed = 0.25,
  lineCount = 56,
  threadColor = "green",
  className,
  interactive = true,
}: ProofLinesCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let sheet: ProofSheet | null = null;
    let raf = 0;
    let running = false;
    let visible = true;
    let width = 0;
    let height = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const small = width < 640;
      const count = small ? Math.max(18, Math.ceil(lineCount / 2)) : lineCount;
      sheet = generateProofSheet({ seed, width, height, lineCount: count });
      draw(0);
    };

    const draw = (t: number) => {
      if (!sheet) return;
      ctx.clearRect(0, 0, width, height);
      const pointer = pointerRef.current;
      for (const line of sheet.lines) {
        ctx.beginPath();
        line.points.forEach((p, i) => {
          let y = breathe(p, line.phase, line.amp, t);
          if (pointer) {
            const dx = p.x - pointer.x;
            const dy = y - pointer.y;
            const d2 = dx * dx + dy * dy;
            const radius = 130;
            if (d2 < radius * radius) {
              const d = Math.sqrt(d2) || 1;
              const push = (1 - d / radius) * 16;
              y += (dy / d) * push;
            }
          }
          if (i === 0) ctx.moveTo(p.x, y);
          else ctx.lineTo(p.x, y);
        });
        ctx.strokeStyle = line.tone === "ink" ? "rgba(35, 32, 26, 0.10)" : "rgba(107, 100, 85, 0.08)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.beginPath();
      sheet.thread.forEach((p, i) => {
        const y = breathe(p, 1.2, 6, t);
        if (i === 0) ctx.moveTo(p.x, y);
        else ctx.lineTo(p.x, y);
      });
      ctx.strokeStyle = THREAD_COLORS[threadColor];
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (!running) return;
      if (!document.hidden && visible) {
        const elapsed = ((now - start) / 1000) * speed;
        draw(elapsed);
      }
      raf = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stopLoop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) startLoop();
        else stopLoop();
      },
      { threshold: 0 },
    );
    observer.observe(canvas);

    const onPointer = (event: PointerEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onLeave = () => {
      pointerRef.current = null;
    };

    resize();
    if (reduced) draw(0);
    else startLoop();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      stopLoop();
      observer.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [seed, speed, lineCount, threadColor, interactive]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
