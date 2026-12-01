import { describe, expect, it } from "vitest";
import { isSilent, isTooNoisy, rmsDbfs } from "@/audio/levels";
import { estimatePitchHz, isLikelyAdult, median } from "@/audio/pitch";

const sine = (hz: number, rate: number, n: number, amp = 1) =>
  Float32Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / rate));

describe("levels", () => {
  it("full-scale sine is about -3 dBFS", () => {
    expect(rmsDbfs(sine(440, 16000, 1600))).toBeCloseTo(-3.01, 1);
  });

  it("silence is -Infinity", () => {
    expect(rmsDbfs(new Float32Array(100))).toBe(-Infinity);
  });

  it("noise and silence thresholds", () => {
    expect(isTooNoisy(-20)).toBe(true);
    expect(isTooNoisy(-40)).toBe(false);
    expect(isSilent(-60)).toBe(true);
    expect(isSilent(-30)).toBe(false);
  });
});

describe("pitch", () => {
  it.each([300, 120, 220])("finds a %i Hz tone within 10 Hz", (hz) => {
    expect(Math.abs((estimatePitchHz(sine(hz, 16000, 2048, 0.5), 16000) ?? 0) - hz)).toBeLessThan(10);
  });

  it("returns null for silence and for white noise", () => {
    expect(estimatePitchHz(new Float32Array(2048), 16000)).toBeNull();
    let seed = 7;
    const noise = Float32Array.from({ length: 2048 }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1);
    expect(estimatePitchHz(noise, 16000)).toBeNull();
  });

  it("adult threshold and median", () => {
    expect(isLikelyAdult(150)).toBe(true);
    expect(isLikelyAdult(300)).toBe(false);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([])).toBeNull();
  });
});
