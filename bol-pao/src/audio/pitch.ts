export const ADULT_F0_HZ = 200;
const MIN_HZ = 70;
const MAX_HZ = 500;
const MIN_CORRELATION = 0.6;
const MIN_RMS = 0.01;

function rms(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
}

function correlation(samples: Float32Array, lag: number): number {
  let num = 0;
  let a = 0;
  let b = 0;
  for (let i = 0; i + lag < samples.length; i++) {
    num += samples[i] * samples[i + lag];
    a += samples[i] * samples[i];
    b += samples[i + lag] * samples[i + lag];
  }
  return a === 0 || b === 0 ? 0 : num / Math.sqrt(a * b);
}

const PEAK_RATIO = 0.9;

function bestPeakLag(corr: readonly number[], minLag: number): number | null {
  const max = Math.max(...corr);
  if (max < MIN_CORRELATION) return null;
  for (let i = 1; i < corr.length - 1; i++) {
    const isPeak = corr[i] >= corr[i - 1] && corr[i] >= corr[i + 1];
    if (isPeak && corr[i] >= PEAK_RATIO * max) return i + minLag;
  }
  return corr.indexOf(max) + minLag;
}

/** Autocorrelation pitch estimate in the 70–500 Hz range; null when unvoiced. Picks the first strong peak to avoid octave errors. */
export function estimatePitchHz(samples: Float32Array, sampleRate: number): number | null {
  if (rms(samples) < MIN_RMS) return null;
  const minLag = Math.floor(sampleRate / MAX_HZ);
  const maxLag = Math.min(Math.ceil(sampleRate / MIN_HZ), samples.length - 1);
  const corr = Array.from({ length: maxLag - minLag + 1 }, (_, i) => correlation(samples, minLag + i));
  const lag = bestPeakLag(corr, minLag);
  return lag === null ? null : sampleRate / lag;
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function isLikelyAdult(medianHz: number): boolean {
  return medianHz < ADULT_F0_HZ;
}
