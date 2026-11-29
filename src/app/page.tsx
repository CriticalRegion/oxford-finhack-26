import Link from "next/link";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

// Placeholder index until the console lands (t3-console-panel). Shows the seeded cases are live.
export default async function Home() {
  const cases = await getStore().listCases();
  return (
    <main className="mx-auto max-w-2xl p-8 font-sans">
      <h1 className="text-2xl font-semibold">Frontline</h1>
      <p className="mt-1 text-sm opacity-70">Demo Council · synthetic cases · prototype</p>
      <ul className="mt-6 space-y-3">
        {cases.map((c) => (
          <li key={c.id} className="rounded border border-current/20 p-3">
            <div className="font-mono text-sm">{c.id}</div>
            <div className="text-sm opacity-80">
              {c.subject} · {c.councilId} · {c.signal.note} · status: {c.status}
            </div>
            <div className="mt-1 text-sm underline">
              {c.subject === "household" ? (
                <Link href={`/resident/${c.id}`}>Open as resident</Link>
              ) : (
                <Link href={`/cafe/${c.id}`}>Open café view</Link>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm underline">
        <Link href="/console">Console</Link>
      </p>
    </main>
  );
}
