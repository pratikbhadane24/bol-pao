# Bol Pao

Daily speech practice at home, in English and Hindi, done entirely by voice.

- **Children with speech delay:** a 2-minute speech check, then a daily picture game. The app listens to how each word is said and coaches the sound that went wrong ("you said tat, try the k sound").
- **Stroke survivors with aphasia:** naming everyday objects and finishing familiar songs, with longer pauses and gentle hints.
- **Therapists:** one dashboard for every family, with flagged recordings to listen to and a weekly summary.

Live demo: https://bolpao.velocityvest.app (allow the microphone; no login, demo data only)

## Run it

```bash
docker compose up --build
```

Open http://localhost:3000. It starts without any keys and shows "Voice key not set". For voice, copy `.env.example` to `.env`, add a [Sarvam](https://dashboard.sarvam.ai) key, and run `docker compose up -d --force-recreate app`.

The app lives in `bol-pao/`. Development, tests and architecture: [bol-pao/README.md](bol-pao/README.md).

Built for *India Runs on Voice* (Scaler × Wispr Flow). Speech by Sarvam AI.
