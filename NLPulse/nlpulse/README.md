# NLPulse

Voice-first healthcare in Indian languages: emergency help, doctor booking, doctor-approved medical reports,
health guidance and face-to-face translation. One installable web app for phones and laptops.

![Patient home on a phone](docs/screenshots/home.png)

## Start it

You need Docker with Compose.

```bash
docker compose up --build
```

Open **http://localhost:3000** and tap **Demo patient** or **Demo doctor**.
No `.env` file or secret key is needed. `docker compose down -v` erases all data.

## Try it in five minutes

1. **Demo patient** → *Speak* → type or say "itchy rash on my arm since 3 days" → answer the questions →
   confirm the summary → book → pay with *Use test success*.
2. **Book a visit** → choose voice or typing for symptoms → confirm the bilingual intake summary aloud → pay.\n3. **Visits → History** → *Unlock report* → pay → read, listen, print.
4. **Account / Patient Details** → store age, gender, allergies, accessibility needs, ongoing conditions and relevant history. Doctors see these details in the report.\n5. **Emergency help** → allow location.
6. Sign out → **Demo doctor** → *Write report* → add **Amoxicillin** (the patient is allergic to penicillin,
   so it is blocked) → change to Paracetamol → save → review → listen → verify "Ravi Kumar", 1988 → finalise.
7. Video call: open the demo patient in one browser and the demo doctor in a private window, then *Join call* on both.

## What works without any key

| Feature | Without a key | With `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` |
|---|---|---|
| Voice-first startup, input and read-aloud | Browser speech engine; prefers Indian/South-Indian voices when installed | Same |
| Health guidance | Built-in library (9 topics, English answers) | Open questions in the chosen language |
| Translation | 15 consultation sentences in en, hi, kn, te, ta, plus saved corrections | Free-form text in all 9 languages |
| Intent, emergency detection, symptom routing, prescription checks | Rules | Same (AI never overrides them) |
| Maps | OpenStreetMap (internet needed) | Same |
| Payments | Built-in sandbox | Same |

## Configuration

Copy `.env.example` to `.env` to change anything, then restart.

## Use it on a phone

Browsers allow the microphone, camera, location and app installation only on `localhost` or **HTTPS**.
Opening `http://<laptop-ip>:3000` on a phone shows the app, but those features stay off.
Deploy it with HTTPS (see [Deployment](docs/DEPLOYMENT.md)), then choose **Install app** (Android Chrome)
or **Add to Home Screen** (iPhone Safari).

Voice input works best in Chrome or Edge and needs internet. Firefox has no voice input; typing always works.
Spoken playback depends on the voices installed on the device.

## Tests

```bash
python3 tests/e2e.py http://localhost:3000     # 65 end-to-end checks, standard library only
```

The same checks run on every push through GitHub Actions.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API](docs/API.md) (interactive version at `/api/docs`)
- [Database](docs/DATABASE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Requirement coverage and known limits](docs/REQUIREMENTS.md)

## Stack

React 19 + TypeScript + Tailwind CSS (bundled with esbuild), Python FastAPI, PostgreSQL 16, WebRTC.

## Important

This is a prototype, not a medical device. Sample doctors, hospital and patients are fictional.
The AI does not diagnose or prescribe. In an emergency in India call **108** or **112**.
