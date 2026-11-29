import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import GlassApp from "../GlassApp";

export const dynamic = "force-dynamic";

export default async function AppPage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const kase = await getStore().getCase(caseId);
  if (!kase || kase.subject !== "household") notFound();
  return <GlassApp caseId={caseId} />;
}
