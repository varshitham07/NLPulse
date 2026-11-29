// Sign in, registration, terms, and the signed-in person's settings.
import { useState } from "react";
import { LuMic, LuSiren, LuStethoscope, LuUserRound } from "react-icons/lu";
import { api, go, LANGUAGES, SPECIALTIES } from "../lib";
import { Field, Note, Sheet, useApp, useT, Wave } from "../ui";

function Terms({ onClose }: { onClose: () => void }) {
  return <Sheet title="Terms and privacy" onClose={onClose}><div className="panel space-y-3">
    <p>NLPulse is a prototype. It is not a medical device, and sample doctors and hospitals are fictional.</p>
    <p>AI features give general information and translation. They do not diagnose or prescribe, and they can be wrong. Only a registered doctor may diagnose and prescribe.</p>
    <p>We store your account, bookings, symptoms, reports and saved transcripts to provide the service. Health text is encrypted in the database. A doctor sees your details only when you book them and agree.</p>
    <p>Voice recognition is done by your browser, which may send audio to its provider. If an AI key is configured, text you ask to translate or discuss is sent to that AI provider.</p>
    <p>Doctors must verify patient identity, obtain consent, check allergies and interactions, and approve every report themselves.</p>
    <p>In an emergency call 108 or 112. Do not rely on this app alone.</p></div></Sheet>;
}

export function Auth() {
  const { setSession, lang } = useApp();
  const t = useT();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [role, setRole] = useState("patient");
  const [f, setF] = useState({ name: "", email: "", password: "", birth_year: "", gender: "", disabilities: "", ongoing_conditions: "", medical_history: "", specialty: "General Medicine", registration_no: "", accept_terms: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [terms, setTerms] = useState(false);
  const enter = async (path: string, body?: unknown) => {
    setBusy(true); setError("");
    try { const r = await api(path, { method: "POST", body }); setSession(r.user, r.token); go("/"); }
    catch (e: any) { setError(e.message); }
    setBusy(false);
  };
  const input = (k: "name" | "email" | "password" | "birth_year" | "gender" | "disabilities" | "ongoing_conditions" | "medical_history" | "registration_no", label: string, props: any = {}) =>
    <Field label={label}><input className="field" required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></Field>;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-8 md:pt-6 items-start">
      <div className="space-y-4">
        <section className="rounded-3xl bg-ink text-white p-6 md:p-10">
          <div className="text-marigold"><Wave on={false} /></div>
          <h1 className="md:!text-5xl max-w-[16ch] mt-2">Healthcare that speaks your language</h1>
          <p className="mt-3 text-lg opacity-90">ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ। अपनी भाषा में बोलिए। మీ భాషలో మాట్లాడండి. உங்கள் மொழியில் பேசுங்கள்.</p>
          <ul className="mt-5 space-y-2"><li className="flex gap-3"><LuMic className="mt-1 text-marigold" />Speak to find help, book a doctor or ask a health question</li><li className="flex gap-3"><LuStethoscope className="mt-1 text-marigold" />Doctor-approved reports with prescription safety checks</li></ul>
        </section>
        <a href="#/emergency" className="btn btn-alert w-full !min-h-14 !text-lg"><LuSiren />{t("Emergency help")}</a>
      </div>
      <section className="panel space-y-3">
        <h2>Try it now</h2>
        <div className="grid grid-cols-2 gap-2"><button className="btn" disabled={busy} onClick={() => enter("/auth/demo/patient")}><LuUserRound />Demo patient</button><button className="btn !bg-ink" disabled={busy} onClick={() => enter("/auth/demo/doctor")}><LuStethoscope />Demo doctor</button></div>
        <div className="flex gap-2 pt-3 border-t border-line">{[["in", "Sign in"], ["up", "Create account"]].map(([v, l]) => <button key={v} className="chip" aria-pressed={mode === v} onClick={() => { setMode(v as any); setError(""); }}>{l}</button>)}</div>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); enter(mode === "in" ? "/auth/login" : "/auth/register", mode === "in" ? { email: f.email, password: f.password } : { ...f, role, language: lang, birth_year: Number(f.birth_year) || null }); }}>
          {mode === "up" && <><div className="flex gap-2">{[["patient", "I am a patient"], ["doctor", "I am a doctor"]].map(([v, l]) => <button type="button" key={v} className="chip" aria-pressed={role === v} onClick={() => setRole(v)}>{l}</button>)}</div>
            {input("name", "Full name", { autoComplete: "name", minLength: 2 })}</>}
          {input("email", "Email", { type: "email", autoComplete: "email" })}
          {input("password", "Password", { type: "password", minLength: mode === "up" ? 8 : 1, autoComplete: mode === "up" ? "new-password" : "current-password" })}
          {mode === "up" && role === "patient" && input("birth_year", "Year of birth", { inputMode: "numeric", pattern: "(19|20)\\d{2}" })}\n            {mode === "up" && role === "patient" && <><Field label="Gender"><select className="field" value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select></Field>{input("disabilities", "Disabilities or accessibility needs", { placeholder: "Optional" })}{input("ongoing_conditions", "Current / ongoing health conditions", { placeholder: "e.g. asthma, diabetes" })}{input("medical_history", "Relevant medical history", { placeholder: "Previous major illnesses, surgeries, etc." })}</>}
          {mode === "up" && role === "doctor" && <><Field label="Specialty"><select className="field" value={f.specialty} onChange={(e) => setF({ ...f, specialty: e.target.value })}>{SPECIALTIES.map((s) => <option key={s}>{s}</option>)}</select></Field>{input("registration_no", "Medical registration number")}</>}
          {mode === "up" && <label className="flex gap-3"><input type="checkbox" required className="w-5 h-5 mt-1 accent-teal" checked={f.accept_terms} onChange={(e) => setF({ ...f, accept_terms: e.target.checked })} /><span>I accept the <button type="button" className="underline" onClick={() => setTerms(true)}>terms and privacy notice</button> and consent to my health data being processed.</span></label>}
          {error && <Note tone="bad">{error}</Note>}
          <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</button>
        </form>
      </section>
      {terms && <Terms onClose={() => setTerms(false)} />}
    </div>
  );
}

