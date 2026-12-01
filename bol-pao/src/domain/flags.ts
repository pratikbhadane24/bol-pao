export type RedFlag = "no_response_to_name" | "lost_words" | "hearing_concern" | "swallowing";

export interface OnboardingAnswers {
  readonly respondsToName: boolean;
  readonly lostWords: boolean;
  readonly hearingConcern?: boolean;
  readonly swallowingTrouble?: boolean;
}

export function flagsFromOnboarding(answers: OnboardingAnswers): RedFlag[] {
  return [
    ...(answers.respondsToName ? [] : (["no_response_to_name"] as const)),
    ...(answers.lostWords ? (["lost_words"] as const) : []),
    ...(answers.hearingConcern ? (["hearing_concern"] as const) : []),
    ...(answers.swallowingTrouble ? (["swallowing"] as const) : []),
  ];
}
