import type { Metadata } from "next";
import { CommonsApp } from "./CommonsApp";

export const metadata: Metadata = { title: "Frontline Commons" };

export default function CommonsPage() {
  return <CommonsApp />;
}
