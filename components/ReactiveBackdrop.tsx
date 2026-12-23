"use client";

import type { AgentState } from "./LuminousOrb";

interface ReactiveBackdropProps {
  state: AgentState;
}

export function ReactiveBackdrop({ state }: ReactiveBackdropProps) {
  const isActive = state !== "idle";
  const isRetrieving = state === "retrieving";

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#06070b]"
      aria-hidden="true"
    >
      {/* Primary moving gradient blob (top-center / cyan-violet) */}
      <div
        className={`absolute -top-[18%] left-1/2 h-[640px] w-[820px] -translate-x-1/2 rounded-full blur-[130px] transition-all duration-1000 ${
          isActive
            ? "animate-aurora-active-a opacity-55 scale-110"
            : "animate-aurora-a opacity-25 scale-100"
        }`}
        style={{
          background: isRetrieving
            ? "radial-gradient(circle at 40% 40%, rgba(34, 211, 238, 0.55), rgba(99, 102, 241, 0.4) 45%, rgba(168, 85, 247, 0.25) 75%, transparent 100%)"
            : "radial-gradient(circle at 45% 45%, rgba(56, 189, 248, 0.42), rgba(124, 58, 237, 0.34) 50%, transparent 80%)",
        }}
      />

      {/* Secondary moving gradient blob (warm coral / magenta undertone from reference) */}
      <div
        className={`absolute bottom-[-16%] right-[-8%] h-[540px] w-[700px] rounded-full blur-[140px] transition-all duration-1000 ${
          isActive
            ? "animate-aurora-active-b opacity-45 scale-110"
            : "animate-aurora-b opacity-18 scale-100"
        }`}
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(244, 114, 182, 0.38), rgba(251, 146, 60, 0.24) 48%, rgba(59, 130, 246, 0.16) 75%, transparent 100%)",
        }}
      />

      {/* Left teal/indigo counterbalance */}
      <div
        className={`absolute top-[35%] -left-[12%] h-[460px] w-[520px] rounded-full blur-[130px] transition-all duration-1000 ${
          isActive ? "animate-aurora-pulse opacity-40" : "opacity-15"
        }`}
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(45, 212, 191, 0.32), rgba(37, 99, 235, 0.24) 55%, transparent 80%)",
        }}
      />

      {/* Subtle vignette to keep edges deep obsidian and foreground text crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 35%, transparent 25%, rgba(6, 7, 11, 0.65) 75%, rgba(6, 7, 11, 0.94) 100%)",
        }}
      />
    </div>
  );
}
