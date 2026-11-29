// The voice assistant: listen, show what was heard so it can be corrected, then open the right screen.
import { useState } from "react";
import { LuMic, LuSquare } from "react-icons/lu";
import { api, go, handoff, LANGUAGES } from "../lib";
import { Note, Sheet, useApp, useT, Wave } from "../ui";
import { useListen } from "../speech";

const EXAMPLES: Record<string, string[]> = {
  en: ["I need an ambulance", "I have a skin rash", "Book a doctor", "Show my report"],
  hi: ["मुझे एम्बुलेंस चाहिए", "मुझे सिर दर्द है", "डॉक्टर बुक करें"],
  kn: ["ಆಂಬ್ಯುಲೆನ್ಸ್ ಬೇಕು", "ನನಗೆ ತಲೆನೋವು ಇದೆ", "ವೈದ್ಯರನ್ನು ತೋರಿಸಿ"],
  te: ["అంబులెన్స్ కావాలి", "నాకు తలనొప్పి ఉంది", "డాక్టర్ కావాలి"],
  ta: ["ஆம்புலன்ஸ் வேண்டும்", "எனக்கு தலைவலி", "மருத்துவர் வேண்டும்"],
};

export function VoiceAssistant({ onClose }: { onClose: () => void }) {
  const { lang, setLang } = useApp();
  const t = useT();
  const voice = useListen();
  const [text, setText] = useState("");
  const [unsure, setUnsure] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const route = async (said: string) => {
    setBusy(true); setError("");
    try {
      const { intent } = await api("/assistant/intent", { body: { text: said, language: lang } });
      onClose();
      if (intent === "emergency") { handoff.emergency = said; go("/emergency"); }
      else if (intent === "triage") { handoff.symptoms = said; go("/guide/symptoms"); }
      else if (intent === "guide") { handoff.question = said; go("/guide/ask"); }
      else go({ book: "/doctors", report: "/visits", visits: "/visits", translate: "/translate" }[intent as "book"] || "/");
    } catch (e: any) { setError(e.message); }
    setBusy(false);
  };
  const listen = () => voice.start(lang, (heard, confidence) => {
    setText(heard); setUnsure(confidence < 0.65);
    // Emergencies should not wait for a confirmation tap.
    api("/assistant/intent", { body: { text: heard, language: lang } }).then((r) => { if (r.intent === "emergency") route(heard); }).catch(() => {});
  });

  return (
    <Sheet title={t("How can we help today?")} onClose={onClose}>
      <div className="flex gap-2 overflow-x-auto pb-2">{Object.entries(LANGUAGES).map(([code, name]) => <button key={code} className="chip shrink-0" aria-pressed={lang === code} onClick={() => setLang(code)}>{name}</button>)}</div>
      <div className="flex flex-col items-center py-4">
        <button onClick={voice.listening ? voice.stop : listen} aria-label={voice.listening ? "Stop listening" : t("Tap and speak")}
          className="grid place-items-center w-28 h-28 rounded-full bg-marigold ring-8 ring-marigold-soft">
          {voice.listening ? <LuSquare size={34} /> : <LuMic size={42} />}
        </button>
        <div className="text-teal mt-3"><Wave on={voice.listening} /></div>
        <p className="font-semibold text-center" aria-live="polite">{voice.listening ? voice.interim || t("Listening") : t("Tap and speak")}</p>
      </div>
      {voice.error && <Note tone="warn">{voice.error}</Note>}
      {unsure && <Note tone="warn">That was not very clear. Check the words below or speak again.</Note>}
      <textarea className="field my-3" rows={2} placeholder={t("Type here")} aria-label="Your request" value={text} onChange={(e) => { setText(e.target.value); setUnsure(false); }} />
      <button className="btn w-full" disabled={!text.trim() || busy} onClick={() => route(text)}>{t("Continue")}</button>
      {error && <Note tone="bad">{error}</Note>}
      <div className="flex flex-wrap gap-2 mt-3">{(EXAMPLES[lang] || EXAMPLES.en).map((e) => <button key={e} className="chip !whitespace-normal text-left" onClick={() => setText(e)}>{e}</button>)}</div>
    </Sheet>
  );
}
