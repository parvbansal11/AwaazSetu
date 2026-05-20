"use client";

import { motion, useReducedMotion } from "framer-motion";

const bars = [18, 34, 24, 48, 30, 56, 28, 44, 22, 38, 26, 50, 20, 36, 24];

export function Waveform({
  active,
  tone = "cyan",
  levels,
}: {
  active: boolean;
  tone?: "cyan" | "red" | "amber";
  levels?: number[];
}) {
  const reduceMotion = useReducedMotion();
  const color =
    tone === "red"
      ? "from-red-300 to-rose-500"
      : tone === "amber"
        ? "from-amber-200 to-orange-400"
        : "from-cyan-200 to-sky-500";

  return (
    <div
      className="flex h-20 items-center justify-center gap-1.5"
      role="img"
      aria-label={active ? "Live audio waveform active" : "Audio waveform idle"}
    >
      {bars.map((height, index) => {
        const liveHeight =
          levels && levels[index] !== undefined
            ? Math.max(10, Math.round(12 + levels[index] * 52))
            : height;

        return (
          <motion.span
            key={`${height}-${index}`}
            className={`w-1.5 rounded-full bg-gradient-to-t ${color}`}
            initial={{ height: 10, opacity: 0.5 }}
            animate={
              active && !reduceMotion
                ? {
                    height:
                      levels && levels.length > 0
                        ? liveHeight
                        : [10, height, Math.max(14, height - 18), height + 8],
                    opacity: [0.45, 1, 0.68, 0.95],
                  }
                : { height: Math.max(10, height * 0.45), opacity: 0.55 }
            }
            transition={{
              duration: 0.85,
              delay: index * 0.035,
              repeat: active && !reduceMotion ? Infinity : 0,
              repeatType: "mirror",
              ease: "easeInOut",
            }}
          />
        );
      })}
    </div>
  );
}
