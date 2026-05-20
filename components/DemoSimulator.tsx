"use client";

import { useCallback, useMemo, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import {
  Ambulance,
  Baby,
  Flame,
  HeartPulse,
  Loader2,
  Play,
  Share2,
  ShieldAlert,
  Siren,
  Volume2,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { ElevenLabsFooter } from "@/components/ElevenLabsFooter";
import { SeverityBadge } from "@/components/SeverityBadge";
import { Waveform } from "@/components/Waveform";
import {
  buildIncidentReport,
  emergencyScenarios,
  getLanguage,
  type EmergencyScenario,
  type EmergencyScenarioId,
  type TranslationResult,
  type TriageResult,
} from "@/lib/emergency";
import {
  emergencyVoicePresets,
  getEmergencyVoicePreset,
  type EmergencyVoiceId,
} from "@/lib/elevenlabs";
import {
  playElevenLabsStreamingSpeech,
  type StreamingSpeechResult,
} from "@/lib/streaming-audio";

type Stage = "idle" | "translating" | "triaging" | "speaking" | "ready";

type SpeakResult = {
  provider: "elevenlabs" | "browser";
  voiceName: string;
  latencyMs?: number;
  firstAudioMs?: number;
  retries?: number;
  streaming: boolean;
  mock: boolean;
};

const scenarioIcons: Record<EmergencyScenarioId, ComponentType<{ className?: string }>> = {
  "heart-attack": HeartPulse,
  accident: Ambulance,
  "lost-child": Baby,
  fire: Flame,
  "panic-attack": ShieldAlert,
};

const scenarioVoicePresets: Record<EmergencyScenarioId, EmergencyVoiceId> = {
  "heart-attack": "medical-dispatch",
  accident: "calm-male",
  "lost-child": "police-operator",
  fire: "fire-rescue",
  "panic-attack": "calm-female",
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`${url} failed with ${response.status}`);
  }

  return (await response.json()) as T;
}

