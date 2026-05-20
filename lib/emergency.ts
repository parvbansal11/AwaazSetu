export type Severity = "Low" | "Medium" | "Critical";

export type Language = {
  code: string;
  name: string;
  nativeName: string;
  speechLocale: string;
};

export type EmergencyScenarioId =
  | "heart-attack"
  | "accident"
  | "lost-child"
  | "fire"
  | "panic-attack";

export type EmergencyScenario = {
  id: EmergencyScenarioId;
  title: string;
  category: string;
  location: string;
  sourceLanguage: string;
  targetLanguage: string;
  transcript: string;
  detectedLanguage: string;
  translatedText: string;
  responderScript: string;
  severity: Severity;
  emotion: string;
  confidence: number;
  summary: string;
  suggestions: string[];
  checklist: string[];
  tags: string[];
};

export type TriageResult = {
  severity: Severity;
  confidence: number;
  emotion: string;
  summary: string;
  suggestions: string[];
  checklist: string[];
  tags: string[];
  recommendedHandoff: string;
  mock?: boolean;
};

export type TranslationResult = {
  translatedText: string;
  detectedLanguage: string;
  medicalTerminology: string[];
  responderScript: string;
  mock?: boolean;
};

export type TranscriptionResult = {
  transcript: string;
  detectedLanguage: string;
  confidence: number;
  provider?: "elevenlabs" | "mock";
  latencyMs?: number;
  words?: Array<{
    text?: string;
    start?: number;
    end?: number;
  }>;
  mock?: boolean;
};

export const languages: Language[] = [
  {
    code: "auto",
    name: "Auto detect",
    nativeName: "Auto",
    speechLocale: "en-US",
  },
  {
    code: "en",
    name: "English",
    nativeName: "English",
    speechLocale: "en-US",
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    speechLocale: "hi-IN",
  },
  {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    speechLocale: "es-ES",
  },
  {
    code: "bn",
    name: "Bengali",
    nativeName: "বাংলা",
    speechLocale: "bn-IN",
  },
  {
    code: "ta",
    name: "Tamil",
    nativeName: "தமிழ்",
    speechLocale: "ta-IN",
  },
  {
    code: "mr",
    name: "Marathi",
    nativeName: "मराठी",
    speechLocale: "mr-IN",
  },
  {
    code: "ar",
    name: "Arabic",
    nativeName: "العربية",
    speechLocale: "ar-SA",
  },
  {
    code: "fr",
    name: "French",
    nativeName: "Français",
    speechLocale: "fr-FR",
  },
];

