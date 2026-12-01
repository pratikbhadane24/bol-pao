import { test as base, expect, type Page } from "@playwright/test";

export const FAKE_SARVAM = "http://127.0.0.1:4010";

/** Replaces the mic with a short tone per recording, and makes TTS playback finish instantly. */
async function installFakeMedia(page: Page) {
  await page.addInitScript(() => {
    const SPEECH_MS = 600;
    navigator.mediaDevices.getUserMedia = async () => {
      if (sessionStorage.getItem("denyMic") === "1") throw new DOMException("denied", "NotAllowedError");
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.frequency.value = 300;
      const dest = ctx.createMediaStreamDestination();
      osc.connect(dest);
      osc.start(ctx.currentTime + 0.2);
      osc.stop(ctx.currentTime + 0.2 + SPEECH_MS / 1000);
      return dest.stream;
    };
    HTMLMediaElement.prototype.play = function play() {
      setTimeout(() => this.dispatchEvent(new Event("ended")), 20);
      return Promise.resolve();
    };
    window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
      setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 20);
    };
  });
}

export async function queueTranscripts(transcripts: string[]) {
  const res = await fetch(`${FAKE_SARVAM}/__queue`, { method: "POST", body: JSON.stringify({ transcripts }) });
  expect(res.ok).toBe(true);
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await installFakeMedia(page);
    await use(page);
  },
});

export { expect };

export async function createProfile(
  request: import("@playwright/test").APIRequestContext,
  body: { kind: "child" | "stroke"; name: string; ageYears: number | null; lang?: "en-IN" | "hi-IN" },
): Promise<string> {
  const res = await request.post("/api/profiles", { data: { lang: "en-IN", ...body, flags: [] } });
  expect(res.ok()).toBe(true);
  return (await res.json()).data.id as string;
}
