import Link from "next/link";
import { SMALL } from "./ui";

// A plain accent link to /check, where anyone can see what help applies. The arrow follows the reading direction.
export function CheckLink({ label, className = "" }: { label: string; className?: string }) {
  return (
    <Link href="/check" className={`inline-flex min-h-11 items-center gap-1 font-medium text-(--r-accent) underline-offset-4 hover:underline ${SMALL} ${className}`}>
      <span>{label}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 8h10M9 4l4 4-4 4" />
      </svg>
    </Link>
  );
}
