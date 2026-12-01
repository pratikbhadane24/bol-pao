// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { transcribe } from "@/server/sarvam/stt";
import { pickTtsModel, synthesize } from "@/server/sarvam/tts";
import { jsonResponse, mockFetch, stubEnv } from "./helpers";

describe("transcribe", () => {
  beforeEach(stubEnv);
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("posts verbatim saaras:v4 multipart and returns the transcript", async () => {
    const fetch = mockFetch(jsonResponse({ request_id: "r", transcript: "tat", language_code: "en-IN" }));
    const out = await transcribe(new Blob(["a"], { type: "audio/webm" }), { lang: "en-IN", mode: "verbatim" });
    expect(out).toEqual({ transcript: "tat", languageCode: "en-IN" });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://api.sarvam.ai/speech-to-text");
    const body = init.body as FormData;
    expect(body.get("model")).toBe("saaras:v4");
    expect(body.get("mode")).toBe("verbatim");
    expect(body.get("language_code")).toBe("en-IN");
    expect(body.get("file")).toBeInstanceOf(Blob);
  });

  it("drops codec parameters from the browser's mime type, which Sarvam rejects", async () => {
    const fetch = mockFetch(jsonResponse({ request_id: "r", transcript: "cat" }));
    await transcribe(new Blob(["a"], { type: "audio/webm;codecs=opus" }), { lang: "en-IN", mode: "verbatim" });
    const file = (fetch.mock.calls[0][1].body as FormData).get("file") as Blob;
    expect(file.type).toBe("audio/webm");
    expect(await file.text()).toBe("a");
  });
});

describe("tts", () => {
  beforeEach(stubEnv);
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses bulbul:v3 for languages v4-flash lacks", () => {
    expect(pickTtsModel("ml-IN")).toBe("bulbul:v3");
    expect(pickTtsModel("od-IN")).toBe("bulbul:v3");
    expect(pickTtsModel("en-IN")).toBe("bulbul:v4-flash");
    expect(pickTtsModel("hi-IN")).toBe("bulbul:v4-flash");
  });

  it("returns the first base64 audio as mp3", async () => {
    const fetch = mockFetch(jsonResponse({ request_id: "r", audios: ["QUJD"] }));
    const out = await synthesize("Hello", { lang: "en-IN", pace: 0.9 });
    expect(out).toEqual({ audioBase64: "QUJD", mime: "audio/mpeg" });
    const sent = JSON.parse(fetch.mock.calls[0][1].body as string);
    expect(sent).toMatchObject({
      text: "Hello",
      language_code: "en-IN",
      model: "bulbul:v4-flash",
      pace: 0.9,
      output_audio_codec: "mp3",
    });
    expect(typeof sent.speaker).toBe("string");
  });

  it("speaks English to children in Sarvam's kids voice", async () => {
    const fetch = mockFetch(jsonResponse({ request_id: "r", audios: ["QUJD"] }));
    await synthesize("Aarav, what is this?", { lang: "en-IN" });
    expect(JSON.parse(fetch.mock.calls[0][1].body as string).speaker).toBe("nupur_en_kids");
  });
});