export function Account() {
  const { user, setSession, setLang } = useApp();
  const t = useT();
  const [f, setF] = useState({ ...user!, birth_year: user!.birth_year || "" });
  const [message, setMessage] = useState("");
  const [terms, setTerms] = useState(false);
  return (
    <div className="max-w-lg mx-auto space-y-3">
      <h1>{t("Account")}</h1>
      <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); api("/me", { method: "PUT", body: { ...f, birth_year: Number(f.birth_year) || null } }).then((u) => { setSession(u); setLang(u.language); setMessage("Saved."); }).catch((x) => setMessage(x.message)); }}>
        <p className="text-muted">{user!.email}</p>
        <Field label="Full name"><input className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Phone"><input className="field" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Preferred language"><select className="field" value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}>{Object.entries(LANGUAGES).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></Field>
        {user!.role === "patient" && <><Field label="Year of birth"><input className="field" inputMode="numeric" value={f.birth_year} onChange={(e) => setF({ ...f, birth_year: e.target.value })} /></Field>
          <Field label="Medicine allergies" hint="Doctors see this, and it is checked against prescriptions."><input className="field" value={f.allergies} onChange={(e) => setF({ ...f, allergies: e.target.value })} /></Field><Field label="Gender"><select className="field" value={f.gender || ""} onChange={(e) => setF({ ...f, gender: e.target.value })}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select></Field><Field label="Disabilities / accessibility needs"><input className="field" value={f.disabilities || ""} onChange={(e) => setF({ ...f, disabilities: e.target.value })} /></Field><Field label="Current / ongoing conditions"><textarea className="field" rows={2} value={f.ongoing_conditions || ""} onChange={(e) => setF({ ...f, ongoing_conditions: e.target.value })} /></Field><Field label="Relevant medical history"><textarea className="field" rows={2} value={f.medical_history || ""} onChange={(e) => setF({ ...f, medical_history: e.target.value })} /></Field></>}
        <button className="btn w-full">Save changes</button>{message && <p role="status">{message}</p>}
      </form>
      {user!.role === "patient" && <a className="btn btn-quiet w-full" href="#/translate">{t("Translate with your doctor")}</a>}
      <div className="panel"><h3>Install on your phone</h3><p className="text-muted">Android: open the browser menu and choose Install app. iPhone: tap Share, then Add to Home Screen.</p></div>
      <button className="underline min-h-11" onClick={() => setTerms(true)}>Terms and privacy</button>
      <button className="btn !bg-ink w-full" onClick={() => { setSession(null); go("/"); }}>Sign out</button>
      {terms && <Terms onClose={() => setTerms(false)} />}
    </div>
  );
}
