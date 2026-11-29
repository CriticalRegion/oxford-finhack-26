"use client";

import Link from "next/link";
import { MotionConfig } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import type { Lang } from "@contracts/types";
import { FRAME_CAPTION, WORDMARK } from "./copy";
import styles from "./resident.module.css";

// Design revision 2: one brand accent, for the assistant and the primary action. Set here as CSS variables
// on the page root (a CSS module would rename them). Status colours stay status-only.
const ACCENT = { "--r-accent": "#1d4ed8", "--r-accent-soft": "rgba(29, 78, 216, 0.08)", "--r-accent-dark": "#7ab8ff" } as CSSProperties;

// On a phone the page fills the screen. From 900px wide it sits in a device frame on an ink backdrop,
// with the wordmark and a caption that says what is being shown. The phone UI inside is the same either way.
// MotionConfig drops movement for people who ask their device for reduced motion.
export function Frame({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div style={ACCENT} className={`${styles.root} relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-paper-warm text-base text-ink min-[900px]:bg-ink`}>
        <Link href="/" className="absolute start-8 top-6 hidden items-center gap-2 font-medium text-paper min-[900px]:flex">
          <span aria-hidden="true" className="size-2 rounded-full bg-(--r-accent-dark)" />
          {WORDMARK}
        </Link>
        <div
          dir={lang === "ar" ? "rtl" : "ltr"}
          lang={lang}
          className="relative flex h-full w-full max-w-[520px] flex-col overflow-hidden bg-paper-warm min-[900px]:h-[820px] min-[900px]:max-h-[calc(100dvh-5rem)] min-[900px]:w-[400px] min-[900px]:rounded-[44px] min-[900px]:border min-[900px]:border-paper/25 min-[900px]:shadow-[0_40px_120px_rgba(0,0,0,0.55),0_0_0_10px_rgba(243,246,250,0.04)]"
        >
          {children}
        </div>
        <p className="mt-4 hidden text-xs text-paper/60 min-[900px]:block">{FRAME_CAPTION}</p>
      </div>
    </MotionConfig>
  );
}
