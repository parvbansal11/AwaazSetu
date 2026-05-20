import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://awaazsetu.local"),
  title: {
    default: "AwaazSetu",
    template: "%s | AwaazSetu",
  },
  description:
    "A voice-first multilingual emergency response assistant for high-pressure public-service situations.",
  applicationName: "AwaazSetu",
  openGraph: {
    title: "AwaazSetu",
    description:
      "Voice-first emergency translation, triage, response playback, and incident reports.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#05070d] text-white">{children}</body>
    </html>
  );
}
