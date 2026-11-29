import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { CafeApp } from "../CafeApp";

export const dynamic = "force-dynamic";

export default async function CafePage({ params, searchParams }: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  const { caseId } = await params;
  const c = await getStore().getCase(caseId);
  if (!c || c.subject !== "business" || !c.ledger) notFound();
  // FAKE: The creditor role is a query parameter, not authentication.
  const creditor = (await searchParams).role === "creditor";
  return <CafeApp caseId={caseId} creditor={creditor} />;
}
