"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import {
  AudioLines,
  Bot,
  Headphones,
  Loader2,
  Mic2,
  PhoneCall,
  Radio,
  Square,
} from "lucide-react";
import {
  CommitStrategy,
  ConversationProvider,
  useConversation,
  useScribe,
} from "@elevenlabs/react";
import {
  getEmergencyVoicePreset,
  type EmergencyVoiceId,
} from "@/lib/elevenlabs";
import { Waveform } from "@/components/Waveform";

type SignedUrlResponse = {
  signedUrl: string | null;
  mock: boolean;
  reason?: string;
  latencyMs?: number;
};

type TokenResponse = {
  token: string | null;
  mock: boolean;
  reason?: string;
  latencyMs?: number;
  modelId?: string;
};

type AgentLanguage = "en" | "hi" | "es" | "bn" | "ta" | "mr" | "ar" | "fr";
type OperatorLogType = "status" | "transcript" | "error";
type OperatorLogEntry = {
  id: string;
  text: string;
  timestamp: number;
  type: OperatorLogType;
};

export function EmergencyOperatorMode({
  voicePreset,
  targetLanguage,
  diagnosticsConfigured,
}: {
  voicePreset: EmergencyVoiceId;
  targetLanguage: string;
  diagnosticsConfigured: boolean;
}) {
  return (
    <ConversationProvider>
      <EmergencyOperatorModeInner
        voicePreset={voicePreset}
        targetLanguage={targetLanguage}
        diagnosticsConfigured={diagnosticsConfigured}
      />
    </ConversationProvider>
  );
}

