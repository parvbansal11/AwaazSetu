import type { Metadata } from "next";
import { LandingPage } from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "AwaazSetu | Voice-first emergency response",
  description:
    "A multilingual emergency response assistant for hospitals, ambulances, police, disaster relief, and public-service teams.",
};

export default function Page() {
  return <LandingPage />;
}
