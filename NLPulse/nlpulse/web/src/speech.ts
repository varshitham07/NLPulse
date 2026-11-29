// Speech recognition and playback using the browser's built-in engines. No API key is needed.
import { useEffect, useRef, useState } from "react";

export const locale = (lang: string) => `${lang}-IN`;
const Recognition: any = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
export const canListen = !!Recognition;
export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

const PROBLEMS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser settings, or type instead.",
  "no-speech": "No speech heard. Move closer to the microphone and try again.",
  "audio-capture": "No microphone was found.",
  network: "Voice recognition needs an internet connection. You can type instead.",
  "language-not-supported": "This device cannot recognise that language yet. You can type instead.",
};

export function stopSpeaking() { if (canSpeak) speechSynthesis.cancel(); }

export function preferredIndianVoice(lang: string) {
  if (!canSpeak) return null;
  const voices = speechSynthesis.getVoices();
  return voices.find((v) => v.lang.replace("_", "-").toLowerCase() === locale(lang).toLowerCase())
    || voices.find((v) => /(^|[-_])IN$/i.test(v.lang) && v.lang.toLowerCase().startsWith(lang.toLowerCase()))
    || voices.find((v) => /India|Indian|Sundar|Veena|Heera|Ravi/i.test(v.name));
}

/** Reads text aloud sentence by sentence (long single utterances get cut off in some browsers). */
export function speak(text: string, lang: string, done?: (completed: boolean, problem?: string) => void): boolean {
  if (!canSpeak || !text.trim()) return false;
  const voices = speechSynthesis.getVoices();
  // Prefer Indian voices and South-Indian language voices when the browser exposes them.
  const indian = voices.filter((v) => /(^|[-_])IN$/i.test(v.lang) || /India|Indian|Sundar|Veena|Heera|Ravi/i.test(v.name));
  const pool = indian.length ? indian : voices;
  const voice = pool.find((v) => v.lang.replace("_", "-").toLowerCase() === locale(lang).toLowerCase())
    || pool.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()))
    || pool.find((v) => lang === "en" && /India|Indian|Sundar|Ravi/i.test(v.name));
  if (voices.length && !voice && lang !== "en") return false;
  speechSynthesis.cancel();
  const parts = text.match(/[^.!?।\n]+[.!?।]?/g)?.map((p) => p.trim()).filter(Boolean) || [text];
  parts.forEach((part, index) => {
    const utterance = new SpeechSynthesisUtterance(part);
    utterance.lang = locale(lang);
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    if (index === parts.length - 1) utterance.onend = () => done?.(true);
    utterance.onerror = (event) => done?.(false, event.error);
    speechSynthesis.speak(utterance);
  });
  return true;
}

export function useListen() {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const active = useRef<any>(null);

  const stop = () => active.current?.stop();
  useEffect(() => () => { const current = active.current; active.current = null; current?.abort(); stopSpeaking(); }, []);

  const start = (lang: string, onResult: (text: string, confidence: number) => void) => {
    if (!Recognition) { setError("This browser has no voice input. Use Chrome or Edge, or type instead."); return; }
    active.current?.abort();
    stopSpeaking(); // speaking over the app interrupts playback
    const recognition = new Recognition();
    active.current = recognition;
    recognition.lang = locale(lang);
    recognition.interimResults = true;
    // Android Chrome repeats words in continuous mode, so it listens for one phrase at a time there.
    recognition.continuous = !/Android/i.test(navigator.userAgent);
    let finalText = "", scores: number[] = [], silence: any;
    recognition.onresult = (event: any) => {
      let partial = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const best = event.results[i][0];
        if (event.results[i].isFinal) { finalText += best.transcript + " "; if (best.confidence) scores.push(best.confidence); }
        else partial += best.transcript;
      }
      setInterim((finalText + partial).trim());
      clearTimeout(silence);
      silence = setTimeout(() => recognition.stop(), 2200); // allow natural pauses before ending
    };
    recognition.onerror = (event: any) => { if (event.error !== "aborted") setError(PROBLEMS[event.error] || "Voice input stopped. Try again."); };
    recognition.onend = () => {
      clearTimeout(silence);
      if (!active.current) return; // the screen was closed
      if (active.current === recognition) { setListening(false); setInterim(""); }
      // If someone else interrupted, keep what was already heard.
      if (finalText.trim()) onResult(finalText.trim(), scores.length ? scores.reduce((a, b) => a + b) / scores.length : 1);
    };
    setError(""); setInterim(""); setListening(true);
    try { recognition.start(); } catch { setListening(false); setError("The microphone is busy. Try again."); }
  };
  return { listening, interim, error, start, stop };
}
