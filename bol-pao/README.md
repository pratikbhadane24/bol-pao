# Bol Pao

The Bol Pao app: Next.js (App Router) and Postgres, with Sarvam AI for speech-to-text, text-to-speech and short LLM tasks. What it does: [../README.md](../README.md).

## Run it (one command)

From the repo root:

```bash
docker compose up --build      # http://localhost:3000
```

That starts Postgres (schema + two demo families load on first start) and the app. No `.env` is needed: without a key the app opens and shows **"Voice key not set"**. To turn voice on, create `.env` next to `docker-compose.yml`:

```bash
SARVAM_API_KEY=your-key        # https://dashboard.sarvam.ai
```

then `docker compose up -d --force-recreate app`.

## Develop

```bash
cd bol-pao
pnpm install
pnpm db:test                   # Postgres on localhost:54329 with schema + seed
cp .env.example .env.local     # add SARVAM_API_KEY and DATABASE_URL=postgres://bolpao:bolpao@localhost:54329/bolpao
pnpm dev                       # http://localhost:3000
```

| Variable | Default | Purpose |
|---|---|---|
| `SARVAM_API_KEY` | none | Speech-to-text, text-to-speech, LLM. Without it voice is off. |
| `DATABASE_URL` | `postgres://bolpao:bolpao@localhost:5432/bolpao` | Postgres |
| `RECORDINGS_DIR` | `./data/recordings` | Where practice recordings are saved |
| `ALLOW_UNAUTHENTICATED_DEMO` | unset | Must be `true` to serve the API in production (no login) |
| `PUBLIC_DEMO` | unset | `true` on a public server: limits paid voice calls (150 per visitor per 10 min, 2,500 a day in total) and keeps the two demo families from being deleted |

Open it on a phone via `pnpm dev -H 0.0.0.0` (the microphone needs HTTPS or localhost; use a tunnel such as `cloudflared` for a phone).

## Tests

```bash
pnpm db:test         # once: the test database
pnpm test            # unit + route tests + Postgres repo tests (when .env.test.local has DATABASE_URL)
pnpm test:cov        # coverage, enforced at 80% statements/lines
pnpm e2e             # Playwright: real Next.js + Postgres, fake Sarvam, fake microphone
```

For DB integration tests create `.env.test.local` with `DATABASE_URL=postgres://bolpao:bolpao@localhost:54329/bolpao`.

The e2e suite starts `e2e/fake-sarvam.mjs` and points the app at it with `SARVAM_BASE_URL`. Tests push what the "child" says with `queueTranscripts([...])`; the browser's microphone is replaced by a short tone per recording.

## How it works

```
Browser (Next.js PWA)                 Next.js route handlers                 Services
────────────────────                  ──────────────────────                 ────────
mic → noise / silence / pitch checks
     → webm clip ───────────────────► /api/attempts ── verbatim STT ──────► Sarvam saaras:v4
                                        │  scoreAttempt (pure rules)
                                        └─ save attempt + audio ───────────► Postgres + recordings on disk
TTS playback ◄──────────────────────── /api/tts ──────────────────────────► Sarvam Bulbul v4-flash / v3
coaching tip ◄──────────────────────── /api/coach ── routeChat ───────────► deepseek flash ⇄ glm5.3
```

- **Scoring is deterministic.** Sarvam's `verbatim` mode keeps what the child actually said ("tat"). `src/domain/scoring.ts` compares it with the target word, accepted synonyms in the family's languages ("kutta" counts for dog) and known sound swaps, and returns `correct`, `substituted`, `missing` or `unclear`. Unclear speech is never marked wrong; the child is asked to repeat.
- **The LLM only writes words**: coaching tips (checked: ≤ 15 words, never "disorder"/"diagnosis", else a fixed tip), intent parsing when keywords miss, and therapist summaries. Model routing in `src/server/sarvam/router.ts` falls back between DeepSeek Flash and GLM 5.3.
- **Languages are data.** All spoken lines, word lists and sound tips live in `src/content/<lang>.json`. English (`en-IN`) and Hindi (`hi-IN`) are live: pick the language on the home screen, or say "Hindi mein bolo" / "English mein bolo" on a family's page. Hindi answers come back from Sarvam in Devanagari, and scoring maps Devanagari consonants to the same sound labels, so "तैला" for "केला" is a k→t swap.
- **Safety.** A screening is never an unreviewed "all clear"; red flags (no response to name, lost words, hearing concern, swallowing trouble) route to a specialist and turn the family red on the therapist dashboard.

## Limits of this demo

- **No login.** Anyone who can reach the server can read and delete every family's data. The API refuses to run in production unless `ALLOW_UNAUTHENTICATED_DEMO=true`. Add a login and per-family ownership before real users.
- The parent-facing buttons and headings are English in both languages; everything spoken is in the family's language.
- Children's speech recognition accuracy is the main risk; it has not been validated on real child recordings.
