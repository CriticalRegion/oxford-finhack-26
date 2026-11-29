import type { Metadata } from "next";
import { HomeApp } from "../HomeApp";

export const metadata: Metadata = { title: "Your council tax: Demo Council" };

export default async function HomePage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  return <HomeApp caseId={caseId} />;
}
