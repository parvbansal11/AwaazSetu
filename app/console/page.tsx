import type { Metadata } from "next";
import { EmergencyConsole } from "@/components/EmergencyConsole";

export const metadata: Metadata = {
  title: "Live Emergency Console | AwaazSetu",
  description:
    "Record, translate, triage, speak back, and share responder-ready emergency incident summaries.",
};

export default function Page() {
  return <EmergencyConsole />;
}