export const emergencyScenarios: EmergencyScenario[] = [
  {
    id: "heart-attack",
    title: "Heart attack",
    category: "Hospital intake",
    location: "Gate 3, CityCare Hospital",
    sourceLanguage: "hi",
    targetLanguage: "en",
    transcript:
      "Mere papa ko bahut tez seene mein dard ho raha hai. Unhe pasina aa raha hai, saans lene mein dikkat hai, aur woh bol nahi paa rahe. Hum hospital ke gate number teen par hain.",
    detectedLanguage: "hi",
    translatedText:
      "My father has severe chest pain. He is sweating, struggling to breathe, and cannot speak clearly. We are at hospital gate number three.",
    responderScript:
      "Help is coming. Keep him seated upright, loosen tight clothing, do not give food or water, and tell me if he loses consciousness.",
    severity: "Critical",
    emotion: "Fear, breathless urgency",
    confidence: 0.96,
    summary:
      "Adult male with severe chest pain, sweating, breathing difficulty, and impaired speech at CityCare Hospital Gate 3. Possible acute cardiac event.",
    suggestions: [
      "Dispatch cardiac response team with stretcher and AED.",
      "Ask caller to keep patient seated and still.",
      "Confirm age, known heart disease, allergies, and current medicines.",
      "Prepare ECG, oxygen, aspirin protocol review, and emergency bay handoff.",
    ],
    checklist: [
      "Cardiac team alerted",
      "AED and stretcher dispatched",
      "Airway and breathing monitored",
      "Vitals and ECG on arrival",
      "Medication history captured",
    ],
    tags: ["chest pain", "dyspnea", "sweating", "possible MI"],
  },
  {
    id: "accident",
    title: "Accident",
    category: "Ambulance dispatch",
    location: "NH48 flyover, southbound lane",
    sourceLanguage: "en",
    targetLanguage: "hi",
    transcript:
      "There has been a scooter accident on the flyover. One person is bleeding from the head and another is trapped near the divider. Traffic is moving around them and we need an ambulance now.",
    detectedLanguage: "en",
    translatedText:
      "Flyover par scooter accident hua hai. Ek vyakti ke sir se khoon nikal raha hai aur doosra divider ke paas phansa hua hai. Traffic unke aas-paas chal raha hai aur ambulance turant chahiye.",
    responderScript:
      "Ambulance bheji ja rahi hai. Traffic se door rahiye, injured person ko zaroorat ke bina move mat kijiye, aur bleeding par clean cloth se pressure banaye rakhiye.",
    severity: "Critical",
    emotion: "Shock, urgency",
    confidence: 0.93,
    summary:
      "Two-person scooter crash on NH48 flyover. Head bleeding reported and one person trapped near divider with moving traffic nearby.",
    suggestions: [
      "Dispatch ambulance, police traffic control, and rescue support.",
      "Ask caller not to move trapped patient unless there is immediate fire risk.",
      "Use cloth pressure on active bleeding if safe.",
      "Collect landmark, lane direction, number of injured, and consciousness status.",
    ],
    checklist: [
      "Ambulance dispatched",
      "Traffic police notified",
      "Bleeding control instructions given",
      "Entrapment rescue flagged",
      "Scene safety confirmed",
    ],
    tags: ["road accident", "head injury", "trapped patient", "traffic hazard"],
  },
  {
    id: "lost-child",
    title: "Lost child",
    category: "Police and public service",
    location: "Platform 5, Central Railway Station",
    sourceLanguage: "bn",
    targetLanguage: "en",
    transcript:
      "Amar chhoy bochorer meye platform five e hariye geche. Tar naam Riya, holud jacket pore ache. She crowd er moddhe chole geche, ami take dekchi na.",
    detectedLanguage: "bn",
    translatedText:
      "My six-year-old daughter is missing on platform five. Her name is Riya and she is wearing a yellow jacket. She went into the crowd and I cannot see her.",
    responderScript:
      "Stay where you are and keep your phone free. Officers are being alerted. We will announce her name and check CCTV and platform exits.",
    severity: "Medium",
    emotion: "Panic, distress",
    confidence: 0.88,
    summary:
      "Six-year-old child named Riya missing on Central Railway Station Platform 5, wearing a yellow jacket, last seen entering a crowd.",
    suggestions: [
      "Alert station police, platform staff, and exit gates.",
      "Request CCTV scan for platform 5 and nearest staircases.",
      "Ask guardian to remain at last-seen point.",
      "Collect child's photo, height, language spoken, and guardian phone number.",
    ],
    checklist: [
      "Station police notified",
      "Exit gates alerted",
      "CCTV review started",
      "Public announcement queued",
      "Guardian contact confirmed",
    ],
    tags: ["missing child", "railway station", "crowd", "public announcement"],
  },
  {
    id: "fire",
    title: "Fire emergency",
    category: "Disaster relief",
    location: "3rd floor, Orion Market",
    sourceLanguage: "es",
    targetLanguage: "en",
    transcript:
      "Hay fuego en el tercer piso del mercado. Hay mucho humo y varias personas están atrapadas cerca de la escalera. Escucho gritos y las luces se apagaron.",
    detectedLanguage: "es",
    translatedText:
      "There is a fire on the third floor of the market. There is heavy smoke and several people are trapped near the stairs. I hear screams and the lights went out.",
    responderScript:
      "Fire crews are being sent. Move low under the smoke if you can exit safely. Do not use elevators. If trapped, close doors, cover gaps with cloth, and signal from a window.",
    severity: "Critical",
    emotion: "Alarm, fear",
    confidence: 0.97,
    summary:
      "Commercial market fire on third floor with heavy smoke, multiple people trapped near stairwell, power outage, and audible distress.",
    suggestions: [
      "Dispatch fire brigade, ambulance standby, and police crowd control.",
      "Prioritize stairwell rescue and smoke inhalation risk.",
      "Warn callers to avoid elevators and stay low under smoke.",
      "Ask for exact shop number, visible flames, and alternate exits.",
    ],
    checklist: [
      "Fire brigade dispatched",
      "Ambulance standby requested",
      "Building evacuation initiated",
      "Elevator avoidance announced",
      "Entrapped persons location relayed",
    ],
    tags: ["fire", "smoke", "trapped people", "commercial building"],
  },
  {
    id: "panic-attack",
    title: "Panic attack",
    category: "Mental health support",
    location: "Metro coach B2, Green Line",
    sourceLanguage: "en",
    targetLanguage: "es",
    transcript:
      "My friend is shaking and saying she cannot breathe. She has chest tightness but she is awake and keeps repeating that she is going to die. We are in metro coach B2.",
    detectedLanguage: "en",
    translatedText:
      "Mi amiga está temblando y dice que no puede respirar. Tiene opresión en el pecho, pero está despierta y repite que va a morir. Estamos en el vagón B2 del metro.",
    responderScript:
      "La ayuda está en camino. Siéntela, háblale con voz tranquila, ayúdala a respirar lento, y avísame si se desmaya, tiene dolor fuerte en el pecho o los labios se ponen azules.",
    severity: "Medium",
    emotion: "Panic, fear",
    confidence: 0.82,
    summary:
      "Awake patient in metro coach B2 with shaking, breathlessness, chest tightness, and panic statements. Monitor for cardiac or respiratory red flags.",
    suggestions: [
      "Keep patient seated and away from crowd pressure.",
      "Coach caller through slow breathing and calm reassurance.",
      "Screen for fainting, severe chest pain, blue lips, asthma, or overdose.",
      "Notify metro staff and medical responder at next station.",
    ],
    checklist: [
      "Patient seated",
      "Breathing guided",
      "Red flags screened",
      "Metro staff notified",
      "Responder meeting point set",
    ],
    tags: ["panic", "breathing distress", "metro", "mental health"],
  },
];

