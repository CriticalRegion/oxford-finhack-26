import { getStore } from "@/lib/store";
import { Landing } from "./landing/Landing";

export const dynamic = "force-dynamic";

// The front door: what Frontline is, the live demo street, and the two ways in.
export default async function Home() {
  const cases = await getStore().listCases();
  return <Landing initial={cases.map(({ events: _events, messages: _messages, ...summary }) => summary)} />;
}
