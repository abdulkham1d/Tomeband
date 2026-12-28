"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

interface RollingCounterProps {
  value: string;
  className?: string;
}

export function RollingCounter({ value, className = "" }: RollingCounterProps) {
  const prefersReducedMotion = useReducedMotion();
  const chars = value.split("");

  return (
    <span
      translate="no"
      className={`notranslate inline-flex items-baseline tabular-nums-ios ${className}`}
      aria-label={value}
    >
      {chars.map((char, idx) => {
        const isDigit = char >= "0" && char <= "9";
        if (!isDigit || prefersReducedMotion) {
          return (
            <span key={`${idx}-${isDigit ? "d" : char}`} className="inline-block">
              {char}
            </span>
          );
        }

        return (
          <span
            key={`slot-${idx}`}
            className="relative inline-flex justify-center overflow-hidden h-[1.15em] leading-[1.15em] w-[0.65em]"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${idx}-${char}`}
                initial={{ y: "85%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-85%", opacity: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.55 }}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
