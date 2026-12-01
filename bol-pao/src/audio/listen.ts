import { isSilent, isTooNoisy, rmsDbfs } from "./levels";
import { estimatePitchHz, median } from "./pitch";

export const MAX_RECORDING_MS = 25_000;
export const SILENCE_TIMEOUT_MS = { child: 6_000, stroke: 8_000, parent: 6_000 } as const;
export const END_OF_SPEECH_MS = 1_200;
export const NOISE_CHECK_MS = 1_000;
const POLL_MS = 100;

export type ListenMode = keyof typeof SILENCE_TIMEOUT_MS;

export type VoiceTurn =
  | { kind: "audio"; blob: Blob; medianPitchHz: number | null }
  | { kind: "silence" }
  | { kind: "too_noisy" }
  | { kind: "mic_denied" };

export interface Mic {
  readonly sampleRate: number;
  read(): Float32Array;
  start(): void;
  stop(): Promise<Blob>;
  close(): void;
}

export interface ListenOptions {
  readonly openMic: () => Promise<Mic>;
  readonly mode: ListenMode;
  readonly checkNoise?: boolean;
  readonly now?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
}

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function roomIsNoisy(mic: Mic, now: () => number, sleep: (ms: number) => Promise<void>): Promise<boolean> {
  const start = now();
  const levels: number[] = [];
  while (now() - start < NOISE_CHECK_MS) {
    await sleep(POLL_MS);
    levels.push(rmsDbfs(mic.read()));
  }
  const finite = levels.filter(Number.isFinite);
  const avg = finite.length ? finite.reduce((a, b) => a + b, 0) / finite.length : -Infinity;
  return isTooNoisy(avg);
}

async function record(mic: Mic, opts: Required<Pick<ListenOptions, "mode" | "now" | "sleep">>): Promise<VoiceTurn> {
  const pitches: number[] = [];
  let lastVoiceAt: number | null = null;
  const t0 = opts.now();
  mic.start();
  for (;;) {
    await opts.sleep(POLL_MS);
    const t = opts.now() - t0;
    const frame = mic.read();
    if (!isSilent(rmsDbfs(frame))) {
      lastVoiceAt = t;
      const hz = estimatePitchHz(frame, mic.sampleRate);
      if (hz !== null) pitches.push(hz);
    }
    const speechEnded = lastVoiceAt !== null && t - lastVoiceAt > END_OF_SPEECH_MS;
    const timedOut = lastVoiceAt === null && t >= SILENCE_TIMEOUT_MS[opts.mode];
    if (speechEnded || timedOut || t >= MAX_RECORDING_MS) break;
  }
  const blob = await mic.stop();
  return lastVoiceAt === null ? { kind: "silence" } : { kind: "audio", blob, medianPitchHz: median(pitches) };
}

export async function runListen(opts: ListenOptions): Promise<VoiceTurn> {
  const now = opts.now ?? (() => Date.now());
  const sleep = opts.sleep ?? realSleep;
  let mic: Mic;
  try {
    mic = await opts.openMic();
  } catch {
    return { kind: "mic_denied" };
  }
  try {
    if (opts.checkNoise && (await roomIsNoisy(mic, now, sleep))) return { kind: "too_noisy" };
    return await record(mic, { mode: opts.mode, now, sleep });
  } finally {
    mic.close();
  }
}