export function getScenario(id?: string | null): EmergencyScenario {
  return (
    emergencyScenarios.find((scenario) => scenario.id === id) ??
    emergencyScenarios[1]
  );
}

export function getLanguage(code?: string | null): Language {
  return (
    languages.find((language) => language.code === code) ??
    languages.find((language) => language.code === "en") ??
    languages[0]
  );
}

export function detectLanguageFromText(text: string): string {
  const normalized = text.toLowerCase();

  if (/[\u0900-\u097f]/.test(text) || /\b(mere|papa|saans|dard|nahin|hai)\b/.test(normalized)) {
    return "hi";
  }

  if (/[\u0980-\u09ff]/.test(text) || /\b(amar|meye|hariye|platform|chhoy)\b/.test(normalized)) {
    return "bn";
  }

  if (/[\u0600-\u06ff]/.test(text)) {
    return "ar";
  }

  if (/\b(hay|fuego|humo|personas|escalera|amiga|respirar)\b/.test(normalized)) {
    return "es";
  }

  if (/\b(feu|fumee|urgence|douleur|respirer)\b/.test(normalized)) {
    return "fr";
  }

  return "en";
}

export function inferSeverity(text: string): Severity {
  const normalized = text.toLowerCase();
  const criticalTerms = [
    "heart attack",
    "severe chest",
    "cannot breathe",
    "can't breathe",
    "unconscious",
    "not breathing",
    "bleeding from the head",
    "trapped",
    "fire",
    "smoke",
    "fuego",
    "saans lene mein dikkat",
    "seene mein dard",
  ];
  const mediumTerms = [
    "lost",
    "missing",
    "panic",
    "shaking",
    "chest tightness",
    "hariye",
    "cannot see",
  ];

  if (criticalTerms.some((term) => normalized.includes(term))) {
    return "Critical";
  }

  if (mediumTerms.some((term) => normalized.includes(term))) {
    return "Medium";
  }

  return "Low";
}

