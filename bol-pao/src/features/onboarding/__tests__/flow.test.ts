import { describe, expect, it } from "vitest";
import { advance, initialState, parseNameAge, promptFor, type OnboardState } from "@/features/onboarding/flow";

describe("parseNameAge", () => {
  it.each([
    ["Aarav, three and a half", "Aarav", 3.5],
    ["aarav 4 saal", "Aarav", 4],
    ["he is two", null, 2],
    ["My son's name is Kabir and he is 5 years old", "Kabir", 5],
    ["Ramesh, sixty four", "Ramesh", 64],
    ["Priya", "Priya", null],
    ["", null, null],
    ["मेरे बेटे का नाम आरव है, वो तीन साल का है", "आरव", 3],
    ["मीरा, साढ़े तीन साल", "मीरा", 3.5],
    ["बेटी का नाम सान्वी, ढाई साल", "सान्वी", 2.5],
    ["रमेश जी, चौंसठ साल", "रमेश", 64],
    ["सुरेश, अ\u095Cसठ साल", "सुरेश", 68],
    ["मेरी माँ का नाम सरला है, सत्तर साल", "सरला", 70],
    ["मेरे बच्चे का नाम आरव है, तीन साल", "आरव", 3],
    ["उसका नाम मीरा है, चार साल", "मीरा", 4],
    ["चाँदनी, पाँच साल", "चाँदनी", 5],
    ["Aarav do saal ka", "Aarav", 2],
    ["कबीर, पैंतालीस साल", "कबीर", 45],
    ["रीना, ३ साल", "रीना", 3],
    ["रमेश, सत्तासी साल", "रमेश", 87],
    ["mera beta Kabir hai, paanch saal ka", "Kabir", 5],
  ])("%j → %s, %s", (text, name, age) => {
    expect(parseNameAge(text)).toEqual({ name, ageYears: age });
  });
});

const run = (state: OnboardState, ...inputs: Array<[string | null, string]>) =>
  inputs.reduce((s, [intent, transcript]) => advance(s, { intent: intent as never, transcript }), state);

describe("onboarding flow", () => {
  it("child happy path collects flags", () => {
    const end = run(
      initialState("child"),
      ["yes", "yes"],
      [null, "Aarav, three and a half"],
      ["yes", "yes"],
      ["no", "no"],
      ["yes", "yes he did"],
      ["no", "no"],
    );
    expect(end.step).toBe("done");
    expect(end).toMatchObject({ name: "Aarav", ageYears: 3.5 });
    expect(end.flags).toEqual(["no_response_to_name", "lost_words"]);
  });

  it("asks name and age again when the parent says it was wrong", () => {
    const s = run(initialState("child"), ["yes", "yes"], [null, "Aarav 3"], ["no", "no"]);
    expect(s.step).toBe("nameAge");
    expect(s.name).toBeNull();
  });

  it("declining consent ends without a profile", () => {
    expect(run(initialState("child"), ["no", "no"]).step).toBe("declined");
  });

  it("re-asks the same step when the answer is not understood", () => {
    const s = run(initialState("child"), ["yes", "yes"], [null, "umm"]);
    expect(s.step).toBe("nameAge");
    expect(s.retries).toBe(1);
  });

  it("stroke path asks about swallowing and records the flag", () => {
    const end = run(initialState("stroke"), ["yes", "yes"], [null, "Ramesh sixty four"], ["yes", "yes"], ["yes", "yes"]);
    expect(end.step).toBe("done");
    expect(end.flags).toEqual(["swallowing"]);
  });

  it("hearing concerns become a hearing_concern flag", () => {
    const end = run(initialState("child"), ["yes", "yes"], [null, "Aarav 3"], ["yes", "yes"], ["yes", "yes"], ["no", "no"], ["yes", "yes"]);
    expect(end.flags).toEqual(["hearing_concern"]);
  });

  it("maps steps to prompts", () => {
    expect(promptFor({ ...initialState("child"), step: "nameAge" })).toBe("askNameAge");
    expect(promptFor({ ...initialState("stroke"), step: "nameAge" })).toBe("askPatientNameAge");
    expect(promptFor({ ...initialState("child"), step: "confirm", ageYears: 3 })).toBe("confirmNameAge");
    expect(promptFor({ ...initialState("stroke"), step: "confirm", ageYears: null })).toBe("confirmName");
    expect(promptFor({ ...initialState("stroke"), step: "swallowing" })).toBe("askSwallowing");
  });
});
