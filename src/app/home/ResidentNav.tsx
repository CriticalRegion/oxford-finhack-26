import Link from "next/link";
import type { Copy } from "./copy";

// FAKE: the demo has one resident on the phone, so pages without a case in their URL link to this one.
export const DEMO_CASE = "case-ctr-001";

const ITEMS = [
  { key: "dashboard", label: "Dashboard", copy: "navDashboard", href: (id: string) => `/home/${id}` },
  { key: "assistant", label: "Assistant", copy: "navAssistant", href: (id: string) => `/resident/${id}` },
  { key: "check", label: "Check what help applies", copy: "navCheck", href: () => "/check" },
  { key: "community", label: "Community", copy: "navCommunity", href: () => "/commons" },
] as const;

export function ResidentNav({
  current,
  caseId = DEMO_CASE,
  t,
}: {
  current: (typeof ITEMS)[number]["key"];
  caseId?: string;
  t?: Copy;
}) {
  return (
    <nav aria-label="Resident pages" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {ITEMS.map((item) => (
        <Link
          key={item.key}
          href={item.href(caseId)}
          aria-current={item.key === current ? "page" : undefined}
          className={item.key === current ? "font-medium underline underline-offset-4" : "text-muted hover:underline"}
        >
          {t ? t[item.copy] : item.label}
        </Link>
      ))}
    </nav>
  );
}