export function mockTranscription(
  scenarioId?: string | null,
  sourceLanguage?: string | null,
): TranscriptionResult {
  const scenario =
    emergencyScenarios.find((item) => item.id === scenarioId) ??
    emergencyScenarios.find((item) => item.sourceLanguage === sourceLanguage) ??
    getScenario(scenarioId);

  return {
    transcript: scenario.transcript,
    detectedLanguage: scenario.detectedLanguage,
    confidence: 0.89,
    provider: "mock",
    mock: true,
  };
}

export function mockTranslation({
  transcript,
  sourceLanguage,
  targetLanguage,
  scenarioId,
}: {
  transcript?: string;
  sourceLanguage?: string | null;
  targetLanguage?: string | null;
  scenarioId?: string | null;
}): TranslationResult {
  const scenario =
    emergencyScenarios.find((item) => item.id === scenarioId) ??
    emergencyScenarios.find((item) => item.transcript === transcript) ??
    getScenario(scenarioId);

  const detectedLanguage =
    sourceLanguage && sourceLanguage !== "auto"
      ? sourceLanguage
      : detectLanguageFromText(transcript || scenario.transcript);

  return {
    translatedText:
      targetLanguage === scenario.targetLanguage || !targetLanguage
        ? scenario.translatedText
        : buildGenericTranslation(
            transcript || scenario.transcript,
            detectedLanguage,
            targetLanguage,
          ),
    detectedLanguage,
    medicalTerminology: scenario.tags,
    responderScript: scenario.responderScript,
    mock: true,
  };
}

export function mockTriage({
  transcript,
  translation,
  scenarioId,
}: {
  transcript?: string;
  translation?: string;
  scenarioId?: string | null;
}): TriageResult {
  const scenario =
    emergencyScenarios.find((item) => item.id === scenarioId) ??
    emergencyScenarios.find((item) => item.transcript === transcript) ??
    getScenario(scenarioId);

  const text = `${transcript ?? ""} ${translation ?? ""}`;
  const severity = scenarioId ? scenario.severity : inferSeverity(text);

  return {
    severity,
    confidence: scenario.confidence,
    emotion: scenario.emotion,
    summary: scenario.summary,
    suggestions: scenario.suggestions,
    checklist: scenario.checklist,
    tags: scenario.tags,
    recommendedHandoff:
      severity === "Critical"
        ? "Immediate dispatch and verbal handoff to senior responder."
        : "Dispatch responder and keep caller connected for status updates.",
    mock: true,
  };
}

export function buildIncidentReport({
  transcript,
  translation,
  triage,
  sourceLanguage,
  targetLanguage,
}: {
  transcript: string;
  translation: string;
  triage: TriageResult;
  sourceLanguage: string;
  targetLanguage: string;
}) {
  return [
    "AwaazSetu Incident Report",
    `Severity: ${triage.severity}`,
    `Emotion: ${triage.emotion}`,
    `Languages: ${getLanguage(sourceLanguage).name} to ${getLanguage(targetLanguage).name}`,
    `Summary: ${triage.summary}`,
    `Transcript: ${transcript}`,
    `Translation: ${translation}`,
    `Checklist: ${triage.checklist.join(", ")}`,
  ].join("\n");
}

function buildGenericTranslation(
  transcript: string,
  sourceLanguage: string,
  targetLanguage: string,
) {
  const source = getLanguage(sourceLanguage).name;
  const target = getLanguage(targetLanguage).name;

  return `[Mock ${source} to ${target}] ${transcript}`;
}
