import type { Mic } from "./listen";

const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

function pickMime(): string | undefined {
  return MIME_CANDIDATES.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
}

function stopTracks(stream: MediaStream): void {
  stream.getTracks().forEach((t) => t.stop());
}

function buildMic(stream: MediaStream): Mic {
  const ctx = new AudioContext();
  void ctx.resume?.();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const buffer = new Float32Array(analyser.fftSize);
  const mime = pickMime();
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const collected = () => new Blob(chunks, { type: recorder.mimeType || "audio/webm" });

  return {
    sampleRate: ctx.sampleRate,
    read: () => {
      analyser.getFloatTimeDomainData(buffer);
      return buffer;
    },
    start: () => recorder.start(),
    stop: () =>
      new Promise<Blob>((resolve) => {
        if (recorder.state === "inactive") return resolve(collected());
        recorder.onstop = () => resolve(collected());
        recorder.onerror = () => resolve(collected());
        recorder.stop();
      }),
    close: () => {
      stopTracks(stream);
      void ctx.close();
    },
  };
}

/** Opens the microphone with a level analyser and a MediaRecorder. Browser only. */
export async function openBrowserMic(): Promise<Mic> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
  });
  try {
    return buildMic(stream);
  } catch (err) {
    stopTracks(stream);
    throw err;
  }
}
