// Fitted sheet scroll story: one persistent Three.js fitted sheet that
// breathes slowly and morphs as the reader scrolls, with the chapter
// text moving in sync through GSAP ScrollTrigger.
//
// The scroll moment, in one sentence: scrolling flies the camera down
// the cutting table as the fitted sheet parts from the posting sheet
// beneath it and the green chalk line draws its route across both.
//
// Calm by design: the sheet never spins, the story never traps the
// reader, and under reduced motion the whole thing rests as one still
// frame with every chapter readable in order. If WebGL is unavailable
// the sheet is a plain paper poster instead.
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { chapterOpacity, storyState } from "@/lib/scroll/story-state";

const CHAPTERS = [
  {
    title: "Your resume, read as it is",
    body: "ResumeFit reads the resume you upload and shows you what it found, word for word.",
  },
  {
    title: "Every line held against the posting",
    body: "The posting is read next. Each line of your resume is held against what the job asks for, and the chalk marks where they meet.",
  },
  {
    title: "You choose each change",
    body: "Suggested wording waits for your call. Accept it, edit it, or leave it. Nothing changes without you.",
  },
];

const SHEET_W = 2.2;
const SHEET_H = 2.9;

// A fitted sheet face: cloth, a name bar, a green chalk mark, ruled lines.
function makeSheetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 672;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the fitted sheet.");
  ctx.fillStyle = "#fbf8ee";
  ctx.fillRect(0, 0, 512, 672);
  ctx.fillStyle = "#23201a";
  ctx.fillRect(56, 60, 220, 16);
  ctx.fillStyle = "#1f4d3a";
  ctx.fillRect(56, 88, 34, 6);
  ctx.fillStyle = "rgba(35, 32, 26, 0.45)";
  for (let y = 140, i = 0; y < 620; y += 26, i++) {
    ctx.fillRect(56, y, 400 - (i % 4 === 3 ? 90 : 0), 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// A posting sheet face: tape tint, a heading bar, ruled lines, a green
// mark where the posting asks for something the resume must answer.
function makePostingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 672;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the posting sheet.");
  ctx.fillStyle = "#efe7ce";
  ctx.fillRect(0, 0, 512, 672);
  ctx.fillStyle = "#23201a";
  ctx.fillRect(56, 60, 180, 16);
  ctx.fillStyle = "#1f4d3a";
  ctx.fillRect(56, 88, 60, 6);
  ctx.fillStyle = "rgba(35, 32, 26, 0.4)";
  for (let y = 140, i = 0; y < 620; y += 26, i++) {
    ctx.fillRect(56, y, 400 - (i % 5 === 4 ? 120 : 0), 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Capability check at render time: a canvas that cannot offer WebGL gets
// the paper poster instead of a 3D scene. Runs once per mount.
function webglSupported(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const test = document.createElement("canvas");
    return !!(test.getContext("webgl2") || test.getContext("webgl"));
  } catch {
    return false;
  }
}
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export default function ProofSheetScroll() {
  const rootRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const chapterRefs = useRef<Array<HTMLElement | null>>([]);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [failed] = useState(() => !webglSupported());
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const canvas = canvasRef.current;
    if (!root || !pin || !canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      // No scene, but the chapters still read: hide the empty canvas.
      canvas.style.display = "none";
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0.1, 6.4);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

    const group = new THREE.Group();
    scene.add(group);

    const texture = makeSheetTexture();
    const geometry = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 24, 32);
    const basePositions = (geometry.attributes.position as THREE.BufferAttribute).array.slice();
    // Unlit: fitted cloth is flat, and the sheet's true cloth color must
    // reach the screen without shading. The curl still reads through
    // the shape itself.
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const sheet = new THREE.Mesh(geometry, material);
    group.add(sheet);

    // The posting sheet beneath: tape tint, slid out from behind the
    // fitted sheet as the story parts in chapter 1.
    const postingTexture = makePostingTexture();
    const postingGeometry = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 1, 1);
    const postingMaterial = new THREE.MeshBasicMaterial({ map: postingTexture });
    const posting = new THREE.Mesh(postingGeometry, postingMaterial);
    posting.position.set(0, 0, -0.12);
    group.add(posting);

    // The green chalk line across the sheet front.
    const threadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.05, 0.55, 0),
      new THREE.Vector3(-0.55, 0.28, 0),
      new THREE.Vector3(0, 0.5, 0),
      new THREE.Vector3(0.55, 0.2, 0),
      new THREE.Vector3(1.05, 0.42, 0),
    ]);
    const threadGeometry = new THREE.TubeGeometry(threadCurve, 64, 0.018, 8, false);
    const threadMaterial = new THREE.MeshBasicMaterial({ color: 0x1f4d3a });
    const thread = new THREE.Mesh(threadGeometry, threadMaterial);
    thread.visible = false;
    group.add(thread);
    const threadIndexCount = threadGeometry.index ? threadGeometry.index.count : 0;

    // Pin marks at the sheet's top corner.
    const stitchMaterial = new THREE.MeshBasicMaterial({ color: 0x1f4d3a, transparent: true, opacity: 0 });
    const stitches = new THREE.Group();
    for (const [x, y] of [[0.82, 1.18], [0.95, 1.05], [0.7, 1.28]] as const) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.062, 24), stitchMaterial);
      ring.position.set(x, y, 0.02);
      stitches.add(ring);
    }
    group.add(stitches);

    const applyState = (curl: number, tilt: number, threadProgress: number, stitchProgress: number, cameraDolly: number, under: number) => {
      const pos = geometry.attributes.position as THREE.BufferAttribute;
      const halfW = SHEET_W / 2;
      for (let i = 0; i < pos.count; i++) {
        const x = basePositions[i * 3];
        const edge = (x / halfW) ** 2;
        pos.setZ(i, curl * 0.42 * edge);
      }
      pos.needsUpdate = true;
      group.rotation.y = -0.08 + tilt * 0.5;
      group.rotation.x = tilt * 0.12;
      // The camera flies in as the chalk line draws and eases back as the
      // sheet settles, so the sheet grows and then rests.
      camera.position.z = 7.4 - cameraDolly * 1.6;
      camera.position.y = 0.1 + cameraDolly * 0.15;
      camera.updateProjectionMatrix();
      // The posting sheet parts out from beneath the fitted sheet and
      // rests behind it, offset to one side.
      posting.position.x = under * 0.9;
      posting.position.y = -under * 0.3;
      posting.rotation.z = -under * 0.06;
      thread.visible = threadProgress > 0.01;
      thread.position.z = 0.1 + curl * 0.45;
      if (threadIndexCount > 0) {
        threadGeometry.setDrawRange(0, Math.floor(threadIndexCount * threadProgress));
      }
      stitchMaterial.opacity = stitchProgress;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (reduced) render(performance.now());
    };

    let progress = reduced ? 1 : 0;
    let raf = 0;
    let running = false;
    let visible = true;
    const start = performance.now();

    const render = (now: number) => {
      const state = storyState(progress);
      applyState(state.curl, state.tilt, state.thread, state.stitch, state.camera, state.under);
      if (!reduced) {
        const t = (now - start) / 1000;
        const breathe = 1 + Math.sin(t * 0.5) * 0.006;
        group.scale.setScalar(breathe);
      }
      renderer.render(scene, camera);
    };

    resize();

    const tick = (now: number) => {
      if (!running) return;
      if (!document.hidden && visible) render(now);
      raf = requestAnimationFrame(tick);
    };
    const startLoop = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stopLoop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) startLoop();
      else stopLoop();
    });
    observer.observe(canvas);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    if (reduced) {
      render(performance.now());
    } else {
      // Create the pin after the landing's entrance animation has
      // settled (300ms): while it runs, an ancestor carries a transform,
      // and a pin measured against it lands off-screen.
      const createTimer = window.setTimeout(() => {
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          const mm = gsap.matchMedia();
          mm.add("(min-width: 641px)", () => {
            ScrollTrigger.create({
              trigger: pin,
              start: "top top",
              end: "+=1600",
              pin: true,
              scrub: 0.5,
              anticipatePin: 1,
              onUpdate: (self) => {
                progress = self.progress;
                const bar = progressRef.current;
                if (bar) bar.style.transform = `scaleX(${self.progress})`;
                CHAPTERS.forEach((_, i) => {
                  const el = chapterRefs.current[i];
                  if (el) gsap.set(el, { autoAlpha: chapterOpacity(self.progress, i) });
                });
              },
            });
          });
          mm.add("(max-width: 640px)", () => {
            ScrollTrigger.create({
              trigger: pin,
              start: "top top",
              end: "+=1100",
              pin: true,
              scrub: 0.5,
              anticipatePin: 1,
              onUpdate: (self) => {
                progress = self.progress;
                const bar = progressRef.current;
                if (bar) bar.style.transform = `scaleX(${self.progress})`;
                CHAPTERS.forEach((_, i) => {
                  const el = chapterRefs.current[i];
                  if (el) gsap.set(el, { autoAlpha: chapterOpacity(self.progress, i) });
                });
              },
            });
          });
        }, root);
        ScrollTrigger.refresh();
        cleanupRef.current = () => ctx.revert();
      }, 450);
      startLoop();

      return () => {
        window.clearTimeout(createTimer);
        cleanupRef.current?.();
        cleanupRef.current = null;
        stopLoop();
        observer.disconnect();
        resizeObserver.disconnect();
        geometry.dispose();
        material.dispose();
        texture.dispose();
        postingGeometry.dispose();
        postingMaterial.dispose();
        postingTexture.dispose();
        threadGeometry.dispose();
        threadMaterial.dispose();
        stitchMaterial.dispose();
        renderer.dispose();
      };
    }

    return () => {
      stopLoop();
      observer.disconnect();
      resizeObserver.disconnect();
      geometry.dispose();
      material.dispose();
      texture.dispose();
      postingGeometry.dispose();
      postingMaterial.dispose();
      postingTexture.dispose();
      threadGeometry.dispose();
      threadMaterial.dispose();
      stitchMaterial.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  if (failed) {
    return (
      <section className="scroll-story" aria-labelledby="story-title">
        <h2 id="story-title">How a resume becomes a fit</h2>
        <p className="story-hint">Scroll down to watch the sheet change.</p>
        <div className="story-poster" role="img" aria-label="A fresh fitted sheet with a green chalk line across it" />
        {CHAPTERS.map((c, i) => (
          <article key={c.title} className="story-chapter-static">
            <p className="story-step">Step {i + 1} of 3</p>
            <h3>{c.title}</h3>
            <p>{c.body}</p>
          </article>
        ))}
        <div className="story-apron" aria-hidden="true" />
      </section>
    );
  }

  return (
    <section
      ref={rootRef}
      className={`scroll-story${reduced ? " story-static" : ""}`}
      aria-labelledby="story-title"
    >
      <span ref={progressRef} className="story-progress" aria-hidden="true" />
      <h2 id="story-title">How a resume becomes a fit</h2>
      <p className="story-hint">Scroll down to watch the sheet change.</p>
      <div ref={pinRef} className="story-pin">
        <div className="story-chapters">
          {CHAPTERS.map((c, i) => (
            <article
              key={c.title}
              ref={(el) => {
                chapterRefs.current[i] = el;
              }}
              className="story-chapter"
              style={reduced || i === 0 ? undefined : { opacity: 0, visibility: "hidden" }}
            >
              <p className="story-step">Step {i + 1} of 3</p>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </article>
          ))}
        </div>
        <div className="story-canvas-wrap">
          <canvas ref={canvasRef} className="story-canvas" aria-hidden="true" />
        </div>
      </div>
      <div className="story-apron" aria-hidden="true" />
    </section>
  );
}
