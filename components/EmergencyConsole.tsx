"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Languages,
  Loader2,
  Mic2,
  Play,
  RefreshCcw,
  Share2,
  Square,
  Volume2,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { ElevenLabsFooter } from "@/components/ElevenLabsFooter";
import { EmergencyOperatorMode } from "@/components/EmergencyOperatorMode";
import { SeverityBadge } from "@/components/SeverityBadge";
import { Waveform } from "@/components/Waveform";
import {
  buildIncidentReport,
  emergencyScenarios,
  getLanguage,
  languages,
  type EmergencyScenarioId,
  type Severity,
  type TranscriptionResult,
  type TranslationResult,
  type TriageResult,
} from "@/lib/emergency";
import {
  emergencyVoicePresets,
  getEmergencyVoicePreset,
  type EmergencyVoiceId,
  type LatencyMode,
  type VoiceDiagnosticPayload,
} from "@/lib/elevenlabs";
import {
  playElevenLabsStreamingSpeech,
  type StreamingSpeechResult,
} from "@/lib/streaming-audio";

type Stage =
  | "idle"
  | "recording"
  | "transcribing"
  | "translating"
  | "triaging"
  | "speaking"
  | "ready";

type SpeakResult = {
  provider: "elevenlabs" | "browser";
  voiceName: string;
  latencyMs?: number;
  firstAudioMs?: number;
  retries?: number;
  streaming: boolean;
  mock: boolean;
};

type VoiceDiagnosticsState = VoiceDiagnosticPayload & {
  lastProvider: "elevenlabs" | "browser" | "pending";
  lastTtsLatencyMs?: number;
  lastFirstAudioMs?: number;
  lastSttLatencyMs?: number;
  lastRetries?: number;
  lastError?: string;
};

const stageLabels: Record<Stage, string> = {
  idle: "Ready",
  recording: "Recording",
  transcribing: "Transcribing",
  translating: "Translating",
  triaging: "Classifying urgency",
  speaking: "Generating voice",
  ready: "Incident ready",
};

async function postJson<T>(
  url: string,
  body: unknown,
  retries = 1,
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`${url} failed with ${response.status}`);
      }

      return (await response.json()) as T;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Request failed");
    }
  }

  throw lastError || new Error(`${url} failed`);
}

