import { RadioTower } from "lucide-react";

export function ElevenLabsFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#05070d] px-4 py-5 text-sm text-slate-400 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <RadioTower className="h-4 w-4 text-cyan-200" aria-hidden={true} />
          Powered by ElevenLabs Voice AI
        </div>
        <div>Real-time multilingual voice infrastructure for emergency demos.</div>
      </div>
    </footer>
  );
}
