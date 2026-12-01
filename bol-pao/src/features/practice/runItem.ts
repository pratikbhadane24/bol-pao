import { isLikelyAdult } from "@/audio/pitch";
import type { VoiceTurn } from "@/audio/listen";
import { fillLine } from "@/content";
import type { LanguagePack, PracticeItem } from "@/content/types";
import type { AttemptResult } from "@/domain/scoring";

export const MAX_ATTEMPTS = 2;
const MAX_UNCLEAR = 2;
const MAX_NOISE_RETRIES = 2;
const MAX_SILENCES = 3;
const MAX_ADULT_PROMPTS = 2;
const SONG_PACE = 0.8;

export class MicDeniedError extends Error {
  constructor() {
    super("Microphone permission denied");
    this.name = "MicDeniedError";
  }
}

export interface RunItemDeps {
  speak(text: string, pace?: number): Promise<void>;
  listen(opts: { checkNoise: boolean }): Promise<VoiceTurn>;
  submitAttempt(blob: Blob, item: PracticeItem): Promise<{ result: AttemptResult; serviceIssue: boolean }>;
  getTip(item: PracticeItem, result: AttemptResult): Promise<string>;
}

export interface RunItemContext {
  readonly profile: { readonly name: string; readonly kind: "child" | "stroke" };
  readonly pack: LanguagePack;
  readonly mode: "screening" | "practice" | "stroke";
}

interface Counters {
  attempts: number;
  unclear: number;
  noise: number;
  silence: number;
  adult: number;
}

type Step = { done: true; value: AttemptResult | null } | { done: false };
const CONTINUE: Step = { done: false };
const finish = (value: AttemptResult | null): Step => ({ done: true, value });

async function speakPrompt(deps: RunItemDeps, item: PracticeItem, ctx: RunItemContext): Promise<void> {
  if (item.cue) await deps.speak(item.cue, SONG_PACE);
  else await deps.speak(fillLine(ctx.pack.lines.whatIsThis, { name: ctx.profile.name }));
}

async function onSilence(deps: RunItemDeps, item: PracticeItem, ctx: RunItemContext, c: Counters): Promise<Step> {
  c.silence += 1;
  if (c.silence >= MAX_SILENCES) {
    await deps.speak(ctx.pack.lines.moveOn);
    return finish(null);
  }
  if (c.silence === 2 && ctx.mode === "stroke") {
    await deps.speak(fillLine(ctx.pack.lines.strokeHint, { sound: item.sounds[0] ?? "", target: item.target }));
  } else if (c.silence === 2) {
    await speakPrompt(deps, item, ctx);
  } else {
    await deps.speak(ctx.pack.lines.silenceRetry);
  }
  return CONTINUE;
}

async function onScored(deps: RunItemDeps, item: PracticeItem, ctx: RunItemContext, c: Counters, result: AttemptResult): Promise<Step> {
  const { lines } = ctx.pack;
  if (result.outcome === "unclear") {
    c.unclear += 1;
    if (c.unclear >= MAX_UNCLEAR) {
      await deps.speak(lines.moveOn);
      return finish(null);
    }
    await deps.speak(lines.tryAgain);
    return CONTINUE;
  }
  if (ctx.mode === "screening") {
    await deps.speak(lines.thankYou);
    return finish(result);
  }
  if (result.outcome === "correct") {
    await deps.speak(fillLine(lines.wellDone, { name: ctx.profile.name }));
    return finish(result);
  }
  c.attempts += 1;
  if (c.attempts >= MAX_ATTEMPTS) {
    await deps.speak(lines.moveOn);
    return finish(result);
  }
  await deps.speak(await deps.getTip(item, result));
  return CONTINUE;
}

async function onAudio(deps: RunItemDeps, item: PracticeItem, ctx: RunItemContext, c: Counters, turn: Extract<VoiceTurn, { kind: "audio" }>): Promise<Step> {
  const adultVoice = ctx.profile.kind === "child" && turn.medianPitchHz !== null && isLikelyAdult(turn.medianPitchHz);
  if (adultVoice && c.adult < MAX_ADULT_PROMPTS) {
    c.adult += 1;
    await deps.speak(fillLine(ctx.pack.lines.adultAnswered, { name: ctx.profile.name }));
    return CONTINUE;
  }
  const { result, serviceIssue } = await deps.submitAttempt(turn.blob, item);
  if (serviceIssue) {
    await deps.speak(ctx.pack.lines.serviceError);
    return finish(null);
  }
  return onScored(deps, item, ctx, c, result);
}

async function onTurn(deps: RunItemDeps, item: PracticeItem, ctx: RunItemContext, c: Counters, turn: VoiceTurn): Promise<Step> {
  switch (turn.kind) {
    case "mic_denied":
      throw new MicDeniedError();
    case "too_noisy":
      c.noise += 1;
      if (c.noise > MAX_NOISE_RETRIES) return finish(null);
      await deps.speak(ctx.pack.lines.tooNoisy);
      return CONTINUE;
    case "silence":
      return onSilence(deps, item, ctx, c);
    case "audio":
      return onAudio(deps, item, ctx, c, turn);
  }
}

/** Runs one practice card end to end: prompt, listen, score, respond. Returns null if skipped. */
export async function runItem(deps: RunItemDeps, item: PracticeItem, ctx: RunItemContext): Promise<AttemptResult | null> {
  const counters: Counters = { attempts: 0, unclear: 0, noise: 0, silence: 0, adult: 0 };
  await speakPrompt(deps, item, ctx);
  let first = true;
  for (;;) {
    const turn = await deps.listen({ checkNoise: first });
    first = false;
    const step = await onTurn(deps, item, ctx, counters, turn);
    if (step.done) return step.value;
  }
}
