export type LangCode = "en-IN" | "hi-IN";
export type Level = "word" | "phrase" | "sentence";
export type IntentName = "play" | "show_progress" | "delete_data" | "switch_language" | "yes" | "no" | "repeat";

export type LineKey =
  | "greeting" | "askNameAge" | "askPatientNameAge" | "confirmNameAge" | "confirmName" | "askHearing" | "askWordCount" | "askEarInfection"
  | "askLostWords" | "askSwallowing" | "askConsent" | "consentDeclined" | "onboardDone"
  | "whatIsThis" | "wellDone" | "thankYou" | "tryAgain" | "moveOn" | "tooNoisy" | "silenceRetry"
  | "adultAnswered" | "cryingPause" | "screeningOnTrack" | "screeningPractise" | "screeningSpecialist" | "screeningIncomplete"
  | "levelUp" | "serviceError" | "comingSoon" | "dataDeleted" | "confirmDelete" | "strokeHint"
  | "micDenied" | "gameDone" | "hubPrompt";

export interface PracticeItem {
  readonly id: string;
  readonly target: string;
  readonly synonyms: readonly string[];
  readonly sounds: readonly string[];
  readonly level: Level;
  readonly image: string;
  readonly cue?: string;
}

export interface LanguagePack {
  readonly code: LangCode;
  readonly active: boolean;
  readonly label: string;
  readonly lines: Readonly<Record<LineKey, string>>;
  readonly screeningItems: readonly PracticeItem[];
  readonly practiceItems: readonly PracticeItem[];
  readonly strokeItems: readonly PracticeItem[];
  readonly substitutions: Readonly<Record<string, readonly string[]>>;
  readonly soundTips: Readonly<Record<string, string>>;
  readonly intents: Readonly<Record<IntentName, readonly string[]>>;
  /** How each sound label is written when spoken to parents ("k" → "क"). Defaults to the label. */
  readonly soundNames?: Readonly<Record<string, string>>;
  /** Joins two sound names in a sentence. Defaults to "and". */
  readonly andWord?: string;
}
