import { z } from "zod";

export const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

export const LangSchema = z.enum(["en-IN", "hi-IN"]);
export const LevelSchema = z.enum(["word", "phrase", "sentence"]);
// Lowercased: Postgres matches either case, but recording folders on disk are case-sensitive.
export const IdSchema = z.string().uuid().transform((s) => s.toLowerCase());
export const RedFlagSchema = z.enum(["no_response_to_name", "lost_words", "hearing_concern", "swallowing"]);

export const SttFields = z.object({ lang: LangSchema, mode: z.enum(["verbatim", "transcribe"]) });

export const AttemptFields = z.object({
  profileId: IdSchema,
  sessionId: IdSchema,
  itemId: z.string().min(1).max(64),
  level: LevelSchema,
});

export const TtsBody = z.object({
  text: z.string().trim().min(1).max(300),
  lang: LangSchema,
  pace: z.number().min(0.5).max(2).optional(),
});

export const ProfileBody = z.object({
  kind: z.enum(["child", "stroke"]),
  name: z.string().trim().min(1).max(60),
  ageYears: z.number().positive().max(120).nullable(),
  lang: LangSchema,
  flags: z.array(RedFlagSchema).max(4),
});

export const SessionBody = z.object({ profileId: IdSchema, type: z.enum(["screening", "practice", "stroke"]) });
export const ScreeningBody = z.object({ profileId: IdSchema, sessionId: IdSchema });
export const ReviewBody = z.object({ note: z.string().trim().max(1000) });

export const CoachBody = z.object({
  itemTarget: z.string().min(1).max(100),
  heard: z.string().max(300),
  sound: z.string().min(1).max(8),
  lang: LangSchema,
});

export const ProfileLangBody = z.object({ lang: LangSchema });
export const IntentBody = z.object({ text: z.string().max(500), lang: LangSchema });
export const SummaryBody = z.object({ profileId: IdSchema });
