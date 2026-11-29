import type { Metadata } from "next";
import ResidentApp from "../ResidentApp";

export const dynamic = "force-dynamic";

// FAKE: "Demo Council" is a fictional council.
export const metadata: Metadata = { title: "Demo Council support assistant (prototype)" };

export default async function ResidentPage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  return <ResidentApp caseId={caseId} />;
}
