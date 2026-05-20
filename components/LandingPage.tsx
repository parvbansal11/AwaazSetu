"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Globe2,
  Languages,
  Mic2,
  RadioTower,
  ShieldAlert,
  Siren,
  Volume2,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { ElevenLabsFooter } from "@/components/ElevenLabsFooter";

const capabilities = [
  {
    title: "Voice-first capture",
    body: "Record urgent speech, transcribe it, and keep a responder-readable log while the caller stays hands-free.",
    icon: Mic2,
  },
  {
    title: "Severity intelligence",
    body: "Detect chest pain, smoke, bleeding, entrapment, panic, and missing-person risk with conservative triage rules.",
    icon: ShieldAlert,
  },
  {
    title: "Responder translation",
    body: "Translate symptoms and locations without losing names, numbers, negations, or emergency terminology.",
    icon: Languages,
  },
  {
    title: "Voice handoff",
    body: "Speak back in the target language through ElevenLabs when configured, or browser speech in mock mode.",
    icon: Volume2,
  },
];

const signals = [
  "Hindi caller -> English cardiac bay",
  "Spanish fire report -> Rescue command",
  "Bengali guardian -> Station police",
  "English panic call -> Spanish reassurance",
];

export function LandingPage() {
  const reduceMotion = useReducedMotion();

  return (
    <main className="min-h-screen overflow-hidden bg-[#05070d] text-white">
      <AppNav />
      <section className="relative isolate min-h-[92svh] overflow-hidden pt-16">
        <div className="emergency-grid absolute inset-0" aria-hidden={true} />
        <motion.div
          aria-hidden={true}
          className="aurora-layer absolute inset-0 opacity-80"
          animate={
            reduceMotion
              ? undefined
              : {
                  backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                }
          }
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        />

        <div className="absolute inset-x-0 top-16 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />

        <div className="relative mx-auto grid min-h-[calc(92svh-4rem)] w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="max-w-4xl"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-md border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-100">
              <Siren className="h-4 w-4" aria-hidden={true} />
              Powered by ElevenLabs Voice AI
            </div>
            <h1 className="max-w-5xl text-5xl font-semibold leading-[1.02] text-white sm:text-6xl lg:text-7xl">
              One voice in crisis. Clear action in every language.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">
              AwaazSetu turns spoken emergency reports into translated voice
              replies, triage signals, responder checklists, and shareable
              incident summaries.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/console"
                className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-100"
              >
                <Mic2 className="h-4 w-4" aria-hidden={true} />
                Open live console
              </Link>
              <Link
                href="/demo"
                className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-md border border-white/15 bg-white/5 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <Activity className="h-4 w-4" aria-hidden={true} />
                Run demo scenarios
                <ArrowRight className="h-4 w-4" aria-hidden={true} />
              </Link>
            </div>

            <div className="mt-10 grid max-w-2xl grid-cols-3 gap-3">
              {[
                ["5", "emergency demos"],
                ["9", "language presets"],
                ["0", "keys required"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-lg border border-white/10 bg-white/[0.05] p-4 backdrop-blur"
                >
                  <div className="text-3xl font-semibold text-white">{value}</div>
                  <div className="mt-1 text-xs font-medium uppercase text-slate-400">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
            className="relative min-h-[520px]"
            aria-label="Emergency command visualization"
          >
            <div className="absolute inset-0 rounded-lg border border-white/10 bg-black/20 backdrop-blur-sm" />
            <div className="absolute left-6 right-6 top-6 rounded-lg border border-cyan-300/25 bg-cyan-300/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-cyan-200 text-slate-950">
                    <RadioTower className="h-5 w-5" aria-hidden={true} />
                  </span>
                  <div>
                    <div className="font-semibold text-white">Live incident bridge</div>
                    <div className="text-sm text-cyan-100">Auto-detecting caller language</div>
                  </div>
                </div>
                <span className="rounded-md border border-red-300/40 bg-red-500/20 px-2.5 py-1 text-xs font-semibold text-red-100">
                  Critical
                </span>
              </div>
            </div>

            <div className="absolute left-8 top-36 w-[74%] rounded-lg border border-white/10 bg-[#07111d]/90 p-4 shadow-2xl shadow-cyan-950/30">
              <div className="mb-4 flex items-center gap-2 text-sm text-slate-300">
                <Globe2 className="h-4 w-4 text-cyan-200" aria-hidden={true} />
                Multilingual signal stream
              </div>
              <div className="space-y-3">
                {signals.map((signal, index) => (
                  <motion.div
                    key={signal}
                    className="flex items-center gap-3 rounded-md border border-white/10 bg-white/[0.04] p-3"
                    animate={
                      reduceMotion
                        ? undefined
                        : {
                            x: [0, 8, 0],
                            borderColor: [
                              "rgba(255,255,255,.10)",
                              "rgba(103,232,249,.36)",
                              "rgba(255,255,255,.10)",
                            ],
                          }
                    }
                    transition={{
                      duration: 3.4,
                      delay: index * 0.35,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  >
                    <span className="h-2.5 w-2.5 rounded-sm bg-cyan-300" />
                    <span className="text-sm text-slate-200">{signal}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="absolute bottom-8 right-4 w-[72%] rounded-lg border border-red-300/30 bg-[#1a0810]/90 p-4 shadow-2xl shadow-red-950/30 sm:right-8">
              <div className="flex items-start gap-3">
                <span className="mt-1 flex h-9 w-9 items-center justify-center rounded-md bg-red-400 text-white">
                  <ShieldAlert className="h-5 w-5" aria-hidden={true} />
                </span>
                <div>
                  <div className="font-semibold text-white">Responder summary ready</div>
                  <p className="mt-2 text-sm leading-6 text-red-50/80">
                    Severe chest pain, sweating, breathing difficulty. Dispatch
                    cardiac team, AED, stretcher, and emergency bay handoff.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="relative border-t border-white/10 bg-[#080b13] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-4">
          {capabilities.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-lg border border-white/10 bg-white/[0.045] p-5"
              >
                <Icon className="h-6 w-6 text-cyan-200" aria-hidden={true} />
                <h2 className="mt-5 text-lg font-semibold text-white">{item.title}</h2>
                <p className="mt-3 text-sm leading-6 text-slate-400">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-[#05070d] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-sm font-medium text-emerald-100">
              <CheckCircle2 className="h-4 w-4" aria-hidden={true} />
              Built for hackathon demos and real workflows
            </div>
            <h2 className="mt-5 text-3xl font-semibold text-white sm:text-4xl">
              From voice to dispatch-ready report in seconds.
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["01", "Listen", "Capture speech with live waveform feedback."],
              ["02", "Understand", "Detect language, urgency, emotion, and risk."],
              ["03", "Respond", "Speak back and share a structured incident report."],
            ].map(([step, title, body]) => (
              <div
                key={step}
                className="rounded-lg border border-white/10 bg-white/[0.04] p-5"
              >
                <div className="text-sm font-semibold text-cyan-200">{step}</div>
                <h3 className="mt-4 text-xl font-semibold text-white">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#0b0b10] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <Clock3 className="h-4 w-4 text-amber-200" aria-hidden={true} />
            Real-time multilingual voice infrastructure with mock mode when
            API keys are unavailable.
          </div>
          <Link
            href="/console"
            className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-md bg-red-500 px-4 text-sm font-semibold text-white transition hover:bg-red-400"
          >
            <Siren className="h-4 w-4" aria-hidden={true} />
            Launch response console
          </Link>
        </div>
      </section>
      <ElevenLabsFooter />
    </main>
  );
}
