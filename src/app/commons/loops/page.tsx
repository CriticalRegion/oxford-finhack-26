import type { Metadata } from "next";
import { CommonsApp } from "../CommonsApp";

export const metadata: Metadata = { title: "Frontline Commons: debts that cancel" };

export default function LoopsPage() {
  return <CommonsApp />;
}
