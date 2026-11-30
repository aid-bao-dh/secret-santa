"use client";

import { useSyncExternalStore } from "react";

interface Flake {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  char: string;
  color: string;
}

const CHARS = ["❄", "❅", "❆", "•"];
const COLORS = ["#93c5fd", "#cbd5e1", "#86efac", "#fca5a5", "#bfdbfe"];

// Deterministic precomputed snowflakes (optimized lightweight count for smooth 60fps)
const FLAKES: Flake[] = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: ((i * 23 + 7) % 94) + 3,
  size: ((i * 5) % 10) + 12,
  duration: ((i * 2) % 5) + 7,
  delay: (i * 0.4) % 4,
  opacity: 0.35 + ((i % 4) * 0.12),
  char: CHARS[i % CHARS.length],
  color: COLORS[i % COLORS.length],
}));

const emptySubscribe = () => () => {};

export default function SnowEffect() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return null;
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden" aria-hidden="true">
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className={`snowflake ${f.id >= 18 ? "hidden sm:inline-block" : ""}`}
          style={{
            left: `${f.left}%`,
            fontSize: `${f.size}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            opacity: f.opacity,
            color: f.color,
          }}
        >
          {f.char}
        </span>
      ))}
    </div>
  );
}