export function EmergencyConsole() {
  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targetLanguage, setTargetLanguage] = useState("en");
  const [voicePreset, setVoicePreset] =
    useState<EmergencyVoiceId>("medical-dispatch");
  const [latencyMode, setLatencyMode] = useState<LatencyMode>("ultra");
  const [scenarioId, setScenarioId] =
    useState<EmergencyScenarioId>("heart-attack");
  const [stage, setStage] = useState<Stage>("idle");
  const [transcript, setTranscript] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState("auto");
  const [translation, setTranslation] = useState("");
  const [responderScript, setResponderScript] = useState("");
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [speech, setSpeech] = useState<SpeakResult | null>(null);
  const [error, setError] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [waveformLevels, setWaveformLevels] = useState<number[]>([]);
  const [diagnostics, setDiagnostics] = useState<VoiceDiagnosticsState>({
    configured: false,
    ttsConfigured: false,
    sttConfigured: false,
    conversationalConfigured: false,
    ttsModel: "eleven_flash_v2_5",
    sttModel: "scribe_v2",
    streamingEndpoint:
      "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/stream",
    realtimeSttEndpoint:
      "wss://api.elevenlabs.io/v1/speech-to-text/realtime",
    sdkPackages: ["@elevenlabs/elevenlabs-js", "@elevenlabs/react"],
    attribution: "Powered by ElevenLabs Voice AI",
    lastProvider: "pending",
  });
  const chunksRef = useRef<Blob[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const waveformFrameRef = useRef<number | null>(null);

  const isBusy = [
    "transcribing",
    "translating",
    "triaging",
    "speaking",
  ].includes(stage);
  const isRecording = stage === "recording";
  const severity: Severity = triage?.severity || "Low";
  const activeScenario = useMemo(
    () => emergencyScenarios.find((item) => item.id === scenarioId),
    [scenarioId],
  );
  const selectedVoice = getEmergencyVoicePreset(voicePreset);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/elevenlabs/diagnostics", { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: VoiceDiagnosticPayload) => {
        if (!cancelled) {
          setDiagnostics((current) => ({
            ...current,
            ...payload,
          }));
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const playTone = useCallback((kind: "start" | "stop" | "critical") => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (
          window as unknown as {
            webkitAudioContext?: typeof AudioContext;
          }
        ).webkitAudioContext;

      if (!AudioContextClass) {
        return;
      }

      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;

      oscillator.type = kind === "critical" ? "sawtooth" : "sine";
      oscillator.frequency.value =
        kind === "critical" ? 880 : kind === "start" ? 520 : 330;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(
        kind === "critical" ? 0.12 : 0.06,
        now + 0.02,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.22);
    } catch {
      // Audio cues are optional and should never block the emergency workflow.
    }
  }, []);

  const stopWaveformAnalyzer = useCallback(() => {
    if (waveformFrameRef.current) {
      cancelAnimationFrame(waveformFrameRef.current);
      waveformFrameRef.current = null;
    }

    void audioContextRef.current?.close().catch(() => undefined);
    audioContextRef.current = null;
    analyserRef.current = null;
    setWaveformLevels([]);
  }, []);

  const startWaveformAnalyzer = useCallback((stream: MediaStream) => {
    stopWaveformAnalyzer();

    try {
      const AudioContextClass =
        window.AudioContext ||
        (
          window as unknown as {
            webkitAudioContext?: typeof AudioContext;
          }
        ).webkitAudioContext;

      if (!AudioContextClass) {
        return;
      }

      const context = new AudioContextClass();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;

      const source = context.createMediaStreamSource(stream);
      source.connect(analyser);
      audioContextRef.current = context;
      analyserRef.current = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bucketCount = 15;
        const bucketSize = Math.max(1, Math.floor(data.length / bucketCount));
        const nextLevels = Array.from({ length: bucketCount }, (_, index) => {
          const start = index * bucketSize;
          const slice = data.slice(start, start + bucketSize);
          const total = slice.reduce((sum, value) => sum + value, 0);
          return Math.min(1, total / slice.length / 180);
        });

        setWaveformLevels(nextLevels);
        waveformFrameRef.current = requestAnimationFrame(tick);
      };

      tick();
    } catch {
      setWaveformLevels([]);
    }
  }, [stopWaveformAnalyzer]);

  useEffect(() => {
    return () => {
      stopWaveformAnalyzer();
      window.speechSynthesis?.cancel();
    };
  }, [stopWaveformAnalyzer]);

  const playAudioOrSpeech = useCallback(
    async (text: string) => {
      if ("speechSynthesis" in window && text) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = getLanguage(targetLanguage).speechLocale;
        utterance.rate = severity === "Critical" ? 0.92 : 0.98;
        utterance.pitch = 0.95;
        window.speechSynthesis.speak(utterance);
      }
    },
    [severity, targetLanguage],
  );

  const playVoiceResponse = useCallback(
    async (text: string, nextSeverity: Severity): Promise<SpeakResult> => {
      const result: StreamingSpeechResult = await playElevenLabsStreamingSpeech({
        text,
        targetLanguage,
        severity: nextSeverity,
        voicePreset,
        latencyMode,
        maxRetries: 1,
      });

      const speechResult: SpeakResult = {
        provider: result.provider,
        voiceName: result.voiceName,
        latencyMs: result.latencyMs,
        firstAudioMs: result.firstAudioMs,
        retries: result.retries,
        streaming: result.streaming,
        mock: result.mock,
      };

      setDiagnostics((current) => ({
        ...current,
        lastProvider: result.provider,
        lastTtsLatencyMs: result.latencyMs,
        lastFirstAudioMs: result.firstAudioMs,
        lastRetries: result.retries,
        lastError: result.reason,
      }));

      if (result.mock) {
        await playAudioOrSpeech(text);
      }

      return speechResult;
    },
    [latencyMode, playAudioOrSpeech, targetLanguage, voicePreset],
  );

  const resetIncident = useCallback(() => {
    setTranscript("");
    setDetectedLanguage("auto");
    setTranslation("");
    setResponderScript("");
    setTriage(null);
    setSpeech(null);
    setError("");
    setShareStatus("");
    setStage("idle");
  }, []);

  const runPipeline = useCallback(
    async (audioBlob: Blob | null, selectedScenarioId = scenarioId) => {
      setError("");
      setShareStatus("");

      try {
        setStage("transcribing");
        const formData = new FormData();
        formData.append("sourceLanguage", sourceLanguage);
        formData.append("scenarioId", selectedScenarioId);

        if (audioBlob && audioBlob.size > 0) {
          formData.append("audio", audioBlob, "awaazsetu-emergency.webm");
        }

        const transcribeResponse = await fetch("/api/transcribe", {
          method: "POST",
          body: formData,
        });

        if (!transcribeResponse.ok) {
          throw new Error("Transcription failed");
        }

        const transcription =
          (await transcribeResponse.json()) as TranscriptionResult;
        setTranscript(transcription.transcript);
        setDetectedLanguage(transcription.detectedLanguage);
        setDiagnostics((current) => ({
          ...current,
          lastSttLatencyMs: transcription.latencyMs,
          lastError: transcription.mock
            ? "ElevenLabs STT is in mock fallback"
            : current.lastError,
        }));

        setStage("translating");
        const translationResult = await postJson<TranslationResult>(
          "/api/translate",
          {
            transcript: transcription.transcript,
            sourceLanguage:
              sourceLanguage === "auto"
                ? transcription.detectedLanguage
                : sourceLanguage,
            targetLanguage,
            scenarioId: selectedScenarioId,
          },
        );
        setTranslation(translationResult.translatedText);
        setResponderScript(translationResult.responderScript);

        setStage("triaging");
        const triageResult = await postJson<TriageResult>("/api/triage", {
          transcript: transcription.transcript,
          translation: translationResult.translatedText,
          scenarioId: selectedScenarioId,
        });
        setTriage(triageResult);

        if (triageResult.severity === "Critical") {
          playTone("critical");
        }

        setStage("speaking");
        const speakResult = await playVoiceResponse(
          translationResult.responderScript || translationResult.translatedText,
          triageResult.severity,
        );
        setSpeech(speakResult);
        setStage("ready");
      } catch (pipelineError) {
        setError(
          pipelineError instanceof Error
            ? pipelineError.message
            : "Emergency workflow failed",
        );
        setStage("idle");
      }
    },
    [
      playTone,
      playVoiceResponse,
      scenarioId,
      sourceLanguage,
      targetLanguage,
    ],
  );

  const startRecording = useCallback(async () => {
    resetIncident();

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError("Microphone recording is unavailable. Running mock dispatch.");
      await runPipeline(null);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        stopWaveformAnalyzer();
        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        void runPipeline(audioBlob);
      };

      recorder.start();
      startWaveformAnalyzer(stream);
      playTone("start");
      setStage("recording");
    } catch {
      setError("Microphone permission was denied. Running mock dispatch.");
      await runPipeline(null);
    }
  }, [
    playTone,
    resetIncident,
    runPipeline,
    startWaveformAnalyzer,
    stopWaveformAnalyzer,
  ]);

  const stopRecording = useCallback(() => {
    playTone("stop");
    recorderRef.current?.stop();
  }, [playTone]);

  const handleScenarioChange = (value: string) => {
    const nextScenario = emergencyScenarios.find((item) => item.id === value);

    if (!nextScenario) {
      return;
    }

    setScenarioId(nextScenario.id);
    setTargetLanguage(nextScenario.targetLanguage);
    setVoicePreset(
      nextScenario.id === "fire"
        ? "fire-rescue"
        : nextScenario.id === "lost-child"
          ? "police-operator"
          : nextScenario.id === "heart-attack"
            ? "medical-dispatch"
            : "calm-female",
    );
  };

  const shareIncident = useCallback(async () => {
    if (!triage || !transcript || !translation) {
      setShareStatus("Incident report is not ready.");
      return;
    }

    const report = buildIncidentReport({
      transcript,
      translation,
      triage,
      sourceLanguage: detectedLanguage,
      targetLanguage,
    });

    try {
      if (navigator.share) {
        await navigator.share({
          title: "AwaazSetu Incident Report",
          text: report,
        });
        setShareStatus("Incident report shared.");
      } else {
        await navigator.clipboard.writeText(report);
        setShareStatus("Incident report copied.");
      }
    } catch {
      setShareStatus("Share was cancelled.");
    }
  }, [detectedLanguage, targetLanguage, transcript, translation, triage]);

  return (
    <main className="min-h-screen bg-[#05070d] text-white">
      <AppNav />
      <div className="console-surface min-h-screen px-4 pb-12 pt-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <section className="mb-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-md border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-sm font-medium text-cyan-100">
                <Languages className="h-4 w-4" aria-hidden={true} />
                Live multilingual emergency console
              </div>
              <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
                Speak once. Coordinate the response.
              </h1>
            </div>
            <div
              className={`rounded-lg border p-4 ${
                triage?.severity === "Critical"
                  ? "critical-panel border-red-400/40 bg-red-500/10"
                  : "border-white/10 bg-white/[0.045]"
              }`}
              aria-live="polite"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-slate-400">Current status</div>
                  <div className="mt-1 flex items-center gap-2 text-lg font-semibold">
                    {isBusy && <Loader2 className="h-5 w-5 animate-spin" />}
                    {stageLabels[stage]}
                  </div>
                </div>
                <SeverityBadge severity={severity} />
              </div>
              {triage?.severity === "Critical" && (
                <p className="mt-3 flex items-center gap-2 text-sm text-red-100">
                  <AlertTriangle className="h-4 w-4" aria-hidden={true} />
                  Critical alert pulsing. Immediate responder handoff advised.
                </p>
              )}
            </div>
          </section>

          <section className="grid gap-4 xl:grid-cols-[390px_1fr]">
            <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-300">
                    Source language
                  </span>
                  <select
                    value={sourceLanguage}
                    onChange={(event) => setSourceLanguage(event.target.value)}
                    className="focus-ring h-11 w-full rounded-md border border-white/10 bg-slate-950 px-3 text-sm text-white"
                  >
                    {languages.map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.name} - {language.nativeName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-300">
                    Target language
                  </span>
                  <select
                    value={targetLanguage}
                    onChange={(event) => setTargetLanguage(event.target.value)}
                    className="focus-ring h-11 w-full rounded-md border border-white/10 bg-slate-950 px-3 text-sm text-white"
                  >
                    {languages
                      .filter((language) => language.code !== "auto")
                      .map((language) => (
                        <option key={language.code} value={language.code}>
                          {language.name} - {language.nativeName}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="block sm:col-span-2 xl:col-span-1">
                  <span className="mb-2 block text-sm font-medium text-slate-300">
                    Mock seed
                  </span>
                  <select
                    value={scenarioId}
                    onChange={(event) => handleScenarioChange(event.target.value)}
                    className="focus-ring h-11 w-full rounded-md border border-white/10 bg-slate-950 px-3 text-sm text-white"
                  >
                    {emergencyScenarios.map((scenario) => (
                      <option key={scenario.id} value={scenario.id}>
                        {scenario.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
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

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-300">
                    Voice latency mode
                  </span>
                  <select
                    value={latencyMode}
                    onChange={(event) =>
                      setLatencyMode(event.target.value as LatencyMode)
                    }
                    className="focus-ring h-11 w-full rounded-md border border-white/10 bg-slate-950 px-3 text-sm text-white"
                  >
                    <option value="ultra">Ultra-low latency</option>
                    <option value="balanced">Balanced quality</option>
                  </select>
                </label>
              </div>

              <div className="my-8 flex flex-col items-center">
                <motion.button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isBusy}
                  aria-label={
                    isRecording ? "Stop emergency recording" : "Start emergency recording"
                  }
                  className={`focus-ring relative flex h-40 w-40 items-center justify-center rounded-full border text-white shadow-2xl transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isRecording
                      ? "border-red-300/60 bg-red-500 shadow-red-500/30"
                      : "border-cyan-200/40 bg-cyan-400/20 shadow-cyan-500/20 hover:bg-cyan-300/25"
                  }`}
                  animate={
                    isRecording
                      ? { scale: [1, 1.04, 1], boxShadow: "0 0 55px rgba(239,68,68,.45)" }
                      : { scale: 1 }
                  }
                  transition={{ duration: 1.2, repeat: isRecording ? Infinity : 0 }}
                >
                  {isRecording ? (
                    <Square className="h-14 w-14" aria-hidden={true} />
                  ) : (
                    <Mic2 className="h-16 w-16" aria-hidden={true} />
                  )}
                  <span className="sr-only">
                    {isRecording ? "Stop recording" : "Start recording"}
                  </span>
                </motion.button>
                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => void runPipeline(null)}
                    disabled={isBusy || isRecording}
                    className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCcw className="h-4 w-4" aria-hidden={true} />
                    Use mock dispatch
                  </button>
                </div>
              </div>

              <Waveform
                active={isRecording || isBusy}
                tone={severity === "Critical" ? "red" : "cyan"}
                levels={waveformLevels}
              />

              <div className="mt-5 rounded-lg border border-white/10 bg-black/20 p-4">
                <div className="text-sm text-slate-400">Detected language</div>
                <div className="mt-1 text-lg font-semibold">
                  {getLanguage(detectedLanguage).name}
                </div>
                <div className="mt-3 text-sm text-slate-400">Scenario context</div>
                <div className="mt-1 text-sm text-slate-200">
                  {activeScenario?.category} at {activeScenario?.location}
                </div>
                <div className="mt-3 text-sm text-slate-400">
                  Powered by ElevenLabs Voice AI
                </div>
                <div className="mt-1 text-sm text-slate-200">
                  {selectedVoice.name}: {selectedVoice.role}
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Transcript" icon={FileText}>
                <p className="min-h-36 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {transcript || "Awaiting emergency voice capture."}
                </p>
              </Panel>

              <Panel title="Translation" icon={Languages}>
                <p className="min-h-36 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {translation || "Responder translation will appear here."}
                </p>
              </Panel>

              <Panel title="Voice playback" icon={Volume2}>
                <div className="min-h-36">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm text-slate-400">Provider</div>
                      <div className="mt-1 font-semibold text-white">
                        {speech?.voiceName || "Pending"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void playVoiceResponse(
                          responderScript || translation,
                          severity,
                        ).then((result) => setSpeech(result))
                      }
                      disabled={!translation && !responderScript}
                      className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-md bg-cyan-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Play className="h-4 w-4" aria-hidden={true} />
                      Play
                    </button>
                  </div>
                  <p className="mt-5 text-sm leading-6 text-slate-300">
                    {responderScript ||
                      "Generated reassurance and next-step instructions are staged for playback."}
                  </p>
                  <div className="mt-4 grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
                    <div>Streaming: {speech?.streaming ? "active" : "standby"}</div>
                    <div>
                      First audio:{" "}
                      {speech?.firstAudioMs ? `${speech.firstAudioMs}ms` : "--"}
                    </div>
                    <div>
                      API latency:{" "}
                      {speech?.latencyMs ? `${speech.latencyMs}ms` : "--"}
                    </div>
                    <div>Retries: {speech?.retries ?? 0}</div>
                  </div>
                  {speech?.mock && (
                    <div className="mt-4 rounded-md border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100">
                      ElevenLabs TTS is unavailable. Browser voice fallback is active.
                    </div>
                  )}
                </div>
              </Panel>

              <Panel title="Incident summary" icon={ClipboardCheck}>
                <div className="min-h-36">
                  <p className="text-sm leading-7 text-slate-200">
                    {triage?.summary || "AI responder summary will appear here."}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {triage?.tags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </Panel>
            </div>
          </section>

          <section className="mt-4 grid gap-4 lg:grid-cols-4">
            <DiagnosticTile
              label="ElevenLabs TTS active"
              value={diagnostics.ttsConfigured ? "Ready" : "Mock"}
              active={diagnostics.ttsConfigured}
            />
            <DiagnosticTile
              label="ElevenLabs STT active"
              value={diagnostics.sttConfigured ? "Ready" : "Mock"}
              active={diagnostics.sttConfigured}
            />
            <DiagnosticTile
              label="API latency"
              value={
                diagnostics.lastTtsLatencyMs || diagnostics.lastSttLatencyMs
                  ? `${diagnostics.lastTtsLatencyMs || diagnostics.lastSttLatencyMs}ms`
                  : "--"
              }
              active={Boolean(
                diagnostics.lastTtsLatencyMs || diagnostics.lastSttLatencyMs,
              )}
            />
            <DiagnosticTile
              label="Voice infrastructure"
              value="ElevenLabs streaming"
              active={!speech?.mock && diagnostics.ttsConfigured}
            />
          </section>

          <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_0.85fr]">
            <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold">AI responder suggestions</h2>
                {triage && <SeverityBadge severity={triage.severity} compact />}
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {(triage?.suggestions || [
                  "Suggestions appear after recording or mock dispatch.",
                ]).map((suggestion, index) => (
                  <div
                    key={`${suggestion}-${index}`}
                    className="rounded-lg border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-200"
                  >
                    {suggestion}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold">Responder checklist</h2>
                <button
                  type="button"
                  onClick={shareIncident}
                  className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <Share2 className="h-4 w-4" aria-hidden={true} />
                  Share
                </button>
              </div>
              <div className="mt-5 space-y-3">
                {(triage?.checklist || [
                  "Checklist appears after urgency classification.",
                ]).map((item, index) => (
                  <div
                    key={`${item}-${index}`}
                    className="flex items-start gap-3 text-sm text-slate-200"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                      aria-hidden={true}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              {triage?.recommendedHandoff && (
                <div className="mt-5 rounded-md border border-cyan-300/25 bg-cyan-300/10 p-3 text-sm text-cyan-100">
                  {triage.recommendedHandoff}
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

          <EmergencyOperatorMode
            voicePreset={voicePreset}
            targetLanguage={targetLanguage}
            diagnosticsConfigured={diagnostics.conversationalConfigured}
          />
        </div>
      </div>
      <ElevenLabsFooter />
    </main>
  );
}

function Panel({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-white/10 bg-white/[0.045] p-5">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10 text-cyan-100">
          <Icon className="h-4 w-4" aria-hidden={true} />
        </span>
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function DiagnosticTile({
  label,
  value,
  active,
}: {
  label: string;
  value: string;
  active: boolean;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.045] p-4">
      <div className="text-xs font-semibold uppercase text-slate-500">{label}</div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-white">{value}</div>
        <span
          className={`h-2.5 w-2.5 rounded-sm ${
            active ? "bg-emerald-300" : "bg-amber-300"
          }`}
          aria-hidden={true}
        />
      </div>
    </div>
  );
}
