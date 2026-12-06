// Proof Lines explorer: live controls for seed, speed, line count and
// chalk line color, so a seed can be chosen by eye before it is embedded
// in the hero. Not linked from the workbench; a working tool for the
// person setting the page.
"use client";

import { useState } from "react";
import ProofLinesCanvas from "@/components/ProofLinesCanvas";
import type { ThreadColor } from "@/lib/generative/proof-lines";

const THREAD_CHOICES: Array<{ id: ThreadColor; label: string }> = [
  { id: "green", label: "Tailor green" },
  { id: "ink", label: "Ink" },
  { id: "muted", label: "Muted" },
];

export default function ProofLinesExplorer() {
  const [seed, setSeed] = useState(42);
  const [speed, setSpeed] = useState(0.25);
  const [lineCount, setLineCount] = useState(56);
  const [threadColor, setThreadColor] = useState<ThreadColor>("green");

  return (
    <main className="workspace">
      <h1 className="stage-title">Proof Lines explorer</h1>
      <p className="mt-3 text-muted">
        The same seed always prints the same sheet. Find a sheet where the
        chalk line clears the headline, then use that seed in the hero.
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="explorer-canvas-wrap">
          <ProofLinesCanvas
            seed={seed}
            speed={speed}
            lineCount={lineCount}
            threadColor={threadColor}
            className="hero-canvas"
          />
          <p className="mt-3 text-lg font-semibold">A resume that fits the job in front of you</p>
        </div>
        <aside className="side-rail">
          <label className="block text-sm font-semibold" htmlFor="seed">
            Seed: {seed}
          </label>
          <input
            id="seed"
            type="range"
            min={1}
            max={200}
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value))}
            className="mt-2 w-full"
          />
          <label className="mt-5 block text-sm font-semibold" htmlFor="speed">
            Speed: {speed.toFixed(2)}
          </label>
          <input
            id="speed"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="mt-2 w-full"
          />
          <label className="mt-5 block text-sm font-semibold" htmlFor="lines">
            Lines: {lineCount}
          </label>
          <input
            id="lines"
            type="range"
            min={20}
            max={180}
            step={10}
            value={lineCount}
            onChange={(e) => setLineCount(Number(e.target.value))}
            className="mt-2 w-full"
          />
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">Chalk line color</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {THREAD_CHOICES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={threadColor === c.id}
                  onClick={() => setThreadColor(c.id)}
                  className="secondary-button"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="mt-5 text-sm text-muted">
            Current seed: <strong className="text-ink">{seed}</strong>. The hero
            uses seed 42 unless this page says otherwise.
          </p>
        </aside>
      </div>
    </main>
  );
}
