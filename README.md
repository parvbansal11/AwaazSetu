# AwaazSetu

AwaazSetu is a voice-first multilingual emergency response assistant for hospitals, ambulances, disaster relief, police, and public-service teams.

It takes speech from a caller, transcribes it with ElevenLabs Scribe when configured, detects language and urgency, translates it into responder-friendly language, speaks back through ElevenLabs streaming TTS, and generates a structured incident report that can be shared in one click.

## What It Does

- Live emergency console with microphone capture, waveform feedback, and start/stop recording
- Language auto-detection with source and target language controls
- Emergency severity classification: Low, Medium, Critical
- Emotion-aware urgency analysis and responder suggestions
- AI-generated checklist and incident summary
- ElevenLabs streaming Text to Speech with browser speech fallback
- ElevenLabs Scribe Speech to Text for recorded microphone audio
- ElevenLabs realtime Scribe and Conversational AI operator mode
- Voice diagnostics panel with API latency and fallback status
- Full mock mode when API keys are missing
- Demo simulations for heart attack, accident, lost child, fire emergency, and panic attack

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide icons
- OpenAI API for translation and triage when configured
- ElevenLabs official JavaScript SDK for Text to Speech, Speech to Text, and signed conversation URLs
- ElevenLabs React SDK for realtime Scribe and Conversational AI sessions

## Routes

- `/` - futuristic landing page
- `/console` - live emergency response console
- `/demo` - scenario simulation lab
- `/api/transcribe` - ElevenLabs Scribe speech transcription with mock fallback
- `/api/translate` - responder-safe translation with mock fallback
- `/api/triage` - severity, emotion, summary, suggestions, checklist
- `/api/speak` - non-streaming ElevenLabs TTS compatibility route
- `/api/elevenlabs/tts/stream` - streaming ElevenLabs Text to Speech route
- `/api/elevenlabs/scribe-token` - single-use token for realtime Scribe
- `/api/elevenlabs/conversation/signed-url` - signed URL for Conversational AI operator sessions
- `/api/elevenlabs/diagnostics` - voice infrastructure status for the UI

## Environment Variables

Create `.env.local`:

```bash
OPENAI_API_KEY=your_openai_key
ELEVENLABS_API_KEY=your_elevenlabs_key

# Optional overrides
OPENAI_MODEL=gpt-5.2
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
ELEVENLABS_AGENT_ID=agent_your_optional_agent_id
```

No keys are required for the hackathon demo. If keys are missing or an API call fails, AwaazSetu automatically switches to deterministic mock emergency conversations and browser speech playback.

For live voice setup, see [docs/elevenlabs-setup.md](docs/elevenlabs-setup.md).

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Validation

```bash
npm run lint
npm run build
```

## ElevenLabs Live Voice Features

- Streaming responder playback uses `client.textToSpeech.stream(...)`
- Recorded microphone transcription uses `client.speechToText.convert(...)`
- Realtime transcript mode uses `useScribe(...)` from `@elevenlabs/react`
- Emergency Operator Mode uses `ConversationProvider` and `useConversation(...)` from `@elevenlabs/react`
- Voice presets include Calm Female, Calm Male, Medical Dispatch, Fire Rescue, and Police Operator
- The console shows "Powered by ElevenLabs Voice AI", active TTS/STT state, API latency, first-audio latency, and retry count

## Mock Scenarios

- Heart attack: Hindi caller to English hospital responder
- Accident: English caller to Hindi ambulance responder
- Lost child: Bengali guardian to English station police
- Fire emergency: Spanish caller to English disaster response
- Panic attack: English caller to Spanish reassurance script

## Accessibility And Safety

- Descriptive page metadata and route titles
- Keyboard-focusable controls with visible focus rings
- `aria-live` status updates for workflow and sharing states
- Screen-reader labels for microphone, waveform, playback, and navigation controls
- Reduced-motion CSS fallback for animations
- Conservative triage rules that escalate life-threatening signals

This is a hackathon prototype for emergency communication workflows. It is not a replacement for trained dispatchers, medical professionals, or local emergency protocols.
