import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { LuBell, LuBookOpen, LuCalendarDays, LuHouse, LuLanguages, LuMic, LuSiren, LuStethoscope, LuUserRound, LuUsers } from "react-icons/lu";
import { api, go, LANGUAGES, store, useLoad, when, type User } from "./lib";
import { App, Empty, Sheet, useApp, useT } from "./ui";
import { speak, useListen } from "./speech";
import { Auth, Account } from "./pages/Account";
import { Home } from "./pages/Home";
import { Emergency } from "./pages/Emergency";
import { Doctors, DoctorProfile } from "./pages/Doctors";
import { Visits, Report } from "./pages/Visits";
import { Guide } from "./pages/Guide";
import { Translate } from "./pages/Translate";
import { Call } from "./pages/Call";
import { Schedule, Patients } from "./pages/DoctorHome";
import { ReportEditor } from "./pages/ReportEditor";
import { Practice } from "./pages/Practice";
import { VoiceAssistant } from "./pages/Voice";

const PATIENT_NAV = [["/", "Home", LuHouse], ["/doctors", "Doctors", LuStethoscope], ["voice", "Speak", LuMic], ["/visits", "Visits", LuCalendarDays], ["/guide", "Guide", LuBookOpen]] as const;
const DOCTOR_NAV = [["/", "Schedule", LuCalendarDays], ["/patients", "Patients", LuUsers], ["/translate", "Translate", LuLanguages], ["/practice", "Profile", LuStethoscope]] as const;

function useRoute() {
  const read = () => location.hash.slice(1).split("?")[0] || "/";
  const [path, setPath] = useState(read);
  useEffect(() => {
    const change = () => { setPath(read()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return path;
}

function Notifications() {
  const { data, reload } = useLoad<any[]>("/notifications", 20000);
  const [open, setOpen] = useState(false);
  const unread = data?.filter((n) => !n.read_at).length || 0;
  return <>
    <button className="relative p-2" aria-label={`Notifications, ${unread} unread`} onClick={() => setOpen(true)}>
      <LuBell size={23} />{unread > 0 && <span className="absolute top-0 right-0 min-w-5 h-5 px-1 rounded-full bg-marigold text-ink text-xs font-bold grid place-items-center">{unread}</span>}
    </button>
    {open && <Sheet title="Notifications" onClose={() => { setOpen(false); api("/notifications/read", { method: "POST" }).then(reload).catch(() => {}); }}>
      {!data?.length ? <Empty title="Nothing yet">Booking, payment and report updates appear here.</Empty> :
        <ul className="panel rows !py-1">{data.map((n) => <li key={n.id}><button className="text-left w-full py-3" onClick={() => { setOpen(false); if (n.link) go(n.link); api("/notifications/read", { method: "POST" }).then(reload).catch(() => {}); }}>
          <span className={`block ${n.read_at ? "" : "font-bold"}`}>{n.title}</span><span className="block text-muted">{n.body}</span><span className="block text-sm text-muted">{when(n.created_at)}</span></button></li>)}</ul>}
    </Sheet>}
  </>;
}

function Shell() {
  const { user, lang, setLang, openVoice } = useApp();
  const t = useT();
  const path = useRoute();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  const [, section, id] = path.split("/");
  const doctor = user?.role === "doctor";
  let page;
  if (section === "emergency") page = <Emergency />;
  else if (!user) page = <Auth />;
  else if (section === "translate") page = <Translate />;
  else if (section === "account") page = <Account />;
  else if (section === "call") page = <Call key={id} id={Number(id)} />;
  else if (doctor) page = section === "report" ? <ReportEditor key={id} id={Number(id)} /> : section === "patients" ? <Patients /> : section === "practice" ? <Practice /> : <Schedule />;
  else if (section === "doctors") page = id ? <DoctorProfile key={id} id={Number(id)} /> : <Doctors />;
  else if (section === "visits") page = <Visits />;
  else if (section === "report") page = <Report key={id} id={Number(id)} />;
  else if (section === "guide") page = <Guide />;
  else page = <Home />;

  const nav = user ? (doctor ? DOCTOR_NAV : PATIENT_NAV) : [];
  const current = (to: string) => (to === "/" ? !section : path.startsWith(to));
  return (
    <div className="min-h-dvh md:flex">
      {user && <aside className="no-print hidden md:flex md:flex-col w-60 shrink-0 bg-ink text-white p-4 sticky top-0 h-dvh">
        <a href="#/" className="flex items-center gap-2 text-2xl font-bold mb-6"><img src="/icon.svg" alt="" className="w-9 h-9 rounded-lg" />NLPulse</a>
        <nav className="space-y-1">{nav.map(([to, label, Icon]) => to === "voice"
          ? <button key={to} onClick={openVoice} className="flex w-full items-center gap-3 rounded-xl px-3 min-h-12 bg-marigold text-ink font-semibold my-2"><Icon size={22} />{t("Tap and speak")}</button>
          : <a key={to} href={"#" + to} aria-current={current(to) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 min-h-12 ${current(to) ? "bg-white/15 font-semibold" : "hover:bg-white/10"}`}><Icon size={22} />{t(label)}</a>)}</nav>
        {!doctor && <a href="#/emergency" className="btn btn-alert mt-auto"><LuSiren />{t("Emergency help")}</a>}
      </aside>}
      <div className="flex-1 min-w-0">
        <header className="no-print flex items-center gap-2 px-4 md:px-8 py-3 pt-[calc(.75rem+env(safe-area-inset-top))]">
          <a href="#/" className={`flex items-center gap-2 text-xl font-bold ${user ? "md:invisible" : ""}`}><img src="/icon.svg" alt="" className="w-8 h-8 rounded-lg" />NLPulse</a>
          <div className="ml-auto flex items-center gap-1">
            <select aria-label="Language" className="chip" value={lang} onChange={(e) => setLang(e.target.value)}>{Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select>
            {user && <><Notifications /><a href="#/account" aria-label={t("Account")} className="p-2"><LuUserRound size={23} /></a></>}
          </div>
        </header>
        {!online && <div className="bg-marigold px-4 py-2 text-center font-semibold" role="status">You are offline. Emergency numbers still work: <a className="underline" href="tel:108">108</a></div>}
        <main className="px-4 md:px-8 pb-28 md:pb-10 max-w-5xl mx-auto">{page}</main>
      </div>
      {user && <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-line flex pb-[env(safe-area-inset-bottom)]">
        {nav.map(([to, label, Icon]) => to === "voice"
          ? <button key={to} onClick={openVoice} className="flex-1 flex flex-col items-center text-[.8rem] font-bold"><span className="grid place-items-center w-16 h-16 -mt-6 rounded-full bg-marigold ring-4 ring-mist"><Icon size={28} /></span>{t(label)}</button>
          : <a key={to} href={"#" + to} aria-current={current(to) ? "page" : undefined} className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-h-16 text-[.8rem] ${current(to) ? "text-teal font-bold" : "text-muted"}`}><Icon size={23} />{t(label)}</a>)}
      </nav>}
    </div>
  );
}

function VoiceModeChoice({ onChoose }: { onChoose: (mode: "voice" | "manual") => void }) {
  const voice = useListen();
  const [heard, setHeard] = useState("");
  const [started, setStarted] = useState(false);
  const chooseVoice = () => {
    localStorage.setItem("nlpulse_input_mode", "voice");
    onChoose("voice");
  };
  const startVoice = () => {
    setStarted(true);
    voice.start(store.get("lang") || "en", (text) => {
      setHeard(text);
      const low = text.toLowerCase();
      if (/voice|speak|talk|bol|ಮಾತನಾಡ|మాట్లాడ|பேச/.test(low)) chooseVoice();
      else if (/manual|button|type|click|ಬಟನ್|టైప్|டைப்/.test(low)) onChoose("manual");
    });
  };
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!started) speak("Welcome to NLPulse. Would you like to continue with voice or buttons? Say voice or manual.", store.get("lang") || "en");
      startVoice();
    }, 350);
    return () => clearTimeout(timer);
  }, []);
  return <div className="fixed inset-0 z-[100] grid place-items-center bg-ink/70 p-4 backdrop-blur-sm">
    <section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 animate-[fadeIn_.25s_ease-out]" role="dialog" aria-modal="true" aria-labelledby="voice-choice-title">
      <div className="text-center"><div className="mx-auto grid place-items-center w-20 h-20 rounded-full bg-marigold-soft text-marigold"><LuMic size={34}/></div>
        <h1 id="voice-choice-title" className="!text-2xl mt-3">How would you like to use NLPulse?</h1>
        <p className="text-muted mt-1">You can change this later. Voice mode keeps the main patient journey hands-free.</p></div>
      <div className="grid grid-cols-1 gap-3">
        <button className="btn w-full !min-h-14" onClick={startVoice}><LuMic/>{voice.listening ? "Listening… say voice or manual" : "Continue with voice"}</button>
        <button className="btn btn-quiet w-full !min-h-14" onClick={() => { localStorage.setItem("nlpulse_input_mode", "manual"); onChoose("manual"); }}>Use buttons manually</button>
      </div>
      {voice.listening && <p className="text-center text-teal font-semibold" aria-live="polite">{voice.interim || "Listening…"}</p>}
      {heard && !voice.listening && <p className="text-center text-muted">Heard: “{heard}”</p>}
      {voice.error && <p className="text-sm text-muted">{voice.error} You can use the buttons instead.</p>}
    </section>
  </div>;
}

