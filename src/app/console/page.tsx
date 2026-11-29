import { getStore } from "@/lib/store";
import { ConsoleApp } from "./ConsoleApp";

export const dynamic = "force-dynamic";

export default async function ConsolePage() {
  const cases = await getStore().listCases();
  const initialIds = cases.map((c) => c.id);
  return <ConsoleApp initialCaseIds={initialIds} />;
}
