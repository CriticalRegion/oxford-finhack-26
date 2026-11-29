import type { Metadata } from "next";
import { HubApp } from "./HubApp";

export const metadata: Metadata = { title: "Frontline Commons: sort it yourself" };

export default function CommonsPage() {
  return <HubApp />;
}
