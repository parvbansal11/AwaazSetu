# ElevenLabs Live Voice Setup

AwaazSetu runs in mock mode without credentials. Add an ElevenLabs API key to activate real Scribe speech-to-text, streaming Text to Speech, realtime Scribe, and Emergency Operator Mode.

## 1. Get an API key

1. Create or sign in to an ElevenLabs account.
2. Open the ElevenLabs dashboard.
3. Go to the API key section in account settings.
4. Create a key with access to Text to Speech, Speech to Text, and Conversational AI if you plan to use operator mode.

Official references:

- Text to Speech streaming: https://elevenlabs.io/docs/api-reference/text-to-speech/stream
- Speech to Text convert: https://elevenlabs.io/docs/api-reference/speech-to-text/convert
- React SDK for Conversational AI and realtime hooks: https://elevenlabs.io/docs/agents-platform/libraries/react/
- React SDK for realtime Scribe: https://elevenlabs.io/docs/eleven-api/resources/libraries/react-scribe

## 2. Add environment variables

Create `.env.local` in the project root:

```bash
ELEVENLABS_API_KEY=your_elevenlabs_api_key

# Optional: lets the operator panel start without manually typing an agent id.
ELEVENLABS_AGENT_ID=agent_your_agent_id

# Optional: overrides all built-in responder voice presets.
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
```

Restart the dev server after changing `.env.local`.

## 3. Test streaming Text to Speech

1. Run `npm run dev`.
2. Open `http://localhost:3000/console`.
3. Choose an Emergency Operator Voice.
4. Click `Use mock dispatch` or record a real message.
5. In the Voice playback panel, confirm:
   - Provider shows one of the ElevenLabs voices.
   - Streaming is `active`.
   - First audio and API latency show millisecond values.
   - The diagnostics tile says `ElevenLabs TTS active: Ready`.

If the key is missing or the request fails, the UI shows browser speech fallback instead of blocking the workflow.

## 4. Test ElevenLabs Scribe Speech to Text

1. Open `http://localhost:3000/console`.
2. Set Source language to `Auto detect` or a known language.
3. Press the microphone, speak an emergency statement, then stop.
4. Confirm the transcript panel fills from `/api/transcribe`.
5. Confirm the diagnostics tile says `ElevenLabs STT active: Ready` and API latency appears.

Recorded microphone audio is sent to the server route, then transcribed with the official ElevenLabs JavaScript SDK using Scribe v2.

## 5. Test Emergency Operator Mode

Conversational AI requires an ElevenLabs agent ID.

1. Create a Conversational AI agent in ElevenLabs.
2. Put the agent ID in `.env.local` as `ELEVENLABS_AGENT_ID`, or paste it into the console's ElevenLabs Agent ID field.
3. Open `http://localhost:3000/console`.
4. In Emergency Operator Mode, click `Start agent`.
5. Allow microphone access.
6. Confirm the operator log shows `ElevenLabs Conversational AI connected.`

The app requests a signed URL server-side using `ELEVENLABS_API_KEY`, then starts a WebSocket voice session in the browser with the official React SDK.

## 6. Test realtime Scribe

1. Open Emergency Operator Mode.
2. Click `Live STT`.
3. Allow microphone access.
4. Speak a short emergency phrase.
5. Confirm partial and committed transcript events appear in the live operator log.

The route `/api/elevenlabs/scribe-token` creates a single-use realtime Scribe token. The browser connects with `useScribe(...)`.

## Mock fallback behavior

AwaazSetu intentionally stays usable if credentials are absent:

- Missing `ELEVENLABS_API_KEY`: TTS/STT/operator routes return mock JSON and the UI uses browser speech or seeded emergency scenarios.
- Missing `ELEVENLABS_AGENT_ID`: streaming TTS and STT still work, but Conversational AI operator mode asks for an agent ID.
- ElevenLabs network/API error: the UI retries once, shows diagnostics, and falls back without losing the incident report.
