import type { Metadata } from "next";
import { DemoSimulator } from "@/components/DemoSimulator";

export const metadata: Metadata = {
  title: "Demo Simulation | AwaazSetu",
  description:
    "Run realistic emergency simulations for heart attack, accidents, lost child, fire, and panic attack scenarios.",
};

export default function Page() {
  return <DemoSimulator />;
}