function EmergencyOperatorModeInner({
  voicePreset,
  targetLanguage,
  diagnosticsConfigured,
}: {
  voicePreset: EmergencyVoiceId;
  targetLanguage: string;
  diagnosticsConfigured: boolean;
}) {
  const preset = getEmergencyVoicePreset(voicePreset);
  const [agentId, setAgentId] = useState("");
  const [operatorLog, setOperatorLog] = useState<OperatorLogEntry[]>([]);
  const [operatorError, setOperatorError] = useState("");
  const [conversationLatency, setConversationLatency] = useState<number | null>(
    null,
  );
  const [scribeLatency, setScribeLatency] = useState<number | null>(null);
  const [isStartingAgent, setIsStartingAgent] = useState(false);
  const [levels, setLevels] = useState<number[]>([]);
  const agentStartedAtRef = useRef(0);
  const lastLogRef = useRef<{ text: string; timestamp: number } | null>(null);
  const micPermissionGrantedRef = useRef(false);
  const isStartingAgentRef = useRef(false);
  const agentStartSequenceRef = useRef(0);

  const setAgentStartPending = useCallback((next: boolean) => {
    isStartingAgentRef.current = next;
    setIsStartingAgent(next);
  }, []);

  const addOperatorLog = useCallback(
    (text: string, type: OperatorLogType = "status") => {
      const message = text.trim();

      if (!message) {
        return;
      }

      const now = Date.now();
      const lastLog = lastLogRef.current;

      if (lastLog?.text === message && now - lastLog.timestamp < 2500) {
        return;
      }

      lastLogRef.current = { text: message, timestamp: now };
      setOperatorLog((current) => [
        {
          id: createOperatorLogId(),
          text: message,
          timestamp: now,
          type,
        },
        ...current,
      ].slice(0, 6));
    },
    [],
  );

  const conversation = useConversation({
    onConnect: () => {
      setAgentStartPending(false);
      setConversationLatency(
        Math.round(performance.now() - agentStartedAtRef.current),
      );
      addOperatorLog("ElevenLabs Conversational AI connected.");
    },
    onDisconnect: () => {
      setAgentStartPending(false);
      agentStartedAtRef.current = 0;
      setConversationLatency(null);
      setLevels([]);
      addOperatorLog("Operator session ended.");
    },
    onError: (message) => {
      setAgentStartPending(false);
      setOperatorError(message || "ElevenLabs agent error");
      addOperatorLog(message || "ElevenLabs agent error", "error");
    },
    onMessage: (event) => {
      const message = extractConversationMessage(event);

      if (message) {
        addOperatorLog(message, "transcript");
      }
    },
    onModeChange: ({ mode }) => {
      addOperatorLog(`Agent is ${mode}.`);
    },
    onStatusChange: ({ status }) => {
      if (status !== "connecting") {
        setAgentStartPending(false);
      }
    },
  });

  const scribe = useScribe({
    onSessionStarted: () => {
      addOperatorLog("ElevenLabs Scribe realtime STT connected.");
    },
    onPartialTranscript: ({ text }) => {
      if (text) {
        addOperatorLog(`Partial: ${text}`, "transcript");
      }
    },
    onCommittedTranscript: ({ text }) => {
      if (text) {
        addOperatorLog(`Committed transcript: ${text}`, "transcript");
      }
    },
    onError: (error) => {
      const message =
        error instanceof Error ? error.message : "ElevenLabs Scribe error";
      setOperatorError(message);
      addOperatorLog(message, "error");
    },
  });

  const agentStatus = conversation.status;
  const operatorActive = agentStatus === "connected";
  const scribeActive = scribe.isConnected || scribe.isTranscribing;
  const statusLabel = useMemo(() => {
    if (!diagnosticsConfigured) {
      return "Mock mode";
    }

    if (operatorActive) {
      return conversation.mode === "speaking" ? "Agent speaking" : "Listening";
    }

    return "Ready";
  }, [conversation.mode, diagnosticsConfigured, operatorActive]);

  useEffect(() => {
    if (!operatorActive && !scribeActive) {
      return;
    }

    const interval = window.setInterval(() => {
      const frequencyData = operatorActive
        ? conversation.getInputByteFrequencyData()
        : new Uint8Array(0);

      if (frequencyData.length > 0) {
        setLevels(sampleByteFrequencyData(frequencyData));
        return;
      }

      setLevels((current) =>
        current.length > 0
          ? current.map((level, index) =>
              Math.max(0.08, level * 0.76 + ((index % 3) + 1) * 0.018),
            )
          : Array.from({ length: 15 }, (_, index) =>
              0.14 + ((index % 5) + 1) * 0.02,
            ),
      );
    }, 80);

    return () => window.clearInterval(interval);
  }, [conversation, operatorActive, scribeActive]);

  const startAgentSession = useCallback(async () => {
    if (
      isStartingAgentRef.current ||
      agentStatus === "connecting" ||
      operatorActive
    ) {
      addOperatorLog("Agent session is already starting or connected.");
      return;
    }

    setAgentStartPending(true);
    const startSequence = agentStartSequenceRef.current + 1;
    agentStartSequenceRef.current = startSequence;
    setOperatorError("");
    setConversationLatency(null);
    addOperatorLog("Requesting microphone access.");

    try {
      await requestMicrophonePermissionOnce(micPermissionGrantedRef);

      if (agentStartSequenceRef.current !== startSequence) {
        return;
      }

      const response = await postJsonWithRetry<SignedUrlResponse>(
        "/api/elevenlabs/conversation/signed-url",
        {
          agentId: agentId.trim(),
          voicePreset,
          language: targetLanguage,
        },
      );

      if (agentStartSequenceRef.current !== startSequence) {
        return;
      }

      if (response.mock || !response.signedUrl) {
        setAgentStartPending(false);
        setOperatorError(response.reason || "Conversational AI is in mock mode.");
        addOperatorLog(
          "Mock operator mode active. Add API key and Agent ID for live calls.",
        );
        return;
      }

      agentStartedAtRef.current = performance.now();
      conversation.startSession({
        signedUrl: response.signedUrl,
        connectionType: "websocket",
        overrides: {
          agent: {
            language: getAgentLanguage(targetLanguage),
            firstMessage:
              "AwaazSetu emergency operator online. State the incident, location, patient condition, and immediate danger.",
            prompt: {
              prompt:
                "You are AwaazSetu Emergency Operator Mode. Speak calmly, keep replies short, confirm location and hazards, and escalate life-threatening symptoms immediately. Do not diagnose. Give responder-safe next steps.",
            },
          },
          tts: {
            voiceId: preset.voiceId,
            stability: preset.settings.stability,
            similarityBoost: preset.settings.similarityBoost,
            speed: preset.settings.speed,
          },
        },
        dynamicVariables: {
          operator_voice: preset.name,
          language: targetLanguage,
          product: "AwaazSetu",
        },
      });
    } catch (error) {
      if (agentStartSequenceRef.current !== startSequence) {
        return;
      }

      setAgentStartPending(false);
      setOperatorError(
        error instanceof Error
          ? error.message
          : "Unable to start Emergency Operator Mode",
      );
      addOperatorLog(
        error instanceof Error
          ? error.message
          : "Unable to start Emergency Operator Mode",
        "error",
      );
    }
  }, [
    addOperatorLog,
    agentId,
    agentStatus,
    conversation,
    operatorActive,
    preset,
    setAgentStartPending,
    targetLanguage,
    voicePreset,
  ]);

  const startRealtimeScribe = useCallback(async () => {
    if (scribeActive) {
      addOperatorLog("ElevenLabs Scribe realtime STT is already active.");
      return;
    }

    setOperatorError("");

    try {
      const startedAt = performance.now();
      const response = await postJsonWithRetry<TokenResponse>(
        "/api/elevenlabs/scribe-token",
        {},
      );

      if (response.mock || !response.token) {
        setOperatorError(response.reason || "Realtime STT is in mock mode.");
        addOperatorLog(response.reason || "Realtime STT is in mock mode.");
        return;
      }

      setScribeLatency(
        response.latencyMs || Math.round(performance.now() - startedAt),
      );
      await scribe.connect({
        token: response.token,
        modelId: "scribe_v2_realtime",
        commitStrategy: CommitStrategy.VAD,
        vadSilenceThresholdSecs: 0.9,
        vadThreshold: 0.35,
        minSpeechDurationMs: 120,
        minSilenceDurationMs: 120,
        languageCode: targetLanguage === "auto" ? undefined : targetLanguage,
        microphone: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        keyterms: [
          "ambulance",
          "AwaazSetu",
          "heart attack",
          "fire",
          "lost child",
          "bleeding",
          "police",
          "hospital",
        ],
        noVerbatim: false,
        includeTimestamps: true,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start ElevenLabs realtime STT";
      setOperatorError(message);
      addOperatorLog(message, "error");
    }
  }, [addOperatorLog, scribe, scribeActive, targetLanguage]);

  const stopAll = useCallback(() => {
    setOperatorError("");
    agentStartSequenceRef.current += 1;
    setAgentStartPending(false);
    setConversationLatency(null);
    setLevels([]);

    if (agentStatus === "connected" || agentStatus === "connecting") {
      conversation.endSession();
    }

    if (scribeActive) {
      scribe.disconnect();
      setScribeLatency(null);
      addOperatorLog("ElevenLabs Scribe realtime STT stopped.");
    }
  }, [
    addOperatorLog,
    agentStatus,
    conversation,
    scribe,
    scribeActive,
    setAgentStartPending,
  ]);

  return (
    <section className="mt-4 rounded-lg border border-cyan-300/20 bg-cyan-300/[0.055] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-sm font-semibold text-cyan-100">
            <Headphones className="h-4 w-4" aria-hidden={true} />
            Emergency Operator Mode
          </div>
          <h2 className="text-2xl font-semibold text-white">
            Real-time multilingual voice infrastructure
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
            Connect an ElevenLabs Conversational AI agent for live operator
            mode, or use ElevenLabs Scribe realtime STT to watch microphone
            transcription stream in.
          </p>
        </div>
        <div className="rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-cyan-100">
          Powered by ElevenLabs Voice AI
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-300">
              ElevenLabs Agent ID
            </span>
            <input
              value={agentId}
              onChange={(event) => setAgentId(event.target.value)}
              placeholder="agent_..."
              className="focus-ring h-11 w-full rounded-md border border-white/10 bg-slate-950 px-3 text-sm text-white"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => void startAgentSession()}
              disabled={operatorActive || agentStatus === "connecting" || isStartingAgent}
              className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {agentStatus === "connecting" || isStartingAgent ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden={true} />
              ) : (
                <PhoneCall className="h-4 w-4" aria-hidden={true} />
              )}
              Start agent
            </button>
            <button
              type="button"
              onClick={() => void startRealtimeScribe()}
              disabled={scribeActive}
              className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Mic2 className="h-4 w-4" aria-hidden={true} />
              Live STT
            </button>
            <button
              type="button"
              onClick={stopAll}
              className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-md border border-red-300/30 bg-red-500/15 px-4 text-sm font-semibold text-red-100 transition hover:bg-red-500/25"
            >
              <Square className="h-4 w-4" aria-hidden={true} />
              Stop
            </button>
          </div>

          {operatorError && (
            <div className="rounded-md border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100">
              {operatorError}
            </div>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="rounded-lg border border-white/10 bg-black/20 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm text-slate-400">Operator status</div>
                <div className="mt-1 text-lg font-semibold text-white">
                  {statusLabel}
                </div>
              </div>
              <Bot className="h-6 w-6 text-cyan-200" aria-hidden={true} />
            </div>
            <Waveform
              active={operatorActive || scribeActive}
              tone={operatorActive ? "cyan" : "amber"}
              levels={levels}
            />
            <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
              <div>Voice: {preset.name}</div>
              <div>Agent: {operatorActive ? "connected" : "standby"}</div>
              <div>
                Conversation latency:{" "}
                {conversationLatency ? `${conversationLatency}ms` : "--"}
              </div>
              <div>Scribe latency: {scribeLatency ? `${scribeLatency}ms` : "--"}</div>
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-black/20 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <AudioLines className="h-4 w-4 text-cyan-200" aria-hidden={true} />
              Live operator log
            </div>
            <div className="space-y-2">
              {(operatorLog.length > 0
                ? operatorLog
                : [
                    {
                      id: "empty-operator-log",
                      text: "Start an agent or realtime STT session to stream live voice events.",
                      timestamp: 0,
                      type: "status" as const,
                    },
                  ]
              ).map((log) => (
                <div
                  key={log.id}
                  className="rounded-md border border-white/10 bg-white/[0.04] p-3 text-sm leading-6 text-slate-200"
                >
                  {log.text}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <Radio className="h-3.5 w-3.5" aria-hidden={true} />
              ElevenLabs Scribe realtime and ElevenAgents Conversational AI SDK
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

async function postJsonWithRetry<T>(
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

function extractConversationMessage(event: unknown) {
  if (!event || typeof event !== "object") {
    return "";
  }

  const payload = event as {
    message?: unknown;
    source?: unknown;
    role?: unknown;
  };

  if (typeof payload.message !== "string") {
    return "";
  }

  const source =
    typeof payload.source === "string" ? payload.source : payload.role || "agent";

  return `${source}: ${payload.message}`;
}

function sampleByteFrequencyData(data: Uint8Array) {
  const bucketCount = 15;
  const bucketSize = Math.max(1, Math.floor(data.length / bucketCount));

  return Array.from({ length: bucketCount }, (_, index) => {
    const start = index * bucketSize;
    const slice = data.slice(start, start + bucketSize);
    const total = slice.reduce((sum, value) => sum + value, 0);
    return Math.min(1, total / slice.length / 190);
  });
}

async function requestMicrophonePermissionOnce(
  permissionRef: MutableRefObject<boolean>,
) {
  if (permissionRef.current) {
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Microphone access is unavailable in this browser.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach((track) => track.stop());
  permissionRef.current = true;
}

function createOperatorLogId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `operator-log-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function getAgentLanguage(language: string): AgentLanguage {
  switch (language) {
    case "hi":
    case "es":
    case "bn":
    case "ta":
    case "mr":
    case "ar":
    case "fr":
      return language;
    default:
      return "en";
  }
}