export function DemoSimulator() {
  const [selectedId, setSelectedId] =
    useState<EmergencyScenarioId>("heart-attack");
  const [voicePreset, setVoicePreset] =
    useState<EmergencyVoiceId>("medical-dispatch");
  const [stage, setStage] = useState<Stage>("idle");
  const [translation, setTranslation] = useState<TranslationResult | null>(null);
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [speech, setSpeech] = useState<SpeakResult | null>(null);
  const [error, setError] = useState("");
  const [shareStatus, setShareStatus] = useState("");

  const selectedScenario = useMemo(
    () =>
      emergencyScenarios.find((scenario) => scenario.id === selectedId) ||
      emergencyScenarios[0],
    [selectedId],
  );
  const isRunning = ["translating", "triaging", "speaking"].includes(stage);
  const selectedVoice = getEmergencyVoicePreset(voicePreset);

  const playAudioOrSpeech = useCallback(
    async (text: string, targetLanguage: string, severity: string) => {
      try {
        if ("speechSynthesis" in window && text) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = getLanguage(targetLanguage).speechLocale;
          utterance.rate = severity === "Critical" ? 0.92 : 0.98;
          window.speechSynthesis.speak(utterance);
        }
      } catch {
        setShareStatus("Voice playback is blocked by the browser.");
      }
    },
    [],
  );

  const playVoiceResponse = useCallback(
    async (
      text: string,
      targetLanguage: string,
      severity: string,
      nextVoicePreset = voicePreset,
    ): Promise<SpeakResult> => {
      const result: StreamingSpeechResult = await playElevenLabsStreamingSpeech({
        text,
        targetLanguage,
        severity,
        voicePreset: nextVoicePreset,
        latencyMode: "ultra",
        maxRetries: 1,
      });

      const speakResult: SpeakResult = {
        provider: result.provider,
        voiceName: result.voiceName,
        latencyMs: result.latencyMs,
        firstAudioMs: result.firstAudioMs,
        retries: result.retries,
        streaming: result.streaming,
        mock: result.mock,
      };

      if (result.mock) {
        await playAudioOrSpeech(text, targetLanguage, severity);
      }

      return speakResult;
    },
    [playAudioOrSpeech, voicePreset],
  );

  const runScenario = useCallback(
    async (scenario: EmergencyScenario) => {
      setSelectedId(scenario.id);
      setTranslation(null);
      setTriage(null);
      setSpeech(null);
      setVoicePreset(scenarioVoicePresets[scenario.id]);
      setError("");
      setShareStatus("");

      try {
        setStage("translating");
        const translationResult = await postJson<TranslationResult>(
          "/api/translate",
          {
            transcript: scenario.transcript,
            sourceLanguage: scenario.sourceLanguage,
            targetLanguage: scenario.targetLanguage,
            scenarioId: scenario.id,
          },
        );
        setTranslation(translationResult);

        setStage("triaging");
        const triageResult = await postJson<TriageResult>("/api/triage", {
          transcript: scenario.transcript,
          translation: translationResult.translatedText,
          scenarioId: scenario.id,
        });
        setTriage(triageResult);

        setStage("speaking");
        const speakResult = await playVoiceResponse(
          translationResult.responderScript || translationResult.translatedText,
          scenario.targetLanguage,
          triageResult.severity,
          scenarioVoicePresets[scenario.id],
        );
        setSpeech(speakResult);
        setStage("ready");
      } catch (scenarioError) {
        setError(
          scenarioError instanceof Error
            ? scenarioError.message
            : "Scenario failed",
        );
        setStage("idle");
      }
    },
    [playVoiceResponse],
  );

  const shareReport = useCallback(async () => {
    if (!triage || !translation) {
      setShareStatus("Run a scenario first.");
      return;
    }

    const report = buildIncidentReport({
      transcript: selectedScenario.transcript,
      translation: translation.translatedText,
      triage,
      sourceLanguage: selectedScenario.sourceLanguage,
      targetLanguage: selectedScenario.targetLanguage,
    });

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${selectedScenario.title} incident report`,
          text: report,
        });
        setShareStatus("Incident report shared.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
        setShareStatus("Incident report copied.");
      } else {
        setShareStatus("Clipboard is unavailable in this browser.");
      }
    } catch {
      setShareStatus("Share was cancelled.");
    }
  }, [selectedScenario, translation, triage]);

  return (
    <main className="min-h-screen bg-[#05070d] text-white">
      <AppNav />
      <div className="console-surface min-h-screen px-4 pb-12 pt-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <section className="mb-6 grid gap-5 lg:grid-cols-[1fr_0.7fr]">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-md border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-100">
                <Siren className="h-4 w-4" aria-hidden={true} />
                Demo simulation lab
              </div>
              <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
                Five emergency stories. One response pipeline.
              </h1>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
              <div className="text-sm text-slate-400">Simulation status</div>
              <div className="mt-2 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xl font-semibold">
                  {isRunning && <Loader2 className="h-5 w-5 animate-spin" />}
                  {stage === "idle"
                    ? "Ready"
                    : stage === "ready"
                      ? "Complete"
                      : "Processing"}
                </div>
                <SeverityBadge severity={triage?.severity || selectedScenario.severity} />
              </div>
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-[360px_1fr]">
            <div className="space-y-3">
              {emergencyScenarios.map((scenario) => {
                const Icon = scenarioIcons[scenario.id];
                const active = scenario.id === selectedId;

                return (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(scenario.id);
                      setVoicePreset(scenarioVoicePresets[scenario.id]);
                      setTranslation(null);
                      setTriage(null);
                      setSpeech(null);
                      setStage("idle");
                      setError("");
                      setShareStatus("");
                    }}
                    className={`focus-ring w-full rounded-lg border p-4 text-left transition ${
                      active
                        ? "border-cyan-300/50 bg-cyan-300/10"
                        : "border-white/10 bg-white/[0.045] hover:bg-white/[0.08]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-white/10 text-cyan-100">
                          <Icon className="h-5 w-5" aria-hidden={true} />
                        </span>
                        <span>
                          <span className="block font-semibold text-white">
                            {scenario.title}
                          </span>
                          <span className="mt-1 block text-sm text-slate-400">
                            {scenario.category}
                          </span>
                        </span>
                      </span>
                      <SeverityBadge severity={scenario.severity} compact />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
              <div className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-semibold">
                        {selectedScenario.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        {selectedScenario.location}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => void runScenario(selectedScenario)}
                      className="focus-ring inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Play className="h-4 w-4" aria-hidden={true} />
                      Run
                    </button>
                  </div>

                  <div className="mt-5 rounded-lg border border-white/10 bg-black/20 p-4">
                    <div className="mb-2 text-sm font-semibold text-slate-300">
                      Caller transcript
                    </div>
                    <p className="text-sm leading-7 text-slate-200">
                      {selectedScenario.transcript}
                    </p>
                    <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
                      <div>
                        Source: {getLanguage(selectedScenario.sourceLanguage).name}
                      </div>
                      <div>
                        Target: {getLanguage(selectedScenario.targetLanguage).name}
                      </div>
                      <div className="sm:col-span-2">
                        Powered by ElevenLabs Voice AI
                      </div>
                    </div>
                  </div>

                  <label className="mt-5 block max-w-sm">
                    <span className="mb-2 block text-sm font-medium text-slate-300">
                      Emergency Operator Voice
                    </span>
                    <select
                      value={voicePreset}
                      onChange={(event) =>
                        setVoicePreset(event.target.value as EmergencyVoiceId)
                      }
                      className="focus-ring h-11 w-full rounded-md border border-white/10 bg-slate-950 px-3 text-sm text-white"
                    >
                      {emergencyVoicePresets.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="mt-5">
                    <Waveform
                      active={isRunning}
                      tone={
                        (triage?.severity || selectedScenario.severity) === "Critical"
                          ? "red"
                          : "cyan"
                      }
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <ResultBlock title="Translation">
                    {translation?.translatedText || selectedScenario.translatedText}
                  </ResultBlock>
                  <ResultBlock title="Responder script">
                    {translation?.responderScript || selectedScenario.responderScript}
                  </ResultBlock>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_0.8fr]">
            <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold">Generated responder report</h2>
                <button
                  type="button"
                  onClick={() =>
                    void playVoiceResponse(
                      translation?.responderScript ||
                        selectedScenario.responderScript,
                      selectedScenario.targetLanguage,
                      triage?.severity || selectedScenario.severity,
                    ).then((result) => setSpeech(result))
                  }
                  className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <Volume2 className="h-4 w-4" aria-hidden={true} />
                  Voice
                </button>
              </div>
              <p className="mt-5 text-sm leading-7 text-slate-200">
                {triage?.summary || selectedScenario.summary}
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {(triage?.suggestions || selectedScenario.suggestions).map(
                  (suggestion, index) => (
                    <div
                      key={`${suggestion}-${index}`}
                      className="rounded-lg border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-200"
                    >
                      {suggestion}
                    </div>
                  ),
                )}
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold">Checklist</h2>
                <button
                  type="button"
                  onClick={shareReport}
                  className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md bg-cyan-300 px-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
                >
                  <Share2 className="h-4 w-4" aria-hidden={true} />
                  Share
                </button>
              </div>
              <div className="mt-5 space-y-3">
                {(triage?.checklist || selectedScenario.checklist).map((item, index) => (
                  <div
                    key={`${item}-${index}`}
                    className="flex items-start gap-3 text-sm text-slate-200"
                  >
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm bg-emerald-300" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              {speech?.mock && (
                <div className="mt-5 rounded-md border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100">
                  Browser speech fallback active.
                </div>
              )}
              {speech && (
                <div className="mt-5 grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
                  <div>Voice: {speech.voiceName || selectedVoice.name}</div>
                  <div>
                    Streaming: {speech.streaming ? "active" : "standby"}
                  </div>
                  <div>
                    First audio:{" "}
                    {speech.firstAudioMs ? `${speech.firstAudioMs}ms` : "--"}
                  </div>
                  <div>
                    API latency:{" "}
                    {speech.latencyMs ? `${speech.latencyMs}ms` : "--"}
                  </div>
                </div>
              )}
              {(shareStatus || error) && (
                <p
                  className={`mt-4 text-sm ${error ? "text-red-200" : "text-emerald-200"}`}
                  aria-live="polite"
                >
                  {error || shareStatus}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
      <ElevenLabsFooter />
    </main>
  );
}

function ResultBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <div className="mb-2 text-sm font-semibold text-slate-300">{title}</div>
      <p className="text-sm leading-7 text-slate-200">{children}</p>
    </div>
  );
}
