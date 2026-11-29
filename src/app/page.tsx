import { getStore } from "@/lib/store";
import { Street } from "./Street";

export const dynamic = "force-dynamic";

// The front door: what Frontline is, the live demo street, and the two ways in.
export default async function Home() {
  const cases = await getStore().listCases();
  return <Street initial={cases.map(({ events: _events, messages: _messages, ...summary }) => summary)} />;
}
