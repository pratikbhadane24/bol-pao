import { describe, expect, it, vi } from "vitest";
import { MAX_RECORDING_MS, SILENCE_TIMEOUT_MS, runListen, type Mic } from "@/audio/listen";

const RATE = 16000;
const tone = (hz: number) => Float32Array.from({ length: 2048 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * hz * i) / RATE));
const quiet = () => new Float32Array(2048);
const loud = () => Float32Array.from({ length: 2048 }, (_, i) => (i % 2 ? 0.5 : -0.5));

function fakeMic(frameAt: (ms: number) => Float32Array) {
  let now = 0;
  const mic: Mic & { stopped: boolean; closed: boolean } = {
    sampleRate: RATE,
    stopped: false,
    closed: false,
    read: () => frameAt(now),
    start: vi.fn(),
    stop: vi.fn(async () => {
      mic.stopped = true;
      return new Blob(["audio"], { type: "audio/webm" });
    }),
    close: vi.fn(() => {
      mic.closed = true;
    }),
  };
  const clock = { now: () => now, sleep: async (ms: number) => void (now += ms) };
  return { mic, clock, elapsed: () => now };
}

describe("runListen", () => {
  it("returns mic_denied when permission is refused", async () => {
    const err = Object.assign(new Error("denied"), { name: "NotAllowedError" });
    const out = await runListen({ openMic: () => Promise.reject(err), mode: "child" });
    expect(out).toEqual({ kind: "mic_denied" });
  });

  it("returns too_noisy when the room is loud before recording", async () => {
    const { mic, clock } = fakeMic(() => loud());
    const out = await runListen({ openMic: async () => mic, mode: "child", checkNoise: true, ...clock });
    expect(out).toEqual({ kind: "too_noisy" });
    expect(mic.closed).toBe(true);
  });

  it.each([
    ["child", SILENCE_TIMEOUT_MS.child],
    ["stroke", SILENCE_TIMEOUT_MS.stroke],
  ] as const)("gives up after %s silence timeout", async (mode, timeout) => {
    const { mic, clock, elapsed } = fakeMic(() => quiet());
    const out = await runListen({ openMic: async () => mic, mode, ...clock });
    expect(out).toEqual({ kind: "silence" });
    expect(elapsed()).toBeGreaterThanOrEqual(timeout);
    expect(elapsed()).toBeLessThan(timeout + 500);
    expect(mic.closed).toBe(true);
  });

  it("stops 1.2s after speech ends and reports median pitch", async () => {
    const { mic, clock, elapsed } = fakeMic((ms) => (ms >= 500 && ms < 1500 ? tone(300) : quiet()));
    const out = await runListen({ openMic: async () => mic, mode: "child", ...clock });
    expect(out.kind).toBe("audio");
    if (out.kind === "audio") expect(Math.abs((out.medianPitchHz ?? 0) - 300)).toBeLessThan(15);
    expect(elapsed()).toBeGreaterThanOrEqual(2700);
    expect(elapsed()).toBeLessThan(3000);
    expect(mic.stopped).toBe(true);
  });

  it("caps a recording at 25 seconds", async () => {
    const { mic, clock, elapsed } = fakeMic(() => tone(200));
    const out = await runListen({ openMic: async () => mic, mode: "child", ...clock });
    expect(out.kind).toBe("audio");
    expect(elapsed()).toBeGreaterThanOrEqual(MAX_RECORDING_MS);
    expect(elapsed()).toBeLessThan(MAX_RECORDING_MS + 200);
  });
});
