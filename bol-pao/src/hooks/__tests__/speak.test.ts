import { afterEach, describe, expect, it, vi } from "vitest";
import { speakText } from "@/hooks/speak";

describe("speakText", () => {
  it("calls fetch without a receiver, like window.fetch requires (no Illegal invocation)", async () => {
    const strictFetch = vi.fn(function (this: unknown) {
      if (this !== undefined && this !== globalThis) throw new TypeError("Illegal invocation");
      return Promise.resolve(
        new Response(JSON.stringify({ success: true, data: { audioBase64: "AA==", mime: "audio/mpeg" } })),
      );
    }) as unknown as typeof fetch;
    const playAudio = vi.fn().mockResolvedValue(undefined);
    const fallbackSpeak = vi.fn().mockResolvedValue(undefined);
    await speakText("hi", "en-IN", { fetch: strictFetch, playAudio, fallbackSpeak });
    expect(playAudio).toHaveBeenCalledWith("data:audio/mpeg;base64,AA==");
    expect(fallbackSpeak).not.toHaveBeenCalled();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("plays Sarvam audio when the TTS route succeeds", async () => {
    const play = vi.fn(async () => undefined);
    const fetchFn = vi.fn(async () => Response.json({ success: true, data: { audioBase64: "QUJD", mime: "audio/mpeg" }, error: null }));
    await speakText("Hello", "en-IN", { fetch: fetchFn, playAudio: play, fallbackSpeak: vi.fn() });
    expect(fetchFn).toHaveBeenCalledWith("/api/tts", expect.objectContaining({ method: "POST" }));
    expect(play).toHaveBeenCalledWith("data:audio/mpeg;base64,QUJD");
  });

  it("falls back to the browser voice when TTS fails", async () => {
    const fallback = vi.fn(async () => undefined);
    const fetchFn = vi.fn(async () => Response.json({ success: false, data: null, error: "x" }, { status: 502 }));
    await speakText("Hello", "en-IN", { fetch: fetchFn, playAudio: vi.fn(), fallbackSpeak: fallback });
    expect(fallback).toHaveBeenCalledWith("Hello", "en-IN");
  });

  it("falls back when audio playback is blocked", async () => {
    const fallback = vi.fn(async () => undefined);
    const fetchFn = vi.fn(async () => Response.json({ success: true, data: { audioBase64: "QUJD", mime: "audio/mpeg" }, error: null }));
    await speakText("Hi", "en-IN", { fetch: fetchFn, playAudio: vi.fn(async () => Promise.reject(new Error("blocked"))), fallbackSpeak: fallback });
    expect(fallback).toHaveBeenCalled();
  });
});

describe("browser playback helpers", () => {
  it("playAudioElement resolves when the audio ends", async () => {
    const { playAudioElement } = await import("@/hooks/speak");
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
      setTimeout(() => this.onended?.(new Event("ended")), 0);
      return Promise.resolve();
    });
    await expect(playAudioElement("data:audio/mpeg;base64,AA")).resolves.toBeUndefined();
    play.mockRestore();
  });

  it("browserSpeak resolves even without speech synthesis", async () => {
    const { browserSpeak } = await import("@/hooks/speak");
    vi.stubGlobal("speechSynthesis", undefined);
    await expect(browserSpeak("hi", "en-IN")).resolves.toBeUndefined();
  });

  it("browserSpeak resolves when the utterance ends", async () => {
    const { browserSpeak } = await import("@/hooks/speak");
    vi.stubGlobal("SpeechSynthesisUtterance", class { onend?: () => void; lang = ""; rate = 1; constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", { speak: (u: { onend?: () => void }) => setTimeout(() => u.onend?.(), 0) });
    await expect(browserSpeak("hi", "en-IN")).resolves.toBeUndefined();
  });
});
