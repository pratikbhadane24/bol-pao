import { afterEach, describe, expect, it, vi } from "vitest";
import { openBrowserMic } from "@/audio/browserMic";

function fakeStream() {
  const track = { stop: vi.fn() };
  return { track, stream: { getTracks: () => [track] } as unknown as MediaStream };
}

class FakeAnalyser {
  fftSize = 2048;
  getFloatTimeDomainData() {}
}
class FakeContext {
  sampleRate = 16000;
  createAnalyser() {
    return new FakeAnalyser();
  }
  createMediaStreamSource() {
    return { connect: () => undefined };
  }
  close = vi.fn(async () => undefined);
}

class FakeRecorder {
  static isTypeSupported = () => true;
  state = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  start() {
    this.state = "recording";
  }
  stop() {
    setTimeout(() => this.onerror?.(), 0);
  }
}

describe("openBrowserMic", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("stops the mic tracks when audio setup fails after permission", async () => {
    const { track, stream } = fakeStream();
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: async () => stream } });
    vi.stubGlobal("AudioContext", class {
      constructor() {
        throw new Error("no audio");
      }
    });
    await expect(openBrowserMic()).rejects.toThrow("no audio");
    expect(track.stop).toHaveBeenCalled();
  });

  it("stop() still resolves when the recorder errors", async () => {
    const { stream } = fakeStream();
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: async () => stream } });
    vi.stubGlobal("AudioContext", FakeContext);
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    const mic = await openBrowserMic();
    mic.start();
    await expect(mic.stop()).resolves.toBeInstanceOf(Blob);
  });
});
