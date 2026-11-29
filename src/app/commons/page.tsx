import type { Metadata } from "next";
import { CommonsHome } from "./CommonsHome";

export const metadata: Metadata = { title: "Frontline Commons: acting together" };

export default function CommonsPage() {
  return <CommonsHome />;
}
