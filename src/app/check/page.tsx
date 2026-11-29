import type { Metadata } from "next";
import { CheckApp } from "./CheckApp";

export const metadata: Metadata = { title: "Frontline: check what help applies" };

export default function CheckPage() {
  return <CheckApp />;
}
