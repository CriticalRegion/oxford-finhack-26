"use client";

import { motion, useReducedMotion } from "motion/react";

// The assistant's mark: an accent ring with a soft halo. It breathes slowly when idle and an arc
// circles it while a turn is running. With reduced motion it is a still ring.
export function AssistantMark({ working, size = 40 }: { working: boolean; size?: number }) {
  const still = useReducedMotion();
  return (
    <span aria-hidden="true" className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <motion.span
        className="absolute inset-0 rounded-full bg-(--r-accent-soft)"
        animate={still ? undefined : { scale: working ? [1, 1.18, 1] : [1, 1.08, 1] }}
        transition={{ duration: working ? 1.1 : 3.6, repeat: Infinity, ease: "easeInOut" }}
      />
      <svg viewBox="0 0 40 40" className="absolute inset-0 size-full">
        <circle cx="20" cy="20" r="11" fill="none" stroke="var(--r-accent)" strokeOpacity={working ? 0.22 : 1} strokeWidth="3" />
        <circle cx="20" cy="20" r="4" fill="var(--r-accent)" />
      </svg>
      {working && (
        <motion.span
          className="absolute inset-0"
          animate={still ? undefined : { rotate: 360 }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
        >
          <svg viewBox="0 0 40 40" className="size-full">
            <circle cx="20" cy="20" r="11" fill="none" stroke="var(--r-accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray="22 48" />
          </svg>
        </motion.span>
      )}
    </span>
  );
}
