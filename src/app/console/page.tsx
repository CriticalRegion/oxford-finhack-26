import { getStore } from "@/lib/store";
import { ConsoleApp } from "./ConsoleApp";
import { loadDevinRuns } from "./devinRuns";

export const dynamic = "force-dynamic";

export default async function ConsolePage() {
  const cases = await getStore().listCases();
  const initialIds = cases.map((c) => c.id);
  return <ConsoleApp initialCaseIds={initialIds} devinRuns={await loadDevinRuns()} />;
}