function Root() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!store.get("token"));
  const [lang, setLangState] = useState(store.get("lang") || "en");
  const [voice, setVoice] = useState(false);
  const [inputMode, setInputMode] = useState<string | null>(() => localStorage.getItem("nlpulse_input_mode"));
  const [llm, setLlm] = useState("");
  const setLang = (l: string) => { setLangState(l); store.set("lang", l); document.documentElement.lang = l; };
  const setSession = (u: User | null, token?: string) => {
    if (token) store.set("token", token);
    if (!u) store.set("token", null);
    if (u && !store.get("lang")) setLang(u.language);
    setUser(u);
  };
  useEffect(() => {
    const restore = () => { if (store.get("token")) api<User>("/me").then(setUser).catch(() => {}).finally(() => setReady(true)); };
    restore();
    window.addEventListener("online", restore);
    api("/capabilities").then((c) => setLlm(c.llm)).catch(() => {});
    const out = () => setUser(null);
    window.addEventListener("signed-out", out);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { window.removeEventListener("signed-out", out); window.removeEventListener("online", restore); };
  }, []);
  if (!ready) return <p className="p-6">Opening NLPulse. For a medical emergency call <a className="underline" href="tel:108">108</a>.</p>;
  const chooseMode = (mode: "voice" | "manual") => { setInputMode(mode); localStorage.setItem("nlpulse_input_mode", mode); };
  return <App.Provider value={{ user, lang, setLang, setSession, openVoice: () => setVoice(true), llm }}>
    <Shell />{inputMode === null && <VoiceModeChoice onChoose={chooseMode} />}{voice && <VoiceAssistant onClose={() => setVoice(false)} />}
  </App.Provider>;
}

createRoot(document.getElementById("root")!).render(<Root />);
